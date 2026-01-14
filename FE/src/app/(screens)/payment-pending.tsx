import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ActivityIndicator,
    TouchableOpacity,
    Alert,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import axios from 'axios';

const COLORS = {
    primary: '#004d99',
    success: '#10b981',
    error: '#ef4444',
    warning: '#f59e0b',
    background: '#f8f9fa',
    surface: '#ffffff',
    text: '#1f2937',
    textSecondary: '#6b7280',
};

import { baseURL as API_URL } from '@/core/api/client';

interface PaymentPendingParams {
    orderId: string;
    paymentMethod: string;
    amount: string;
}

export default function PaymentPendingScreen() {
    const params = useLocalSearchParams() as unknown as PaymentPendingParams;
    const [status, setStatus] = useState<'checking' | 'success' | 'failed'>('checking');
    const [checkCount, setCheckCount] = useState(0);
    const [paymentData, setPaymentData] = useState<any>(null);

    useEffect(() => {
        console.log('Payment Pending params:', params);

        // Polling: Check payment status every 3 seconds
        const interval = setInterval(async () => {
            await checkPaymentStatus();
        }, 3000);

        // Initial check
        checkPaymentStatus();

        // Stop after 5 minutes (100 checks * 3 seconds)
        const timeout = setTimeout(() => {
            clearInterval(interval);
            if (status === 'checking') {
                Alert.alert(
                    'Hết thời gian',
                    'Không thể xác nhận trạng thái thanh toán. Vui lòng kiểm tra lại trong lịch sử đơn hàng.',
                    [
                        {
                            text: 'OK',
                            onPress: () => router.replace('/(tabs)'),
                        },
                    ]
                );
            }
        }, 300000); // 5 minutes

        return () => {
            clearInterval(interval);
            clearTimeout(timeout);
        };
    }, []);

    const checkPaymentStatus = async () => {
        try {
            setCheckCount(prev => prev + 1);
            console.log(`Checking payment status... (${checkCount + 1})`);

            const response = await axios.get(
                `${API_URL}/payment/order/${params.orderId}`
            );

            console.log('Payment status response:', response.data);

            if (response.data.success && response.data.payment) {
                const payment = response.data.payment;

                if (payment.Status === 'SUCCESS') {
                    setStatus('success');
                    setPaymentData(payment);

                    // Auto redirect to order-success after 2 seconds
                    setTimeout(() => {
                        router.replace({
                            pathname: '/order-success',
                            params: {
                                orderId: params.orderId,
                                fromPayment: 'true',
                            },
                        });
                    }, 2000);
                } else if (payment.Status === 'FAILED') {
                    setStatus('failed');
                    setPaymentData(payment);
                }
                // If PENDING, continue polling
            }
        } catch (error) {
            console.error('Error checking payment status:', error);
            // Continue polling on error
        }
    };

    const handleManualCheck = () => {
        checkPaymentStatus();
    };

    const handleGoHome = () => {
        router.replace('/(tabs)');
    };

    const handleViewOrder = () => {
        router.replace({
            pathname: '/order-success',
            params: {
                orderId: params.orderId,
                fromPayment: 'true',
            },
        });
    };

    if (status === 'checking') {
        return (
            <SafeAreaView style={styles.container}>
                <Stack.Screen
                    options={{
                        title: 'Đang xử lý thanh toán',
                        headerShown: true,
                        headerStyle: { backgroundColor: COLORS.surface },
                        headerTintColor: COLORS.text,
                        headerLeft: () => null,
                        gestureEnabled: false,
                    }}
                />
                <View style={styles.content}>
                    <View style={styles.iconContainer}>
                        <ActivityIndicator size={80} color={COLORS.primary} />
                    </View>

                    <Text style={styles.title}>Đang kiểm tra thanh toán...</Text>
                    <Text style={styles.message}>
                        Vui lòng đợi trong giây lát.{'\n'}
                        Chúng tôi đang xác nhận thanh toán của bạn.
                    </Text>

                    <View style={styles.infoCard}>
                        <View style={styles.infoRow}>
                            <Ionicons name="information-circle" size={20} color={COLORS.primary} />
                            <Text style={styles.infoText}>
                                Sau khi thanh toán MoMo thành công, vui lòng quay lại app này.
                                App sẽ tự động cập nhật trạng thái.
                            </Text>
                        </View>
                        <View style={[styles.infoRow, { marginTop: 12 }]}>
                            <Ionicons name="time" size={20} color={COLORS.textSecondary} />
                            <Text style={styles.infoTextSmall}>
                                Đã kiểm tra: {checkCount} lần
                            </Text>
                        </View>
                    </View>

                    <TouchableOpacity
                        style={[styles.button, styles.secondaryButton]}
                        onPress={handleManualCheck}
                    >
                        <Ionicons name="refresh" size={20} color={COLORS.primary} />
                        <Text style={[styles.buttonText, styles.secondaryButtonText]}>
                            Kiểm tra ngay
                        </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.button, styles.tertiaryButton]}
                        onPress={handleGoHome}
                    >
                        <Text style={[styles.buttonText, styles.tertiaryButtonText]}>
                            Quay về trang chủ
                        </Text>
                    </TouchableOpacity>
                </View>
            </SafeAreaView>
        );
    }

    // Success or Failed state
    const isSuccess = status === 'success';
    const iconName = isSuccess ? 'checkmark-circle' : 'close-circle';
    const iconColor = isSuccess ? COLORS.success : COLORS.error;
    const title = isSuccess ? 'Thanh toán thành công!' : 'Thanh toán thất bại';
    const message = isSuccess
        ? 'Đơn hàng của bạn đã được thanh toán thành công qua MoMo.'
        : 'Có lỗi xảy ra trong quá trình thanh toán. Vui lòng thử lại.';

    return (
        <SafeAreaView style={styles.container}>
            <Stack.Screen
                options={{
                    title: 'Kết quả thanh toán',
                    headerShown: true,
                    headerStyle: { backgroundColor: COLORS.surface },
                    headerTintColor: COLORS.text,
                    headerLeft: () => null,
                    gestureEnabled: false,
                }}
            />

            <View style={styles.content}>
                <View style={styles.iconContainer}>
                    <Ionicons name={iconName} size={100} color={iconColor} />
                </View>

                <Text style={styles.title}>{title}</Text>
                <Text style={styles.message}>{message}</Text>

                {paymentData && (
                    <View style={styles.infoCard}>
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Mã đơn hàng:</Text>
                            <Text style={styles.infoValue}>{params.orderId}</Text>
                        </View>
                        {paymentData.TransactionID && (
                            <View style={styles.infoRow}>
                                <Text style={styles.infoLabel}>Mã giao dịch:</Text>
                                <Text style={styles.infoValue}>{paymentData.TransactionID}</Text>
                            </View>
                        )}
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Phương thức:</Text>
                            <Text style={styles.infoValue}>Ví MoMo</Text>
                        </View>
                    </View>
                )}

                <TouchableOpacity
                    style={[styles.button, { backgroundColor: isSuccess ? COLORS.primary : COLORS.error }]}
                    onPress={isSuccess ? handleViewOrder : handleGoHome}
                >
                    <Text style={styles.buttonText}>
                        {isSuccess ? 'Xem chi tiết đơn hàng' : 'Quay về trang chủ'}
                    </Text>
                </TouchableOpacity>

                {!isSuccess && (
                    <TouchableOpacity
                        style={[styles.button, styles.secondaryButton]}
                        onPress={() => router.back()}
                    >
                        <Text style={[styles.buttonText, styles.secondaryButtonText]}>
                            Thử lại
                        </Text>
                    </TouchableOpacity>
                )}
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: COLORS.background,
    },
    content: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    iconContainer: {
        marginBottom: 24,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: COLORS.text,
        marginBottom: 12,
        textAlign: 'center',
    },
    message: {
        fontSize: 16,
        color: COLORS.textSecondary,
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: 32,
        paddingHorizontal: 20,
    },
    infoCard: {
        width: '100%',
        backgroundColor: COLORS.surface,
        borderRadius: 12,
        padding: 20,
        marginBottom: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 2,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
    },
    infoText: {
        fontSize: 14,
        color: COLORS.text,
        marginLeft: 8,
        flex: 1,
        lineHeight: 20,
    },
    infoTextSmall: {
        fontSize: 12,
        color: COLORS.textSecondary,
        marginLeft: 8,
    },
    infoLabel: {
        fontSize: 14,
        color: COLORS.textSecondary,
        flex: 1,
    },
    infoValue: {
        fontSize: 14,
        fontWeight: '600',
        color: COLORS.text,
        flex: 1,
        textAlign: 'right',
    },
    button: {
        width: '100%',
        paddingVertical: 16,
        borderRadius: 12,
        alignItems: 'center',
        marginBottom: 12,
        flexDirection: 'row',
        justifyContent: 'center',
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    secondaryButton: {
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderColor: COLORS.primary,
    },
    secondaryButtonText: {
        color: COLORS.primary,
        marginLeft: 8,
    },
    tertiaryButton: {
        backgroundColor: 'transparent',
    },
    tertiaryButtonText: {
        color: COLORS.textSecondary,
    },
});

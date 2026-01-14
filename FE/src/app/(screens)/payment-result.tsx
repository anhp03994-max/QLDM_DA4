import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ActivityIndicator,
    TouchableOpacity,
} from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const COLORS = {
    primary: '#004d99',
    success: '#10b981',
    error: '#ef4444',
    background: '#f8f9fa',
    surface: '#ffffff',
    text: '#1f2937',
    textSecondary: '#6b7280',
};

interface PaymentResultParams {
    status?: 'success' | 'failed';
    orderId: string;
    transId?: string;
    message?: string;
    paymentMethod: string;
    resultCode?: string; // MoMo trả về resultCode: '0' = success, khác 0 = failed
}

export default function PaymentResultScreen() {
    const params = useLocalSearchParams() as unknown as PaymentResultParams;
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        console.log('Payment Result params:', params);

        // Xác định trạng thái thanh toán
        // MoMo trả về resultCode: '0' = success, khác 0 = failed
        const isSuccess = params.resultCode === '0' ||
            Number(params.resultCode) === 0 ||
            params.status === 'success' ||
            (!params.resultCode && !params.status); // Fallback

        console.log('Payment success:', isSuccess, 'resultCode:', params.resultCode);

        // Simulate processing delay
        setTimeout(() => {
            setLoading(false);

            // Tự động navigate đến order-success nếu thanh toán thành công
            if (isSuccess) {
                setTimeout(() => {
                    router.replace({
                        pathname: '/order-success',
                        params: {
                            orderId: params.orderId,
                            fromPayment: 'true',
                        }
                    });
                }, 2000); // Đợi 2 giây để user thấy kết quả
            }
        }, 1000);
    }, [params]);

    const handleContinue = () => {
        const isSuccess = params.resultCode === '0' ||
            Number(params.resultCode) === 0 ||
            params.status === 'success' ||
            (!params.resultCode && !params.status);

        if (isSuccess) {
            router.replace({
                pathname: '/order-success',
                params: {
                    orderId: params.orderId,
                    fromPayment: 'true',
                }
            });
        } else {
            router.replace('/(tabs)');
        }
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <Stack.Screen
                    options={{
                        title: 'Xử lý thanh toán',
                        headerShown: true,
                        headerStyle: { backgroundColor: COLORS.surface },
                        headerTintColor: COLORS.text,
                        headerLeft: () => null,
                        gestureEnabled: false,
                    }}
                />
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={COLORS.primary} />
                    <Text style={styles.loadingText}>Đang xử lý kết quả thanh toán...</Text>
                </View>
            </SafeAreaView>
        );
    }

    const isSuccess = params.resultCode === '0' ||
        Number(params.resultCode) === 0 ||
        params.status === 'success' ||
        (!params.resultCode && !params.status);
    const iconName = isSuccess ? 'checkmark-circle' : 'close-circle';
    const iconColor = isSuccess ? COLORS.success : COLORS.error;
    const title = isSuccess ? 'Thanh toán thành công!' : 'Thanh toán thất bại';
    const message = isSuccess
        ? 'Đơn hàng của bạn đã được thanh toán thành công qua MoMo.'
        : params.message || 'Có lỗi xảy ra trong quá trình thanh toán. Vui lòng thử lại.';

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

                {params.transId && (
                    <View style={styles.infoCard}>
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Mã giao dịch:</Text>
                            <Text style={styles.infoValue}>{params.transId}</Text>
                        </View>
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Mã đơn hàng:</Text>
                            <Text style={styles.infoValue}>{params.orderId}</Text>
                        </View>
                        <View style={styles.infoRow}>
                            <Text style={styles.infoLabel}>Phương thức:</Text>
                            <Text style={styles.infoValue}>
                                {params.paymentMethod === 'MOMO' ? 'Ví MoMo' : params.paymentMethod}
                            </Text>
                        </View>
                    </View>
                )}

                <TouchableOpacity
                    style={[styles.button, { backgroundColor: isSuccess ? COLORS.primary : COLORS.error }]}
                    onPress={handleContinue}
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
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: COLORS.textSecondary,
        textAlign: 'center',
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
        marginBottom: 32,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 2,
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    infoLabel: {
        fontSize: 14,
        color: COLORS.textSecondary,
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
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    secondaryButton: {
        backgroundColor: 'transparent',
        borderWidth: 2,
        borderColor: COLORS.error,
    },
    secondaryButtonText: {
        color: COLORS.error,
    },
});

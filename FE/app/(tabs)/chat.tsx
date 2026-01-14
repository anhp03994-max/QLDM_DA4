import React, { useState, useRef, useEffect } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform, View, ActivityIndicator, Image } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import axios from 'axios';

// API URL - Adjust if testing on physical device
const API_URL = Platform.OS === 'android'
    ? 'http://10.0.2.2:3000/api/chat/send'
    : 'http://localhost:3000/api/chat/send';

interface Product {
    SanPhamID: string;
    TenSanPham: string;
    GiaGoc: number;
    GiamGia: number;
    HinhAnh: string[];
}

interface Message {
    id: string;
    text: string;
    sender: 'user' | 'bot';
    products?: Product[];
}

export default function ChatScreen() {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme ?? 'light'];
    const insets = useSafeAreaInsets();

    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            text: 'Xin chào! Tôi là trợ lý ảo Điện Máy. Bạn cần tìm sản phẩm gì ạ?',
            sender: 'bot'
        }
    ]);
    const [inputText, setInputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const flatListRef = useRef<FlatList>(null);

    const sendMessage = async () => {
        if (!inputText.trim()) return;

        const userMsg: Message = {
            id: Date.now().toString(),
            text: inputText,
            sender: 'user'
        };

        setMessages(prev => [...prev, userMsg]);
        setInputText('');
        setIsLoading(true);

        try {
            const response = await axios.post(API_URL, { message: userMsg.text });

            const botMsg: Message = {
                id: (Date.now() + 1).toString(),
                text: response.data.response,
                sender: 'bot',
                products: response.data.products
            };

            setMessages(prev => [...prev, botMsg]);
        } catch (error) {
            console.error('Chat error:', error);
            const errorMsg: Message = {
                id: (Date.now() + 1).toString(),
                text: 'Xin lỗi, có lỗi xảy ra khi kết nối với máy chủ.',
                sender: 'bot'
            };
            setMessages(prev => [...prev, errorMsg]);
        } finally {
            setIsLoading(false);
        }
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
    };

    const renderProductItem = ({ item }: { item: Product }) => {
        // Select first image if array, or use default
        const imageUrl = Array.isArray(item.HinhAnh) && item.HinhAnh.length > 0
            ? (item.HinhAnh[0].startsWith('http') ? item.HinhAnh[0] : `http://localhost:3000${item.HinhAnh[0]}`)
            : 'https://via.placeholder.com/100'; // Placeholder

        // Fix localhost for android in image url if needed
        const finalImageUrl = Platform.OS === 'android' ? imageUrl.replace('localhost', '10.0.2.2') : imageUrl;

        return (
            <View style={[styles.productCard, { backgroundColor: colorScheme === 'dark' ? '#2A2A2A' : '#f9f9f9', borderColor: colors.icon }]}>
                <Image
                    source={{ uri: finalImageUrl }}
                    style={styles.productImage}
                    resizeMode="contain"
                />
                <View style={styles.productInfo}>
                    <ThemedText type="defaultSemiBold" numberOfLines={2}>{item.TenSanPham}</ThemedText>
                    <ThemedText style={{ color: 'red', marginTop: 4 }}>
                        {item.GiamGia > 0 ? formatPrice(item.GiamGia) : formatPrice(item.GiaGoc)}
                    </ThemedText>
                    {item.GiamGia > 0 && (
                        <ThemedText style={{ textDecorationLine: 'line-through', fontSize: 12, opacity: 0.6 }}>
                            {formatPrice(item.GiaGoc)}
                        </ThemedText>
                    )}
                </View>
            </View>
        );
    };

    const renderMessage = ({ item }: { item: Message }) => {
        const isUser = item.sender === 'user';
        return (
            <View style={[
                styles.messageContainer,
                isUser ? styles.userMessage : styles.botMessage,
                { backgroundColor: isUser ? colors.tint : (colorScheme === 'dark' ? '#333' : '#E5E5EA') }
            ]}>
                <ThemedText style={{ color: isUser ? '#fff' : colors.text }}>
                    {item.text}
                </ThemedText>

                {item.products && item.products.length > 0 && (
                    <View style={styles.productsContainer}>
                        <FlatList
                            data={item.products}
                            renderItem={renderProductItem}
                            keyExtractor={(prod) => prod.SanPhamID}
                            horizontal
                            showsHorizontalScrollIndicator={false}
                        />
                    </View>
                )}
            </View>
        );
    };

    return (
        <ThemedView style={styles.container}>
            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
            >
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    renderItem={renderMessage}
                    keyExtractor={item => item.id}
                    contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 60, paddingTop: insets.top }]}
                    onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                    onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
                />

                <View style={[
                    styles.inputContainer,
                    { backgroundColor: colors.background, borderTopColor: colors.icon, paddingBottom: Math.max(insets.bottom, 20) }
                ]}>
                    <TextInput
                        style={[
                            styles.input,
                            { color: colors.text, backgroundColor: colorScheme === 'dark' ? '#2C2C2E' : '#f0f0f0' }
                        ]}
                        value={inputText}
                        onChangeText={setInputText}
                        placeholder="Nhập tin nhắn..."
                        placeholderTextColor="#888"
                        onSubmitEditing={sendMessage}
                    />
                    <TouchableOpacity
                        style={[styles.sendButton, { backgroundColor: colors.tint, opacity: isLoading ? 0.7 : 1 }]}
                        onPress={sendMessage}
                        disabled={isLoading}
                    >
                        {isLoading ? (
                            <ActivityIndicator color="#fff" size="small" />
                        ) : (
                            <IconSymbol name="paperplane.fill" size={20} color="#fff" />
                        )}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    listContent: {
        padding: 16,
    },
    messageContainer: {
        maxWidth: '85%',
        padding: 12,
        borderRadius: 16,
        marginBottom: 12,
    },
    userMessage: {
        alignSelf: 'flex-end',
        borderBottomRightRadius: 4,
    },
    botMessage: {
        alignSelf: 'flex-start',
        borderBottomLeftRadius: 4,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        borderTopWidth: StyleSheet.hairlineWidth,
    },
    input: {
        flex: 1,
        height: 40,
        borderRadius: 20,
        paddingHorizontal: 16,
        marginRight: 10,
    },
    sendButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
    productsContainer: {
        marginTop: 10,
        width: 250, // Limit width of product list inside message bubble
    },
    productCard: {
        width: 160,
        borderRadius: 8,
        marginRight: 10,
        padding: 8,
        borderWidth: 1,
    },
    productImage: {
        width: '100%',
        height: 100,
        borderRadius: 4,
        marginBottom: 5,
    },
    productInfo: {
        justifyContent: 'center',
    }
});

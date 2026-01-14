import React, { useState, useRef } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform, View, ActivityIndicator, Image, Modal, Text } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import axios from 'axios';

// Reuse logic from Chat Screen, but adaptable for Floating Widget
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

export default function FloatingChatbot() {
    const [isOpen, setIsOpen] = useState(false);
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

    const toggleChat = () => setIsOpen(!isOpen);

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
        const imageUrl = Array.isArray(item.HinhAnh) && item.HinhAnh.length > 0
            ? (item.HinhAnh[0].startsWith('http') ? item.HinhAnh[0] : `http://localhost:3000${item.HinhAnh[0]}`)
            : 'https://via.placeholder.com/100';

        const finalImageUrl = Platform.OS === 'android' ? imageUrl.replace('localhost', '10.0.2.2') : imageUrl;

        return (
            <View style={[styles.productCard, { backgroundColor: colorScheme === 'dark' ? '#444' : '#fff', borderColor: colors.icon }]}>
                <Image
                    source={{ uri: finalImageUrl }}
                    style={styles.productImage}
                    resizeMode="contain"
                />
                <View style={styles.productInfo}>
                    <Text style={{ color: colors.text, fontWeight: 'bold' }} numberOfLines={1}>{item.TenSanPham}</Text>
                    <Text style={{ color: 'red', marginTop: 2, fontSize: 12 }}>
                        {item.GiamGia > 0 ? formatPrice(item.GiamGia) : formatPrice(item.GiaGoc)}
                    </Text>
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
                <Text style={{ color: isUser ? '#fff' : colors.text }}>
                    {item.text}
                </Text>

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
        <>
            {/* Floating Button */}
            <TouchableOpacity
                style={[styles.floatingButton, { backgroundColor: colors.tint }]}
                onPress={toggleChat}
                activeOpacity={0.8}
            >
                <IconSymbol name="bubble.left.fill" size={30} color="#fff" />
            </TouchableOpacity>

            {/* Chat Modal */}
            <Modal
                visible={isOpen}
                transparent
                animationType="slide"
                onRequestClose={toggleChat}
            >
                <KeyboardAvoidingView
                    style={styles.modalOverlay}
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                >
                    <View style={[styles.chatContainer, { backgroundColor: colors.background }]}>
                        {/* Header */}
                        <View style={[styles.header, { borderBottomColor: colors.icon }]}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <IconSymbol name="bubble.left.fill" size={20} color={colors.tint} />
                                <Text style={{ marginLeft: 8, fontSize: 18, fontWeight: '600', color: colors.text }}>Trợ lý ảo</Text>
                            </View>
                            <TouchableOpacity onPress={toggleChat} style={{ padding: 4 }}>
                                <IconSymbol name="xmark" size={24} color={colors.text} />
                            </TouchableOpacity>
                        </View>

                        {/* Messages */}
                        <FlatList
                            ref={flatListRef}
                            data={messages}
                            renderItem={renderMessage}
                            keyExtractor={item => item.id}
                            contentContainerStyle={styles.listContent}
                            onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                        />

                        {/* Input */}
                        <View style={[styles.inputContainer, { borderTopColor: colors.icon }]}>
                            <TextInput
                                style={[styles.input, { color: colors.text, backgroundColor: colorScheme === 'dark' ? '#2C2C2E' : '#f0f0f0' }]}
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
                    </View>
                </KeyboardAvoidingView>
            </Modal>
        </>
    );
}

const styles = StyleSheet.create({
    floatingButton: {
        position: 'absolute',
        bottom: 90, // Above tab bar
        right: 20,
        width: 60,
        height: 60,
        borderRadius: 30,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 10, // Increased elevation
        zIndex: 99999, // Increased zIndex
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    chatContainer: {
        height: '80%',
        width: '100%',
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 10,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 16,
        borderBottomWidth: StyleSheet.hairlineWidth,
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
        paddingBottom: 20,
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
        width: 250,
    },
    productCard: {
        width: 140,
        borderRadius: 8,
        marginRight: 10,
        padding: 6,
        borderWidth: 1,
    },
    productImage: {
        width: '100%',
        height: 80,
        borderRadius: 4,
        marginBottom: 5,
    },
    productInfo: {
        justifyContent: 'center',
    }
});

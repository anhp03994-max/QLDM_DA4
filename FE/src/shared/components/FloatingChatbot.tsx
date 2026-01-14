import React, { useState, useRef } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, FlatList, KeyboardAvoidingView, Platform, View, ActivityIndicator, Modal, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import axios from 'axios';
import Constants from 'expo-constants';

// Determine API URL dynamically based on Expo host
const getApiUrl = () => {
    if (Platform.OS === 'web') return 'http://localhost:3000/api/chat/send';

    // For physical device testing, use the Expo host IP
    const debuggerHost = Constants.expoConfig?.hostUri;
    const localhost = debuggerHost?.split(':')[0];

    if (localhost) {
        return `http://${localhost}:3000/api/chat/send`;
    }

    // Fallback for Android Emulator (if no hostUri)
    if (Platform.OS === 'android') return 'http://10.0.2.2:3000/api/chat/send';

    return 'http://localhost:3000/api/chat/send';
};

const API_URL = getApiUrl();

interface Message {
    id: string;
    text: string;
    sender: 'user' | 'bot';
}

export default function FloatingChatbot() {
    const [isOpen, setIsOpen] = useState(false);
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
            // Get userId from AsyncStorage if available (you may need to import AsyncStorage)
            // For now, we'll pass null - you can implement user authentication later
            const userId = null; // TODO: Get from auth context

            // Build history array from messages
            const history = messages.map(msg => ({
                text: msg.text,
                sender: msg.sender
            }));

            const response = await axios.post(API_URL, {
                message: userMsg.text,
                history: history,
                userId: userId
            });

            const botMsg: Message = {
                id: (Date.now() + 1).toString(),
                text: response.data.response,
                sender: 'bot'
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

    const renderMessage = ({ item }: { item: Message }) => {
        const isUser = item.sender === 'user';
        return (
            <View style={[
                styles.messageContainer,
                isUser ? styles.userMessage : styles.botMessage
            ]}>
                <Text style={{ color: isUser ? '#fff' : '#000' }}>
                    {item.text}
                </Text>
            </View>
        );
    };

    return (
        <>
            {/* Floating Button */}
            <TouchableOpacity
                style={styles.floatingButton}
                onPress={toggleChat}
                activeOpacity={0.8}
            >
                <Ionicons name="chatbubble-ellipses" size={30} color="#fff" />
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
                    <View style={styles.chatContainer}>
                        {/* Header */}
                        <View style={styles.header}>
                            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                                <Ionicons name="chatbubbles" size={24} color="#004d99" />
                                <Text style={styles.headerTitle}>Trợ lý ảo</Text>
                            </View>
                            <TouchableOpacity onPress={toggleChat} style={{ padding: 4 }}>
                                <Ionicons name="close" size={24} color="#333" />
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
                        <View style={styles.inputContainer}>
                            <TextInput
                                style={styles.input}
                                value={inputText}
                                onChangeText={setInputText}
                                placeholder="Nhập tin nhắn..."
                                placeholderTextColor="#888"
                                onSubmitEditing={sendMessage}
                            />
                            <TouchableOpacity
                                style={[styles.sendButton, { opacity: isLoading ? 0.7 : 1 }]}
                                onPress={sendMessage}
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <ActivityIndicator color="#fff" size="small" />
                                ) : (
                                    <Ionicons name="send" size={20} color="#fff" />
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
        bottom: 90,
        right: 20,
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#004d99',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 99, // Max elevation
        zIndex: 99999, // Max zIndex
    },
    modalOverlay: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.5)',
    },
    chatContainer: {
        height: '80%',
        width: '100%',
        backgroundColor: '#fff',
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
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        backgroundColor: '#f8f9fa'
    },
    headerTitle: {
        marginLeft: 10,
        fontSize: 18,
        fontWeight: '600',
        color: '#004d99'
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
        backgroundColor: '#004d99',
        borderBottomRightRadius: 4,
    },
    botMessage: {
        alignSelf: 'flex-start',
        backgroundColor: '#f0f0f0',
        borderBottomLeftRadius: 4,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        paddingBottom: 25,
        borderTopWidth: 1,
        borderTopColor: '#eee',
        backgroundColor: '#fff'
    },
    input: {
        flex: 1,
        height: 44,
        borderRadius: 22,
        paddingHorizontal: 16,
        marginRight: 10,
        backgroundColor: '#f0f2f5',
        color: '#333'
    },
    sendButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: '#004d99',
        justifyContent: 'center',
        alignItems: 'center',
    }
});

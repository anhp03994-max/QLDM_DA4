import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useSegments, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { AuthProvider, useAuth } from '@/shared/context/AuthContext';
import * as Linking from 'expo-linking';
import { useEffect } from 'react';

// ... inside RootLayoutNav
function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { isLoading } = useAuth();
  const segments = useSegments(); // Get current route segments

  // Force cast to string array to avoid type errors
  const currentRoute = Array.from(segments).join('/');
  const isAuthRoute = currentRoute.includes('(auth)');

  // Handle deep linking for MoMo payment callback
  // IMPORTANT: Must be before any early returns to follow Rules of Hooks
  useEffect(() => {
    // Handle initial URL when app is opened from deep link
    const handleInitialURL = async () => {
      const initialUrl = await Linking.getInitialURL();
      if (initialUrl) {
        const { hostname, path, queryParams } = Linking.parse(initialUrl);

        // Check if this is a payment-result deep link
        if (hostname === 'payment-result' || path === 'payment-result') {
          console.log('Payment result params:', queryParams);

          // Navigate to payment-result screen with params
          router.push({
            pathname: '/(screens)/payment-result',
            params: queryParams as any,
          });
        }
      }
    };

    // Handle URL when app is already open
    const subscription = Linking.addEventListener('url', ({ url }) => {
      console.log('Deep link received:', url);

      const { hostname, path, queryParams } = Linking.parse(url);

      // Check if this is a payment-result deep link
      if (hostname === 'payment-result' || path === 'payment-result') {
        console.log('Payment result params:', queryParams);

        // Navigate to payment-result screen with params
        router.push({
          pathname: '/(screens)/payment-result',
          params: queryParams as any,
        });
      }
    });

    handleInitialURL();

    return () => {
      subscription.remove();
    };
  }, []);

  // While loading, show a loading indicator
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <View style={{ flex: 1 }}>
        <Stack>
          {/* Render both auth and tabs stacks. AuthContext will handle redirection. */}
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)" options={{ headerShown: false }} /> {/* Hide header for auth stack */}
          <Stack.Screen name="(screens)/order-history" options={{ headerShown: false }} />
          <Stack.Screen name="(screens)/checkout" options={{ headerShown: false }} />
          <Stack.Screen name="(screens)/order-success" options={{ headerShown: false }} />
          <Stack.Screen name="(screens)/payment-result" options={{ headerShown: false }} />
          <Stack.Screen name="(screens)/payment-pending" options={{ headerShown: false }} />
          <Stack.Screen name="(screens)/search" options={{ headerShown: false }} />
          <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
        </Stack>
      </View>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <RootLayoutNav />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

import { Tabs, router } from 'expo-router';
import React, { useEffect } from 'react';

import { MaterialIcons } from '@expo/vector-icons'; // Import a standard icon set

import { HapticTab } from '@/shared/components/haptic-tab';
import { IconSymbol } from '@/shared/components/ui/icon-symbol';
import TopHeader from '@/shared/components/TopHeader';

import { Colors } from '@/shared/constants/theme';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { useAuth } from '@/shared/context/AuthContext'; // Import useAuth

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const { user, isLoading } = useAuth(); // Get user and isLoading from AuthContext

  useEffect(() => {
    // If not loading and there's no user, redirect to login
    if (!isLoading && !user) {
      router.replace('/(auth)/login');
    }
  }, [user, isLoading]);

  // While loading, or if not authenticated, return null to prevent rendering tabs prematurely
  if (isLoading || !user) {
    return null;
  }

  return (
    <>
      {/* Global top header for all tab screens */}
      <TopHeader />

      <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[colorScheme ?? 'light'].tint,
        headerShown: false,
        tabBarButton: HapticTab,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="house.fill" color={color} />,
        }}
      />
            <Tabs.Screen
        name="promotions"
        options={{
          title: 'Khuyến mãi',
          tabBarIcon: ({ color }) => <MaterialIcons name="local-offer" size={28} color={color} />,
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Giỏ hàng',
          tabBarIcon: ({ color }) => <MaterialIcons name="shopping-cart" size={28} color={color} />,
        }}
      />
      <Tabs.Screen
        name="wishlist"
        options={{
          title: 'Yêu thích',
          tabBarIcon: ({ color }) => <MaterialIcons name="favorite" size={28} color={color} />,
        }}
      />

       <Tabs.Screen
        name="news"
        options={{
          title: 'Tin tức',
          tabBarIcon: ({ color }) => <MaterialIcons name="article" size={28} color={color} />,
        }}
      />
      <Tabs.Screen
        name="account" // Changed from 'explore'
        options={{
          title: 'Tài khoản', // Changed from 'Explore'
          tabBarIcon: ({ color }) => <MaterialIcons name="account-circle" size={28} color={color} />, // Changed icon
        }}
      />
      {/* New screens, not part of the tab bar directly but within the tab stack */}
      <Tabs.Screen
        name="[productId]"
        options={{
          headerShown: false, // Hide header for product detail, it will be handled by Stack.Screen inside
          href: null, // Hide this route from the tab bar
        }}
      />
      <Tabs.Screen
        name="category"
        options={{
          headerShown: false, // Hide header for category, it will be handled by Stack.Screen inside
          href: null, // Hide this route from the tab bar
        }}
      />
      <Tabs.Screen
        name="all-categories"
        options={{
          headerShown: false,
          href: null,
        }}
      />
      <Tabs.Screen
        name="warranty-lookup"
        options={{
          headerShown: false,
          href: null,
        }}
      />
    </Tabs>
    </>
  );
}

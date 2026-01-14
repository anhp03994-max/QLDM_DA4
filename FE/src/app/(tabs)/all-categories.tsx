import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Stack, router } from 'expo-router';
import { DetailedCategoryGrid } from '@/shared/components/DetailedCategoryGrid';
import { Ionicons } from '@expo/vector-icons';

const PRIMARY_COLOR = '#004d99';

export default function AllCategoriesScreen() {
  return (
    <View style={styles.container}>
      <Stack.Screen 
        options={{ 
          title: 'Tất cả danh mục',
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => router.back()}
              style={styles.backButton}
            >
              <Ionicons name="chevron-back" size={24} color={PRIMARY_COLOR} />
            </TouchableOpacity>
          ),
        }} 
      />
      <DetailedCategoryGrid />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f2f5',
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
  },
});

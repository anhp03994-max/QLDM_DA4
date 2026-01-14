import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { getCategoryTree, Category } from '@/core/api/categoryService';

const PRIMARY_COLOR = '#004d99';

// Category icons mapping
const CATEGORY_ICONS: { [key: string]: string } = {
  'Tivi': 'tv-outline',
  'Tủ lạnh': 'snow-outline', 
  'Điều hòa': 'thermometer-outline',
  'Máy giặt': 'water-outline',
};

// Category colors for visual appeal
const CATEGORY_COLORS = ['#e3f2fd', '#f3e5f5', '#e8f5e8', '#fff3e0'];

export const DetailedCategoryGrid: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setLoading(true);
        const categoryTree = await getCategoryTree();
        setCategories(categoryTree);
      } catch {
        setError('Không thể tải danh mục');
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  const handleCategoryPress = (category: Category) => {
    router.push({
      pathname: '/category',
      params: {
        categoryId: category.DanhMucID,
        categoryName: category.TenDanhMuc,
      },
    });
  };

  const handleSubcategoryPress = (subcategory: Category) => {
    router.push({
      pathname: '/category',
      params: {
        categoryId: subcategory.DanhMucID,
        categoryName: subcategory.TenDanhMuc,
      },
    });
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={PRIMARY_COLOR} />
        <Text style={styles.loadingText}>Đang tải danh mục...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={48} color="#ff4444" />
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  const renderDetailedCategory = ({ item, index }: { item: Category; index: number }) => (
    <View style={styles.detailedCategorySection}>
      <TouchableOpacity 
        style={[
          styles.mainCategoryCard,
          { backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }
        ]} 
        onPress={() => handleCategoryPress(item)}
      >
        <View style={styles.categoryHeader}>
          <View style={styles.categoryIconContainer}>
            <Ionicons
              name={CATEGORY_ICONS[item.TenDanhMuc] as any || 'grid-outline'}
              size={32}
              color={PRIMARY_COLOR}
            />
          </View>
          <View style={styles.categoryInfo}>
            <Text style={styles.categoryTitle}>{item.TenDanhMuc}</Text>
            <Text style={styles.categoryDescription} numberOfLines={2}>
              {item.MoTa || `Các sản phẩm ${item.TenDanhMuc.toLowerCase()}`}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={PRIMARY_COLOR} />
        </View>
      </TouchableOpacity>

      {item.children && item.children.length > 0 && (
        <View style={styles.subcategoriesContainer}>
          <Text style={styles.subcategoriesTitle}>Danh mục con:</Text>
          <View style={styles.subcategoriesGrid}>
            {item.children.map((subcategory) => (
              <TouchableOpacity
                key={subcategory.DanhMucID}
                style={styles.subcategoryCard}
                onPress={() => handleSubcategoryPress(subcategory)}
              >
                <Text style={styles.subcategoryTitle} numberOfLines={2}>
                  {subcategory.TenDanhMuc}
                </Text>
                <Text style={styles.subcategoryDescription} numberOfLines={2}>
                  {subcategory.MoTa || ''}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={categories}
        renderItem={renderDetailedCategory}
        keyExtractor={(item) => item.DanhMucID}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.categoriesList}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  categoriesList: {
    padding: 15,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 14,
  },
  errorContainer: {
    padding: 40,
    alignItems: 'center',
  },
  errorText: {
    marginTop: 10,
    color: '#ff4444',
    fontSize: 14,
    textAlign: 'center',
  },
  separator: {
    height: 20,
  },
  detailedCategorySection: {
    marginBottom: 10,
  },
  mainCategoryCard: {
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  categoryInfo: {
    flex: 1,
    marginLeft: 12,
  },
  categoryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  categoryDescription: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
  },
  subcategoriesContainer: {
    marginTop: 15,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  subcategoriesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: PRIMARY_COLOR,
    marginBottom: 10,
  },
  subcategoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  subcategoryCard: {
    width: '48%',
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  subcategoryTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  subcategoryDescription: {
    fontSize: 11,
    color: '#666',
    lineHeight: 14,
  },
});
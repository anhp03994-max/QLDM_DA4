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
// const SECONDARY_COLOR = '#f8f9fa';

// Category icons mapping
const CATEGORY_ICONS: { [key: string]: string } = {
  'Tivi': 'tv-outline',
  'Tủ lạnh': 'snow-outline', 
  'Điều hòa': 'thermometer-outline',
  'Máy giặt': 'water-outline',
};

// Category colors for visual appeal
const CATEGORY_COLORS = ['#e3f2fd', '#f3e5f5', '#e8f5e8', '#fff3e0'];

interface CategoryGridProps {
  onCategoryPress?: (category: Category) => void;
  showSubcategories?: boolean;
}

export const CategoryGrid: React.FC<CategoryGridProps> = ({ 
  onCategoryPress, 
  showSubcategories = true 
}) => {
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
    if (onCategoryPress) {
      onCategoryPress(category);
    } else {
      // Navigate to category page
      router.push({
        pathname: '/category',
        params: {
          categoryId: category.DanhMucID,
          categoryName: category.TenDanhMuc,
        },
      });
    }
  };

  // no-op: subcategory navigation handled elsewhere if needed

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
  const renderTile = ({ item, index }: { item: Category; index: number }) => (
    <TouchableOpacity
      style={styles.tile}
      onPress={() => handleCategoryPress(item)}
      activeOpacity={0.8}
    >
      <View style={[styles.tileIcon, { backgroundColor: CATEGORY_COLORS[index % CATEGORY_COLORS.length] }]}> 
        <Ionicons name={CATEGORY_ICONS[item.TenDanhMuc] as any || 'grid-outline'} size={22} color={PRIMARY_COLOR} />
      </View>
      <Text style={styles.tileLabel} numberOfLines={2}>{item.TenDanhMuc}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Danh mục sản phẩm</Text>
        <TouchableOpacity onPress={() => router.push('/all-categories')}>
          <Text style={styles.viewAllText}>
            Xem tất cả <Ionicons name="chevron-forward" size={16} />
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={categories}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.DanhMucID}
        renderItem={renderTile}
        contentContainerStyle={styles.carousel}
        ListFooterComponent={() => (
          <TouchableOpacity style={styles.seeAllTile} onPress={() => router.push('/all-categories')}>
            <View style={styles.seeAllIcon}><Ionicons name="apps-outline" size={22} color={PRIMARY_COLOR} /></View>
            <Text style={styles.seeAllLabel}>Xem tất cả</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    marginBottom: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingTop: 20,
    paddingBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: PRIMARY_COLOR,
  },
  viewAllText: {
    fontSize: 14,
    color: PRIMARY_COLOR,
    fontWeight: '600',
  },
  compactCategoriesList: {
    paddingHorizontal: 15,
    paddingBottom: 20,
  },
  categoryRow: {
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    backgroundColor: 'white',
    marginBottom: 10,
  },
  loadingText: {
    marginTop: 10,
    color: '#666',
    fontSize: 14,
  },
  errorContainer: {
    padding: 40,
    alignItems: 'center',
    backgroundColor: 'white',
    marginBottom: 10,
  },
  errorText: {
    marginTop: 10,
    color: '#ff4444',
    fontSize: 14,
    textAlign: 'center',
  },
  separator: {
    height: 12,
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
    marginBottom: 12,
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
    marginTop: 8,
  },
  subcategoriesScroll: {
    flexGrow: 0,
  },
  subcategoryChip: {
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    minWidth: 80,
    alignItems: 'center',
  },
  subcategoryText: {
    fontSize: 12,
    color: '#333',
    fontWeight: '500',
  },
  moreChip: {
    backgroundColor: PRIMARY_COLOR,
  },
  moreText: {
    fontSize: 12,
    color: 'white',
    fontWeight: '600',
  },
  // Compact Category Styles
  compactCategoryCard: {
    flex: 1,
    maxWidth: '48%',
    aspectRatio: 1,
    borderRadius: 12,
    padding: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    marginHorizontal: 4,
  },
  compactCategoryContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  compactCategoryTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 4,
  },
  compactCategoryCount: {
    fontSize: 11,
    color: '#666',
    textAlign: 'center',
  },
  // Carousel tiles
  carousel: { paddingHorizontal: 12, paddingBottom: 10 },
  tile: { width: 84, marginRight: 12, alignItems: 'center' },
  tileIcon: { width: 60, height: 60, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  tileLabel: { fontSize: 12, textAlign: 'center', color: '#333' },
  seeAllTile: { width: 84, marginRight: 12, alignItems: 'center', justifyContent: 'center' },
  seeAllIcon: { width: 60, height: 60, borderRadius: 12, backgroundColor: '#eef6ff', justifyContent: 'center', alignItems: 'center', marginBottom: 6 },
  seeAllLabel: { fontSize: 12, color: PRIMARY_COLOR, textAlign: 'center' },
});

import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import useCartCount from '@/shared/hooks/useCartCount';
import { useWishlist } from '@/shared/hooks';

interface TopHeaderProps {
  searchTerm?: string;
  onSearchTermChange?: (text: string) => void;
  backgroundColor?: string;
  iconColor?: string;
  showBack?: boolean;
}

const TopHeader: React.FC<TopHeaderProps> = ({
  searchTerm: externalSearchTerm,
  onSearchTermChange,
  backgroundColor = '#004d99',
  iconColor,
  showBack = false,
}) => {
  const [internalSearchTerm, setInternalSearchTerm] = useState('');
  
  const searchTerm = externalSearchTerm !== undefined ? externalSearchTerm : internalSearchTerm;
  const resolvedIconColor = useMemo(() => iconColor ?? (backgroundColor === '#fff' ? '#1f2937' : '#fff'), [backgroundColor, iconColor]);
  const { count: cartCount } = useCartCount();
  const { wishlistCount } = useWishlist();

  const handleBack = () => {
    router.back();
  };

  const handleTextChange = (text: string) => {
    if (externalSearchTerm !== undefined && onSearchTermChange) {
      onSearchTermChange(text);
    } else {
      setInternalSearchTerm(text);
    }
  };

  const handleSearch = () => {
    if (searchTerm.trim()) {
      router.push({
        pathname: '/(screens)/search',
        params: { q: searchTerm.trim() }
      });
    }
  };

  const handleSearchFocus = () => {
    if (searchTerm.trim()) {
      router.push({
        pathname: '/(screens)/search',
        params: { q: searchTerm.trim() }
      });
    } else {
      router.push('/(screens)/search');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor }]}> 
      <View style={styles.topHeaderRow}>
        {showBack ? (
          <TouchableOpacity style={styles.backButton} onPress={handleBack}>
            <Ionicons name="arrow-back" size={22} color={resolvedIconColor} />
          </TouchableOpacity>
        ) : (
          <View style={styles.brandContainer}>
            <Ionicons name="flash" size={22} color={resolvedIconColor} />
            <Text style={[styles.brandTitle, { color: resolvedIconColor }]}>Điện máy</Text>
          </View>
        )}

        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.iconButton} onPress={() => router.push('/account')}>
            <Ionicons name="person-outline" size={22} color={resolvedIconColor} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton} onPress={() => router.push('/wishlist')}>
            <Ionicons name="heart-outline" size={22} color={resolvedIconColor} />
            {wishlistCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{wishlistCount > 99 ? '99+' : wishlistCount}</Text>
              </View>
            )}
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconButton} onPress={() => router.push('/cart')}>
            <Ionicons name="cart-outline" size={22} color={resolvedIconColor} />
            {cartCount > 0 && (
              <View style={styles.badge}><Text style={styles.badgeText}>{cartCount}</Text></View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inlineSearch}>
        <Ionicons name="search" size={18} color={backgroundColor === '#fff' ? '#8aaad3' : '#8aaad3'} />
        <TextInput
          placeholder="Bạn cần tìm gì hôm nay?"
          style={[styles.inlineSearchInput, { color: backgroundColor === '#fff' ? '#1f2937' : '#fff' }]}
          placeholderTextColor={backgroundColor === '#fff' ? '#8aaad3' : '#8aaad3'}
          value={searchTerm}
          onChangeText={handleTextChange}
          onSubmitEditing={handleSearch}
          onFocus={handleSearchFocus}
          returnKeyType="search"
        />
        <TouchableOpacity onPress={handleSearch}>
          <Ionicons name="search-outline" size={18} color={resolvedIconColor} />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 28,
    paddingHorizontal: 12,
    paddingBottom: 12,
  },
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    marginLeft: 12,
  },
  inlineSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  inlineSearchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
  },
  backButton: {
    padding: 4,
    marginRight: 8,
  },
  badge: { position: 'absolute', top: -6, right: -6, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: '#ff4d4f', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
});

export default TopHeader;

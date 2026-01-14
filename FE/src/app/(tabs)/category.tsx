import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, FlatList, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { Header } from '@/shared/components/Header';
import { getProductsByCategory, Product } from '@/core/api/productService';
import { ProductCard } from '@/shared/components/ProductCard';
import LOGO_BRANDS from '@/assets/images/logos_thuonghieu';

const SORT_OPTIONS = ['Nổi bật', 'Bán chạy', 'Giảm giá', 'Mới', 'Giá'];

// Best-effort brand names aligned with LOGO_BRANDS order (used for filtering)
const BRAND_NAMES = [
	'Aqua','Casper','Daikin','Electrolux','Funiki','Gree','Hitachi','LG',
	'Midea','Mitsubishi Electric','Mitsubishi Heavy','Panasonic','Reetech','Samsung','Sharp','Toshiba'
];

export default function CategoryPage() {
		const params = useLocalSearchParams();
		const categoryId = (params?.categoryId as string) || '';
		const categoryName = (params?.categoryName as string) || 'Danh mục';

	const [products, setProducts] = useState<Product[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	const [selectedSort, setSelectedSort] = useState<string>('Nổi bật');
	const [priceAsc, setPriceAsc] = useState<boolean>(true);
	const [selectedBrandIndex, setSelectedBrandIndex] = useState<number | null>(null);

	const fetchProducts = useCallback(async () => {
		if (!categoryId) return;
		try {
			setLoading(true);
			setError(null);
			const list = await getProductsByCategory(categoryId);
			setProducts(list || []);
		} catch (err) {
			console.warn('getProductsByCategory error', err);
			setError('Không thể tải sản phẩm');
		} finally {
			setLoading(false);
		}
	}, [categoryId]);

	useEffect(() => {
		fetchProducts();
	}, [fetchProducts]);

	const filtered = useMemo(() => {
		let out = products.slice();

		// brand filter
		if (selectedBrandIndex !== null) {
			const brand = BRAND_NAMES[selectedBrandIndex];
			out = out.filter(p => (p.ThuongHieu || '').toLowerCase().includes(brand.toLowerCase()));
		}

		switch (selectedSort) {
			case 'Giảm giá':
				out.sort((a, b) => (b.GiamGia || 0) - (a.GiamGia || 0));
				break;
			case 'Mới':
				out.sort((a, b) => (b.SanPhamID || '').localeCompare(a.SanPhamID || ''));
				break;
			case 'Giá':
				out.sort((a, b) => (priceAsc ? a.GiaGoc - b.GiaGoc : b.GiaGoc - a.GiaGoc));
				break;
			case 'Bán chạy':
				out.sort((a: any, b: any) => (b.SoldCount || 0) - (a.SoldCount || 0));
				break;
			default:
				break;
		}
		return out;
	}, [products, selectedBrandIndex, selectedSort, priceAsc]);

	const toggleBrand = (index: number) => {
		setSelectedBrandIndex(prev => (prev === index ? null : index));
	};

	if (loading) return (
		<View style={styles.centerScreen}>
			<ActivityIndicator size="large" color="#004d99" />
		</View>
	);

	if (error) return (
		<View style={styles.centerScreen}><Text>{error}</Text></View>
	);

	    return (
		    <View style={styles.container}>
				<Header title={categoryName} showBack />

			<View style={styles.bannerPlaceholder}>
				<Text style={styles.bannerText}>{categoryName}</Text>
			</View>

			<View style={styles.logoStrip}>
				<FlatList
					data={LOGO_BRANDS}
					horizontal
					showsHorizontalScrollIndicator={false}
					keyExtractor={(_, idx) => String(idx)}
					renderItem={({ item, index }) => {
						const active = selectedBrandIndex === index;
						return (
							<TouchableOpacity
								style={[styles.logoTile, active ? styles.logoTileActive : null]}
								onPress={() => toggleBrand(index)}
							>
								<Image source={item} style={styles.logoImage} />
							</TouchableOpacity>
						);
					}}
				/>
			</View>

			<View style={styles.sortBar}>
				<TouchableOpacity style={styles.filterButton}>
					<Ionicons name="filter" size={18} color="#333" />
					<Text style={styles.filterText}>Lọc</Text>
				</TouchableOpacity>

				<View style={styles.sortOptions}>
					{SORT_OPTIONS.map((opt) => (
						<TouchableOpacity
							key={opt}
							style={[styles.sortOption, selectedSort === opt ? styles.sortOptionActive : null]}
							onPress={() => setSelectedSort(opt)}
						>
							<Text style={selectedSort === opt ? styles.sortOptionTextActive : styles.sortOptionText}>{opt}</Text>
							{opt === 'Giá' && (
								<TouchableOpacity onPress={() => setPriceAsc(!priceAsc)} style={{ marginLeft: 6 }}>
									<Ionicons name={priceAsc ? 'arrow-up' : 'arrow-down'} size={14} color="#333" />
								</TouchableOpacity>
							)}
						</TouchableOpacity>
					))}
				</View>
			</View>

			<FlatList
				data={filtered}
				keyExtractor={(item) => item.SanPhamID}
				numColumns={2}
				renderItem={({ item }) => (
					<View style={styles.gridItem}>
						<ProductCard product={item} />
					</View>
				)}
				columnWrapperStyle={{ justifyContent: 'space-between', paddingHorizontal: 8 }}
				contentContainerStyle={{ padding: 8 }}
			/>
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1, backgroundColor: '#ffffff' },
	header: { height: 56, backgroundColor: '#004d99', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, justifyContent: 'space-between' },
	menuButton: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
	headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
	bannerPlaceholder: { height: 120, backgroundColor: '#e9f2ff', justifyContent: 'center', alignItems: 'center' },
	bannerText: { fontSize: 20, fontWeight: '800', color: '#004d99' },
	logoStrip: { paddingVertical: 12, backgroundColor: '#fff' },
	logoTile: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#f5f7fb', justifyContent: 'center', alignItems: 'center', marginHorizontal: 8 },
	logoTileActive: { backgroundColor: '#e6f0ff' },
	logoImage: { width: 44, height: 28, resizeMode: 'contain' },
	sortBar: { flexDirection: 'row', alignItems: 'center', padding: 8, backgroundColor: '#fff' },
	filterButton: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: '#f6f8fb', marginRight: 8 },
	filterText: { marginLeft: 6, color: '#333', fontWeight: '600' },
	sortOptions: { flexDirection: 'row', alignItems: 'center', flexWrap: 'nowrap' },
	sortOption: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 18, marginRight: 8, backgroundColor: '#f6f8fb' },
	sortOptionActive: { backgroundColor: '#e6f0ff' },
	sortOptionText: { color: '#333', fontWeight: '600' },
	sortOptionTextActive: { color: '#004d99', fontWeight: '800' },
	gridItem: { flex: 1, marginBottom: 12, marginHorizontal: 4 },
	centerScreen: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});


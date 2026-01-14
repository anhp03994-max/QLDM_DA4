import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Platform, ScrollView, View, Dimensions } from 'react-native';

// Import PagerView only on native platforms
let PagerView: any = null;
if (Platform.OS !== 'web') {
  try {
    PagerView = require('react-native-pager-view').default;
  } catch (error) {
    // PagerView not available
  }
}

const { width: screenWidth } = Dimensions.get('window');

export interface PlatformPagerViewProps {
  style?: any;
  initialPage?: number;
  onPageSelected?: (event: { nativeEvent: { position: number } }) => void;
  children: React.ReactNode[];
}

export interface PlatformPagerViewRef {
  setPage: (page: number) => void;
}

const PlatformPagerView = forwardRef<PlatformPagerViewRef, PlatformPagerViewProps>(
  ({ style, initialPage = 0, onPageSelected, children }, ref) => {
    const [currentPage, setCurrentPage] = useState(initialPage);
    const scrollViewRef = useRef<ScrollView>(null);
    const nativePagerRef = useRef<any>(null);

    useImperativeHandle(ref, () => ({
      setPage: (page: number) => {
        if (Platform.OS === 'web') {
          // On web, scroll to the specific page
          scrollViewRef.current?.scrollTo({
            x: page * screenWidth,
            animated: true,
          });
        } else if (PagerView && nativePagerRef.current) {
          // On native, use PagerView's setPage method
          nativePagerRef.current.setPage(page);
        }
      },
    }));

    if (Platform.OS === 'web') {
      // Web implementation using ScrollView
      const handleScroll = (event: any) => {
        const offsetX = event.nativeEvent.contentOffset.x;
        const page = Math.round(offsetX / screenWidth);
        
        if (page !== currentPage) {
          setCurrentPage(page);
          onPageSelected?.({ nativeEvent: { position: page } });
        }
      };

      return (
        <ScrollView
          ref={scrollViewRef}
          style={[{ width: '100%' }, style]}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScroll}
          contentContainerStyle={{ flexDirection: 'row' }}
          scrollEventThrottle={16}
        >
          {React.Children.map(children, (child, index) => (
            <View key={index} style={{ width: screenWidth, height: '100%' }}>
              {child}
            </View>
          ))}
        </ScrollView>
      );
    }

    // Native implementation using PagerView
    if (!PagerView) {
      // Fallback if PagerView is not available
      return (
        <View style={style}>
          {React.Children.toArray(children)[currentPage] || children[0]}
        </View>
      );
    }

    return (
      <PagerView
        ref={nativePagerRef}
        style={style}
        initialPage={initialPage}
        onPageSelected={onPageSelected}
      >
        {children}
      </PagerView>
    );
  }
);

PlatformPagerView.displayName = 'PlatformPagerView';

export default PlatformPagerView;
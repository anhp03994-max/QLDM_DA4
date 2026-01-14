import { Platform, ViewStyle } from 'react-native';

/**
 * Creates platform-specific elevation styles
 * On iOS: uses shadow properties
 * On Android: uses elevation property
 */
export const createElevationStyle = (elevation: number): ViewStyle => {
  if (Platform.OS === 'android') {
    return {
      elevation,
    };
  }
  
  return {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: Math.round(elevation / 2),
    },
    shadowOpacity: elevation * 0.05,
    shadowRadius: Math.round(elevation / 2),
  };
};

/**
 * Common shadow styles for different elevation levels
 */
export const shadowStyles = {
  small: createElevationStyle(2),
  medium: createElevationStyle(4),
  large: createElevationStyle(8),
  extraLarge: createElevationStyle(12),
};
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { SymbolWeight, SymbolView } from 'expo-symbols';
import React from 'react';
import { Platform, StyleProp, ViewStyle, TextStyle } from 'react-native';

const MAPPING = {
  'house.fill': 'home',
  'paperplane.fill': 'send',
  'chevron.left.forwardslash.chevron.right': 'code',
  'chevron.right': 'chevron-right',
  'checkmark': 'check',
} as Partial<
  Record<
    import('expo-symbols').SymbolViewProps['name'],
    React.ComponentProps<typeof MaterialIcons>['name']
  >
>;

export type IconSymbolName = keyof typeof MAPPING;

/**
 * An icon component that uses native symbols on iOS, and MaterialIcons on Android and web. This ensures a consistent look across platforms, and optimal resource usage.
 *
 * Icon `name`s are based on SFSymbols for iOS.
 *
 * Requires an Expo SDK 51+ target. For usage with Expo SDK 50 or lower, see the iOS only version in the [Expo SDK 50 tab](https://docs.expo.dev/ui-programming/user-interface-libraries/#expo-sdk-50-and-lower).
 */
export function IconSymbol({
  name,
  size = 24,
  color,
  style,
  weight = 'regular',
}: {
  name: IconSymbolName;
  size?: number;
  color: string;
  style?: StyleProp<ViewStyle>;
  weight?: SymbolWeight;
}) {
  if (Platform.OS === 'ios') {
    return (
      <SymbolView
        weight={weight}
        tintColor={color}
        resizeMode="scaleAspectFit"
        name={name}
        style={[
          {
            width: size,
            height: size,
          },
          style,
        ]}
      />
    );
  }

  const iconName = MAPPING[name];
  if (!iconName) {
    // Fallback to a default icon if mapping not found
    return (
      <MaterialIcons
        color={color}
        size={size}
        name="help-outline"
        style={style as StyleProp<TextStyle>}
      />
    );
  }

  return (
    <MaterialIcons
      color={color}
      size={size}
      name={iconName}
      style={style as StyleProp<TextStyle>}
    />
  );
}

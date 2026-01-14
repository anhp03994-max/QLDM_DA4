import { StyleSheet, Dimensions, TextStyle, ViewStyle } from 'react-native';

const { width, height } = Dimensions.get('window');

// Modern color palette keeping current primary theme
export const COLORS = {
  // Main theme colors
  primary: '#1e40af',
  primaryLight: '#3b82f6',
  primaryDark: '#1e3a8a',

  // Supporting colors
  secondary: '#f8fafc',
  accent: '#06b6d4',
  success: '#10b981',
  danger: '#ef4444',
  warning: '#f59e0b',

  // Backgrounds
  background: '#ffffff',
  backgroundLight: '#f8fafc',
  backgroundCard: '#ffffff',

  // Text colors
  text: '#1f2937',
  textSecondary: '#6b7280',
  textMuted: '#9ca3af',
  textWhite: '#ffffff',

  // Border & input
  border: '#e5e7eb',
  borderLight: '#f3f4f6',
  inputBg: '#f9fafb',
  placeholder: '#9ca3af',

  // Effects
  shadow: 'rgba(0, 0, 0, 0.1)',
  overlay: 'rgba(0, 0, 0, 0.5)',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const TYPOGRAPHY = {
  // Font sizes
  title: 28,
  subtitle: 18,
  body: 16,
  caption: 14,
  small: 12,

  // Font weights
  light: '300' as TextStyle['fontWeight'],
  regular: '400' as TextStyle['fontWeight'],
  medium: '500' as TextStyle['fontWeight'],
  semibold: '600' as TextStyle['fontWeight'],
  bold: '700' as TextStyle['fontWeight'],
};

export const LAYOUT = {
  // Dimensions
  inputHeight: 52,
  buttonHeight: 52,
  cardRadius: 16,
  inputRadius: 12,
  iconSize: 24,
  logoSize: 64,

  // Screen padding
  screenPadding: 20,
  cardPadding: 24,
};

export const authStyles = StyleSheet.create({
  // Main containers
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  } as ViewStyle,

  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  } as ViewStyle,

  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: LAYOUT.screenPadding,
    paddingVertical: SPACING.lg,
  } as ViewStyle,

  // Main content container (fullscreen)
  mainContent: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: LAYOUT.screenPadding,
  } as ViewStyle,

  // Header
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xxl,
    paddingTop: SPACING.xl,
  } as ViewStyle,

  logo: {
    width: LAYOUT.logoSize + 16,
    height: LAYOUT.logoSize + 16,
    borderRadius: (LAYOUT.logoSize + 16) / 4,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  } as ViewStyle,

  title: {
    fontSize: TYPOGRAPHY.title,
    fontWeight: TYPOGRAPHY.bold,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.sm,
  } as TextStyle,

  subtitle: {
    fontSize: TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  } as TextStyle,

  // Form styles
  form: {
    marginBottom: SPACING.xxl,
  } as ViewStyle,

  inputGroup: {
    marginBottom: SPACING.lg,
  } as ViewStyle,

  inputLabel: {
    fontSize: TYPOGRAPHY.caption,
    fontWeight: TYPOGRAPHY.medium,
    color: COLORS.text,
    marginBottom: SPACING.sm,
  } as TextStyle,

  inputContainer: {
    position: 'relative',
  } as ViewStyle,

  input: {
    height: LAYOUT.inputHeight,
    backgroundColor: COLORS.inputBg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: LAYOUT.inputRadius,
    paddingHorizontal: SPACING.md,
    paddingLeft: SPACING.xxl,
    fontSize: TYPOGRAPHY.body,
    color: COLORS.text,
    fontWeight: TYPOGRAPHY.regular,
  } as TextStyle,

  inputFocused: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.backgroundCard,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  } as TextStyle,

  inputIcon: {
    position: 'absolute',
    left: SPACING.md,
    top: (LAYOUT.inputHeight - LAYOUT.iconSize) / 2,
    zIndex: 1,
  } as ViewStyle,

  inputRightIcon: {
    position: 'absolute',
    right: SPACING.md,
    top: (LAYOUT.inputHeight - LAYOUT.iconSize) / 2,
    zIndex: 1,
  } as ViewStyle,

  inputError: {
    borderColor: COLORS.danger,
    backgroundColor: '#fef2f2',
  } as TextStyle,

  errorText: {
    color: COLORS.danger,
    fontSize: TYPOGRAPHY.small,
    marginTop: SPACING.xs,
    fontWeight: TYPOGRAPHY.medium,
  } as TextStyle,

  // Button styles
  button: {
    height: LAYOUT.buttonHeight,
    backgroundColor: COLORS.primary,
    borderRadius: LAYOUT.inputRadius,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.lg,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  } as ViewStyle,

  buttonPressed: {
    backgroundColor: COLORS.primaryDark,
    transform: [{ scale: 0.98 }],
  } as ViewStyle,

  buttonDisabled: {
    backgroundColor: COLORS.textMuted,
    shadowOpacity: 0,
    elevation: 0,
  } as ViewStyle,

  buttonText: {
    color: COLORS.textWhite,
    fontSize: TYPOGRAPHY.body,
    fontWeight: TYPOGRAPHY.semibold,
    marginLeft: SPACING.sm,
  } as TextStyle,

  // Loading states
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  } as ViewStyle,

  loadingText: {
    color: COLORS.textWhite,
    fontSize: TYPOGRAPHY.body,
    fontWeight: TYPOGRAPHY.medium,
    marginLeft: SPACING.sm,
  } as TextStyle,

  // Links
  linkContainer: {
    alignItems: 'center',
    marginTop: SPACING.xl,
  } as ViewStyle,

  linkText: {
    fontSize: TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
  } as TextStyle,

  linkHighlight: {
    color: COLORS.primary,
    fontWeight: TYPOGRAPHY.semibold,
  } as TextStyle,

  // Keyboard avoiding
  keyboardAvoidingView: {
    flex: 1,
  } as ViewStyle,

  // Utilities
  centerContent: {
    justifyContent: 'center',
    alignItems: 'center',
  } as ViewStyle,

  row: {
    flexDirection: 'row',
    alignItems: 'center',
  } as ViewStyle,
});

export default authStyles;

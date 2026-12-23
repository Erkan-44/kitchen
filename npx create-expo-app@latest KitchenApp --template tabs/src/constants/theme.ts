import { Platform } from 'react-native';

export const COLORS = {
  // Ana Yüzey ve Zemin Renkleri (Beyaz & Doğal Yeşil)
  background: '#F6F9F8',
  surface: '#FFFFFF',
  surfaceAlt: '#EDF5F2',
  surfaceMuted: '#F1F5F9',

  // Marka ve Vurgu Renkleri
  primary: '#10B981',
  primaryDark: '#059669',
  primaryLight: '#D1FAE5',
  primarySoft: '#ECFDF5',
  accent: '#064E3B',
  accentSoft: '#E6F4F0',

  // Metin Renkleri
  text: '#1E293B',
  textSecondary: '#475569',
  textMuted: '#64748B',
  textLight: '#94A3B8',
  textOnPrimary: '#FFFFFF',

  // Durum ve Uyarı Renkleri
  warning: '#F59E0B',
  warningSoft: '#FEF3C7',
  warningText: '#92400E',
  danger: '#EF4444',
  dangerSoft: '#FEE2E2',
  dangerText: '#991B1B',
  success: '#10B981',
  successSoft: '#D1FAE5',
  info: '#0EA5E9',
  infoSoft: '#E0F2FE',

  // Çerçeve ve Ayırıcılar
  border: '#E2ECE8',
  borderLight: '#EFF5F3',

  // Makro Besin Renkleri
  macro: {
    calories: '#10B981',
    protein: '#0D9488',
    carbs: '#F59E0B',
    fat: '#6366F1',
  },
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADIUS = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  full: 9999,
} as const;

export const TYPOGRAPHY = {
  hero: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800' as const,
    letterSpacing: -0.5,
  },
  h1: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
  h2: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700' as const,
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400' as const,
  },
  bodyMedium: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500' as const,
  },
  bodySemibold: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600' as const,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500' as const,
  },
  small: {
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600' as const,
  },
} as const;

export const SHADOWS = {
  card: Platform.select({
    ios: {
      shadowColor: '#064E3B',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
    android: {
      elevation: 3,
    },
    default: {
      shadowColor: '#064E3B',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
  }),
  soft: Platform.select({
    ios: {
      shadowColor: '#064E3B',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 6,
    },
    android: {
      elevation: 1,
    },
    default: {
      shadowColor: '#064E3B',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 6,
    },
  }),
  floating: Platform.select({
    ios: {
      shadowColor: '#064E3B',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 18,
    },
    android: {
      elevation: 6,
    },
    default: {
      shadowColor: '#064E3B',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 18,
    },
  }),
} as const;

export const THEME = {
  colors: COLORS,
  spacing: SPACING,
  radius: RADIUS,
  typography: TYPOGRAPHY,
  shadows: SHADOWS,
} as const;

export type AppTheme = typeof THEME;

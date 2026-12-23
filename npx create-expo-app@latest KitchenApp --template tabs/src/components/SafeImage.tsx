import { Image, ImageContentFit } from 'expo-image';
import {
  Beef,
  Carrot,
  CupSoda,
  Flame,
  Milk,
  Nut,
  Wheat,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { CATEGORY_META_MAP } from '../data/seedData';
import { ProductCategory } from '../types/types';

interface CategoryIconProps {
  category: ProductCategory;
  size?: number;
  color?: string;
}

export function CategoryVectorIcon({
  category,
  size = 24,
  color,
}: CategoryIconProps) {
  const meta = CATEGORY_META_MAP[category];
  const iconColor = color ?? meta?.accentColor ?? '#10B981';

  switch (category) {
    case 'Sebze & Meyve':
      return <Carrot size={size} color={iconColor} strokeWidth={2.1} />;
    case 'Et & Tavuk & Balık':
      return <Beef size={size} color={iconColor} strokeWidth={2.1} />;
    case 'Süt & Kahvaltılık':
      return <Milk size={size} color={iconColor} strokeWidth={2.1} />;
    case 'Bakliyat & Tahıl':
      return <Wheat size={size} color={iconColor} strokeWidth={2.1} />;
    case 'Baharat & Soslar':
      return <Flame size={size} color={iconColor} strokeWidth={2.1} />;
    case 'İçecekler':
      return <CupSoda size={size} color={iconColor} strokeWidth={2.1} />;
    case 'Atıştırmalıklar':
      return <Nut size={size} color={iconColor} strokeWidth={2.1} />;
    default:
      return <Carrot size={size} color={iconColor} strokeWidth={2.1} />;
  }
}

interface SafeImageProps {
  uri?: string | null;
  category: ProductCategory;
  style?: StyleProp<ViewStyle>;
  iconSize?: number;
  contentFit?: ImageContentFit;
}

/**
 * Ağ hatalarında veya boş görsellerde uygulamanın çökmesini önleyen güvenli görsel bileşeni.
 * Görsel yoksa ya da yüklenemezse kategoriye özel vektörel ikon kartı gösterir.
 */
export function SafeImage({
  uri,
  category,
  style,
  iconSize = 26,
  contentFit = 'cover',
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);
  const trimmedUri = typeof uri === 'string' ? uri.trim() : '';

  useEffect(() => {
    setHasError(false);
  }, [trimmedUri]);

  const meta = CATEGORY_META_MAP[category];
  const softBg = meta?.softColor ?? '#ECFDF5';
  const accent = meta?.accentColor ?? '#10B981';

  const canRenderRemote =
    trimmedUri.length > 0 &&
    (trimmedUri.startsWith('http://') || trimmedUri.startsWith('https://')) &&
    !hasError;

  if (!canRenderRemote) {
    return (
      <View
        style={[
          styles.fallbackContainer,
          { backgroundColor: softBg },
          style,
        ]}
      >
        <View style={[styles.fallbackRing, { borderColor: `${accent}33` }]}>
          <CategoryVectorIcon
            category={category}
            size={iconSize}
            color={accent}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.imageWrapper, { backgroundColor: softBg }, style]}>
      <Image
        source={{ uri: trimmedUri }}
        style={StyleSheet.absoluteFill}
        contentFit={contentFit}
        cachePolicy="memory-disk"
        transition={180}
        onError={() => setHasError(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  imageWrapper: {
    overflow: 'hidden',
  },
  fallbackContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fallbackRing: {
    width: '72%',
    height: '72%',
    borderRadius: 999,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

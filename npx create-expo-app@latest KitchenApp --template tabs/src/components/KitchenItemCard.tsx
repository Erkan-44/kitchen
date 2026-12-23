import { Check, Minus, Plus, ShoppingBag } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { KitchenItem } from '../types/types';
import { formatQuantity } from '../utils/nutrition';
import { SafeImage } from './SafeImage';

interface KitchenItemCardProps {
  item: KitchenItem;
  isInShoppingList: boolean;
  onPress: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
  onAddToShopping: () => void;
}

export function KitchenItemCard({
  item,
  isInShoppingList,
  onPress,
  onIncrement,
  onDecrement,
  onAddToShopping,
}: KitchenItemCardProps) {
  const isOut = item.quantity <= 0;
  const isLow = item.quantity > 0 && item.quantity <= item.minThreshold;
  const nutritionBasis =
    item.unit === 'adet' ? '1 adet' : item.unit === 'ml' ? '100 ml' : '100 g';

  const statusConfig = isOut
    ? {
        label: 'Tükendi',
        bg: COLORS.dangerSoft,
        text: COLORS.dangerText,
      }
    : isLow
      ? {
          label: 'Kritik',
          bg: COLORS.warningSoft,
          text: COLORS.warningText,
        }
      : {
          label: 'Stokta',
          bg: COLORS.primarySoft,
          text: COLORS.primaryDark,
        };

  return (
    <View style={[styles.card, isOut && styles.cardOut]}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.topRow, pressed && { opacity: 0.78 }]}
      >
        <SafeImage
          uri={item.imageUrl}
          category={item.category}
          style={styles.thumbnail}
          iconSize={28}
        />

        <View style={styles.infoCol}>
          <View style={styles.titleRow}>
            <Text style={styles.name} numberOfLines={1}>
              {item.name}
            </Text>
            <View
              style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}
            >
              <Text style={[styles.statusText, { color: statusConfig.text }]}>
                {statusConfig.label}
              </Text>
            </View>
          </View>

          <Text style={styles.categoryLabel}>{item.category}</Text>

          {/* Besin Değeri Etiketi */}
          <View style={styles.nutritionRow}>
            <Text style={styles.basisText}>{nutritionBasis}:</Text>
            <View style={styles.calChip}>
              <Text style={styles.calChipText}>
                {Math.round(item.nutrition.calories)} kcal
              </Text>
            </View>
            <Text style={styles.macroText}>
              P {item.nutrition.protein}g • K {item.nutrition.carbs}g • Y{' '}
              {item.nutrition.fat}g
            </Text>
          </View>
        </View>
      </Pressable>

      {/* Alt Kontrol Çubuğu */}
      <View style={styles.bottomRow}>
        <View style={styles.leftActions}>
          <Text
            style={[
              styles.quantityText,
              isOut && { color: COLORS.danger },
              isLow && { color: COLORS.warningText },
            ]}
          >
            {formatQuantity(item.quantity, item.unit)}
          </Text>

          {(isOut || isLow) && (
            <Pressable
              onPress={onAddToShopping}
              disabled={isInShoppingList}
              style={[
                styles.shopChip,
                isInShoppingList && styles.shopChipAdded,
              ]}
            >
              {isInShoppingList ? (
                <Check size={13} color={COLORS.primaryDark} strokeWidth={2.5} />
              ) : (
                <ShoppingBag
                  size={13}
                  color={COLORS.accent}
                  strokeWidth={2.2}
                />
              )}
              <Text
                style={[
                  styles.shopChipText,
                  isInShoppingList && styles.shopChipTextAdded,
                ]}
              >
                {isInShoppingList ? 'Listede' : 'Listeye Ekle'}
              </Text>
            </Pressable>
          )}
        </View>

        <View style={styles.stepperGroup}>
          <Pressable
            onPress={onDecrement}
            disabled={item.quantity <= 0}
            style={({ pressed }) => [
              styles.stepBtn,
              item.quantity <= 0 && styles.stepBtnDisabled,
              pressed && styles.stepBtnPressed,
            ]}
            hitSlop={6}
          >
            <Minus
              size={16}
              color={item.quantity <= 0 ? COLORS.textLight : COLORS.accent}
              strokeWidth={2.4}
            />
          </Pressable>

          <Text style={styles.stepAmountHint}>±{item.stepAmount}</Text>

          <Pressable
            onPress={onIncrement}
            style={({ pressed }) => [
              styles.stepBtn,
              styles.stepBtnAdd,
              pressed && styles.stepBtnPressed,
            ]}
            hitSlop={6}
          >
            <Plus size={16} color={COLORS.textOnPrimary} strokeWidth={2.4} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  cardOut: {
    borderColor: '#FECACA',
    backgroundColor: '#FFFCFC',
  },
  topRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    alignItems: 'center',
  },
  thumbnail: {
    width: 66,
    height: 66,
    borderRadius: RADIUS.md,
  },
  infoCol: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  name: {
    ...TYPOGRAPHY.h3,
    color: COLORS.accent,
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  statusText: {
    ...TYPOGRAPHY.small,
  },
  categoryLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  nutritionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  basisText: {
    ...TYPOGRAPHY.small,
    color: COLORS.textLight,
  },
  calChip: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
  },
  calChipText: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryDark,
  },
  macroText: {
    ...TYPOGRAPHY.small,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    paddingTop: SPACING.sm + 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  quantityText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.accent,
  },
  shopChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.warningSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  shopChipAdded: {
    backgroundColor: COLORS.primarySoft,
  },
  shopChipText: {
    ...TYPOGRAPHY.small,
    color: COLORS.accent,
  },
  shopChipTextAdded: {
    color: COLORS.primaryDark,
  },
  stepperGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepAmountHint: {
    ...TYPOGRAPHY.small,
    color: COLORS.textLight,
    minWidth: 28,
    textAlign: 'center',
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnAdd: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  stepBtnDisabled: {
    opacity: 0.45,
  },
  stepBtnPressed: {
    transform: [{ scale: 0.94 }],
  },
});

import { CheckCircle2, Flame, Minus, Plus, X } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { DayOfWeek, KitchenItem, PlannerSlotMeal, Recipe } from '../types/types';
import { evaluateRecipeMatch, getMatchBadgeInfo } from '../utils/recipeMatch';
import { SafeImage } from './SafeImage';

interface PlannerRecipePickerModalProps {
  visible: boolean;
  day: DayOfWeek;
  mealType: PlannerSlotMeal;
  recipes: Recipe[];
  kitchenItems: KitchenItem[];
  onClose: () => void;
  onSelect: (recipeId: string, servings: number) => void;
}

export function PlannerRecipePickerModal({
  visible,
  day,
  mealType,
  recipes,
  kitchenItems,
  onClose,
  onSelect,
}: PlannerRecipePickerModalProps) {
  const [servings, setServings] = useState(1);

  const sortedRecipes = useMemo(() => {
    return recipes
      .map((recipe) => {
        const match = evaluateRecipeMatch(recipe, kitchenItems, servings);
        const mealBonus = recipe.mealTypes.includes(mealType) ? 1 : 0;
        return { recipe, match, mealBonus };
      })
      .sort((a, b) => {
        if (b.mealBonus !== a.mealBonus) return b.mealBonus - a.mealBonus;
        return b.match.matchPercentage - a.match.matchPercentage;
      });
  }, [recipes, kitchenItems, servings, mealType]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTouch} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View>
              <Text style={styles.title}>
                {day} • {mealType}
              </Text>
              <Text style={styles.subtitle}>
                Öğün için tarif ve porsiyon seç
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={20} color={COLORS.textMuted} />
            </Pressable>
          </View>

          <View style={styles.servingsBar}>
            <Text style={styles.servingsLabel}>Planlanan Porsiyon:</Text>
            <View style={styles.stepper}>
              <Pressable
                onPress={() => setServings((s) => Math.max(1, s - 1))}
                style={styles.stepBtn}
              >
                <Minus size={15} color={COLORS.accent} strokeWidth={2.5} />
              </Pressable>
              <Text style={styles.servingsVal}>{servings} Kişilik</Text>
              <Pressable
                onPress={() => setServings((s) => Math.min(6, s + 1))}
                style={[styles.stepBtn, styles.stepBtnAdd]}
              >
                <Plus size={15} color={COLORS.textOnPrimary} strokeWidth={2.5} />
              </Pressable>
            </View>
          </View>

          <FlatList
            data={sortedRecipes}
            keyExtractor={(item) => item.recipe.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            ItemSeparatorComponent={() => <View style={{ height: SPACING.sm }} />}
            renderItem={({ item }) => {
              const badge = getMatchBadgeInfo(item.match);
              return (
                <Pressable
                  onPress={() => {
                    onSelect(item.recipe.id, servings);
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.recipeRow,
                    pressed && styles.recipeRowPressed,
                  ]}
                >
                  <SafeImage
                    uri={item.recipe.imageUrl}
                    category="Sebze & Meyve"
                    style={styles.thumb}
                    iconSize={22}
                  />
                  <View style={styles.infoCol}>
                    <View style={styles.nameRow}>
                      <Text style={styles.recipeName} numberOfLines={1}>
                        {item.recipe.title}
                      </Text>
                      {item.mealBonus > 0 && (
                        <View style={styles.slotTag}>
                          <Text style={styles.slotTagText}>{mealType}</Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.metaRow}>
                      <View style={styles.kcalChip}>
                        <Flame size={11} color={COLORS.primaryDark} />
                        <Text style={styles.kcalText}>
                          {item.recipe.nutritionPerServing.calories} kcal
                        </Text>
                      </View>
                      <View style={styles.matchPill}>
                        {badge.tone === 'perfect' && (
                          <CheckCircle2 size={11} color={COLORS.primaryDark} />
                        )}
                        <Text style={styles.matchText}>{badge.label}</Text>
                      </View>
                    </View>
                  </View>
                </Pressable>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  backdropTouch: {
    flex: 1,
  },
  sheet: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
    maxHeight: '82%',
  },
  handle: {
    width: 42,
    height: 4,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.h2,
    color: COLORS.accent,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  servingsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.md,
  },
  servingsLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  stepBtn: {
    width: 28,
    height: 28,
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
  servingsVal: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.accent,
  },
  listContent: {
    paddingBottom: SPACING.lg,
  },
  recipeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.sm + 2,
    ...SHADOWS.soft,
  },
  recipeRowPressed: {
    opacity: 0.85,
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.sm,
  },
  infoCol: {
    flex: 1,
    gap: 4,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.xs,
  },
  recipeName: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.accent,
    flex: 1,
  },
  slotTag: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  slotTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  kcalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  kcalText: {
    ...TYPOGRAPHY.small,
    color: COLORS.textSecondary,
  },
  matchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: COLORS.background,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
  },
  matchText: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryDark,
  },
});

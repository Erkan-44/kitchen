import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChefHat,
  Clock,
  Minus,
  Plus,
  ShoppingBasket,
  Sparkles,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NutritionRing } from '../../src/components/NutritionRing';
import { SafeImage } from '../../src/components/SafeImage';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../src/constants/theme';
import { useKitchenStore } from '../../src/store/useKitchenStore';
import { MealType } from '../../src/types/types';
import { formatQuantity } from '../../src/utils/nutrition';
import {
  evaluateRecipeMatch,
  findMatchingKitchenItem,
  getMatchBadgeInfo,
  scaleIngredientAmount,
  scaleRecipeNutrition,
} from '../../src/utils/recipeMatch';

const SERVING_PRESETS = [1, 2, 3, 4];
const MEAL_OPTIONS: MealType[] = ['Kahvaltı', 'Öğle', 'Akşam', 'Ara Öğün'];

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const recipes = useKitchenStore((state) => state.recipes);
  const kitchenItems = useKitchenStore((state) => state.kitchenItems);
  const cookRecipe = useKitchenStore((state) => state.cookRecipe);
  const addToShoppingList = useKitchenStore((state) => state.addToShoppingList);

  const recipe = useMemo(
    () => recipes.find((r) => r.id === id),
    [recipes, id]
  );

  const [servings, setServings] = useState<number>(recipe?.baseServings ?? 1);
  const [selectedMeal, setSelectedMeal] = useState<MealType>(
    recipe?.mealTypes[0] ?? 'Öğle'
  );
  const [nutritionMode, setNutritionMode] = useState<'total' | 'serving'>(
    'total'
  );
  const [confirmMissingVisible, setConfirmMissingVisible] = useState(false);

  const matchInfo = useMemo(() => {
    if (!recipe) return null;
    return evaluateRecipeMatch(recipe, kitchenItems, servings);
  }, [recipe, kitchenItems, servings]);

  const scaledTotalNutrition = useMemo(() => {
    if (!recipe) return { calories: 0, protein: 0, carbs: 0, fat: 0 };
    return scaleRecipeNutrition(recipe.nutritionPerServing, servings);
  }, [recipe, servings]);

  if (!recipe || !matchInfo) {
    return (
      <SafeAreaView style={styles.notFoundContainer}>
        <Text style={styles.notFoundTitle}>Tarif Bulunamadı</Text>
        <Text style={styles.notFoundDesc}>
          Aradığınız tarif mevcut değil veya kaldırılmış olabilir.
        </Text>
        <Pressable onPress={() => router.back()} style={styles.backFallbackBtn}>
          <Text style={styles.backFallbackText}>Tariflere Dön</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const badge = getMatchBadgeInfo(matchInfo);
  const hasInsufficientStock = matchInfo.missingIngredients.length > 0;
  const totalMinutes = recipe.prepTimeMinutes + recipe.cookTimeMinutes;
  const displayedNutrition =
    nutritionMode === 'total' ? scaledTotalNutrition : recipe.nutritionPerServing;

  const addMissingListToShopping = (
    missingList: typeof matchInfo.missingIngredients
  ) => {
    if (missingList.length === 0) return;
    for (const missing of missingList) {
      const matchedItem = findMatchingKitchenItem(
        kitchenItems,
        missing.itemId,
        missing.name
      );
      addToShoppingList({
        itemId: matchedItem?.id ?? missing.itemId,
        name: missing.name,
        category: matchedItem?.category ?? 'Sebze & Meyve',
        quantity: missing.shortfallAmount,
        unit: missing.unit,
        checked: false,
        source: 'recipe',
        sourceLabel: recipe.title,
        nutrition: matchedItem?.nutrition,
      });
    }

    Alert.alert(
      'Alışveriş Listesine Eklendi',
      `${servings} kişilik tarif için ${missingList.length} eksik malzeme alışveriş listesine eklendi.`
    );
  };

  const handleAddMissingToShopping = () => {
    addMissingListToShopping(matchInfo.missingIngredients);
  };

  const executeCook = (allowMissing: boolean) => {
    const result = cookRecipe(recipe.id, servings, selectedMeal, allowMissing);
    if (!result.success) {
      setConfirmMissingVisible(true);
      return;
    }

    const extraShoppingNote =
      result.addedToShoppingCount > 0
        ? `\n• Eksik/kritik ${result.addedToShoppingCount} malzeme Alışveriş Listesine eklendi.`
        : '';

    Alert.alert(
      'Afiyet olsun!',
      `Yemek günlüğüne eklendi (${recipe.nutritionPerServing.calories} kcal • ${selectedMeal}) ve stoklar güncellendi.${extraShoppingNote}`,
      [
        {
          text: 'Mutfağıma Bak',
          onPress: () => router.replace('/(tabs)'),
        },
        {
          text: 'Tamam',
          style: 'default',
        },
      ]
    );
  };

  const handleCookRecipe = () => {
    if (hasInsufficientStock) {
      setConfirmMissingVisible(true);
      return;
    }
    executeCook(false);
  };

  const handleConfirmCookWithMissing = () => {
    setConfirmMissingVisible(false);
    executeCook(true);
  };

  const handleAddMissingOnly = () => {
    setConfirmMissingVisible(false);
    addMissingListToShopping(matchInfo.missingIngredients);
  };

  return (
    <View style={styles.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}
      >
        {/* Tam Genişlik Hero Görsel */}
        <View style={styles.heroWrap}>
          <SafeImage
            uri={recipe.imageUrl}
            category="Sebze & Meyve"
            style={styles.heroImage}
            iconSize={56}
          />

          <Pressable
            onPress={() => router.back()}
            style={[styles.backBtn, { top: insets.top + 10 }]}
            hitSlop={8}
          >
            <ArrowLeft size={20} color={COLORS.accent} strokeWidth={2.4} />
          </Pressable>

          <View
            style={[
              styles.heroMatchPill,
              {
                top: insets.top + 12,
                backgroundColor:
                  badge.tone === 'perfect'
                    ? COLORS.primary
                    : badge.tone === 'partial'
                      ? COLORS.warningSoft
                      : COLORS.dangerSoft,
              },
            ]}
          >
            <Text
              style={[
                styles.heroMatchText,
                {
                  color:
                    badge.tone === 'perfect'
                      ? COLORS.textOnPrimary
                      : badge.tone === 'partial'
                        ? COLORS.warningText
                        : COLORS.dangerText,
                },
              ]}
            >
              {badge.label}
            </Text>
          </View>
        </View>

        <View style={styles.contentBody}>
          {/* Başlık ve Meta */}
          <View style={styles.metaChipRow}>
            <View style={styles.catBadge}>
              <Text style={styles.catBadgeText}>{recipe.category}</Text>
            </View>
            <View style={styles.metaChip}>
              <Clock size={13} color={COLORS.textSecondary} />
              <Text style={styles.metaChipText}>
                Hazırlık {recipe.prepTimeMinutes} dk + Pişirme{' '}
                {recipe.cookTimeMinutes} dk ({totalMinutes} dk)
              </Text>
            </View>
          </View>

          <Text style={styles.title}>{recipe.title}</Text>
          <Text style={styles.description}>{recipe.description}</Text>

          {/* Canlı Porsiyon Ayarlayıcı */}
          <View style={styles.card}>
            <View style={styles.portionHeader}>
              <View>
                <Text style={styles.cardTitle}>Porsiyon Ölçekleyici</Text>
                <Text style={styles.cardSubtitle}>
                  Malzeme gramajı ve besin değerleri anlık güncellenir
                </Text>
              </View>
              <View style={styles.stepperGroup}>
                <Pressable
                  onPress={() => setServings((s) => Math.max(1, s - 1))}
                  disabled={servings <= 1}
                  style={[
                    styles.stepBtn,
                    servings <= 1 && styles.stepBtnDisabled,
                  ]}
                >
                  <Minus
                    size={17}
                    color={servings <= 1 ? COLORS.textLight : COLORS.accent}
                    strokeWidth={2.5}
                  />
                </Pressable>
                <Text style={styles.servingsCounter}>{servings} Kişilik</Text>
                <Pressable
                  onPress={() => setServings((s) => Math.min(8, s + 1))}
                  disabled={servings >= 8}
                  style={[styles.stepBtn, styles.stepBtnAdd]}
                >
                  <Plus
                    size={17}
                    color={COLORS.textOnPrimary}
                    strokeWidth={2.5}
                  />
                </Pressable>
              </View>
            </View>

            <View style={styles.presetRow}>
              {SERVING_PRESETS.map((preset) => {
                const active = servings === preset;
                return (
                  <Pressable
                    key={preset}
                    onPress={() => setServings(preset)}
                    style={[
                      styles.presetChip,
                      active && styles.presetChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetChipText,
                        active && styles.presetChipTextActive,
                      ]}
                    >
                      {preset} Kişilik
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Besin Değerleri Halkası */}
          <View style={styles.card}>
            <View style={styles.nutritionHeader}>
              <Text style={styles.cardTitle}>Besin Değerleri</Text>
              <View style={styles.modeSwitch}>
                <Pressable
                  onPress={() => setNutritionMode('total')}
                  style={[
                    styles.modeBtn,
                    nutritionMode === 'total' && styles.modeBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modeBtnText,
                      nutritionMode === 'total' && styles.modeBtnTextActive,
                    ]}
                  >
                    {servings} Kişilik
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setNutritionMode('serving')}
                  style={[
                    styles.modeBtn,
                    nutritionMode === 'serving' && styles.modeBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modeBtnText,
                      nutritionMode === 'serving' && styles.modeBtnTextActive,
                    ]}
                  >
                    1 Porsiyon
                  </Text>
                </Pressable>
              </View>
            </View>

            <NutritionRing
              nutrition={displayedNutrition}
              subtitle={
                nutritionMode === 'total'
                  ? `${servings} Porsiyon`
                  : '1 Porsiyon'
              }
            />
          </View>

          {/* Malzeme Listesi & Stok Kontrolü */}
          <View style={styles.card}>
            <View style={styles.ingredientsHeader}>
              <Text style={styles.cardTitle}>
                Malzemeler ({servings} Kişilik)
              </Text>
              {matchInfo.missingIngredients.length > 0 && (
                <Pressable
                  onPress={handleAddMissingToShopping}
                  style={styles.addMissingPill}
                >
                  <ShoppingBasket size={13} color={COLORS.accent} />
                  <Text style={styles.addMissingPillText}>
                    Eksikleri Listeye Ekle
                  </Text>
                </Pressable>
              )}
            </View>

            <View style={styles.ingredientList}>
              {recipe.ingredients.map((ing) => {
                const required = scaleIngredientAmount(
                  ing.amount,
                  recipe.baseServings,
                  servings,
                  ing.unit
                );
                const stockItem = findMatchingKitchenItem(
                  kitchenItems,
                  ing.itemId,
                  ing.name
                );
                const available = stockItem?.quantity ?? 0;
                const enough = available >= required;

                return (
                  <View key={ing.itemId} style={styles.ingredientRow}>
                    <View style={styles.ingredientStatusIcon}>
                      {enough ? (
                        <CheckCircle2
                          size={18}
                          color={COLORS.primary}
                          strokeWidth={2.3}
                        />
                      ) : (
                        <AlertTriangle
                          size={18}
                          color={available > 0 ? COLORS.warning : COLORS.danger}
                          strokeWidth={2.2}
                        />
                      )}
                    </View>

                    <View style={styles.ingredientInfo}>
                      <Text style={styles.ingredientName}>
                        {ing.name}
                        {ing.optional ? ' (İsteğe bağlı)' : ''}
                      </Text>
                      <Text
                        style={[
                          styles.ingredientStockText,
                          !enough && {
                            color:
                              available > 0
                                ? COLORS.warningText
                                : COLORS.dangerText,
                          },
                        ]}
                      >
                        {enough
                          ? `Mutfakta: ${formatQuantity(available, ing.unit)}`
                          : `Mutfakta: ${formatQuantity(available, ing.unit)} • Eksik: ${formatQuantity(
                              Math.max(0, required - available),
                              ing.unit
                            )}`}
                      </Text>
                    </View>

                    <Text style={styles.ingredientRequired}>
                      {formatQuantity(required, ing.unit)}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Adım Adım Yapılış Talimatları */}
          <View style={styles.card}>
            <View style={styles.stepsTitleRow}>
              <Sparkles size={18} color={COLORS.primary} />
              <Text style={styles.cardTitle}>Adım Adım Hazırlanışı</Text>
            </View>

            <View style={styles.stepsList}>
              {recipe.instructions.map((stepText, idx) => (
                <View key={`step-${idx}`} style={styles.stepRow}>
                  <View style={styles.stepNumberCircle}>
                    <Text style={styles.stepNumberText}>{idx + 1}</Text>
                  </View>
                  <Text style={styles.stepBodyText}>{stepText}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Öğün Seçimi */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Günlük Beslenme Öğünü</Text>
            <Text style={styles.cardSubtitle}>
              "Bu Yemeği Yaptım" dediğinde 1 porsiyon (
              {recipe.nutritionPerServing.calories} kcal) seçili öğüne işlenir
            </Text>
            <View style={styles.mealChipRow}>
              {MEAL_OPTIONS.map((meal) => {
                const active = selectedMeal === meal;
                return (
                  <Pressable
                    key={meal}
                    onPress={() => setSelectedMeal(meal)}
                    style={[
                      styles.mealChip,
                      active && styles.mealChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.mealChipText,
                        active && styles.mealChipTextActive,
                      ]}
                    >
                      {meal}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Sabit Alt CTA: Her zaman aktif, eksik varsa uyarı rozetli */}
      <View
        style={[
          styles.stickyFooter,
          { paddingBottom: Math.max(insets.bottom, SPACING.md) },
        ]}
      >
        <Pressable
          onPress={handleCookRecipe}
          style={({ pressed }) => [
            styles.cookButton,
            pressed && styles.cookButtonPressed,
          ]}
        >
          <ChefHat size={20} color={COLORS.textOnPrimary} strokeWidth={2.3} />
          <Text style={styles.cookButtonText}>
            Bu Yemeği Yaptım ({servings} Kişilik)
          </Text>
          {hasInsufficientStock && (
            <View style={styles.missingCountPill}>
              <AlertTriangle size={12} color={COLORS.warningText} strokeWidth={2.5} />
              <Text style={styles.missingCountText}>
                {matchInfo.missingIngredients.length} Eksik
              </Text>
            </View>
          )}
        </Pressable>
      </View>

      {/* Eksik Malzeme Onay Penceresi (Soft Warning) */}
      <Modal
        visible={confirmMissingVisible}
        animationType="fade"
        transparent
        onRequestClose={() => setConfirmMissingVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmCard}>
            <View style={styles.confirmIconCircle}>
              <AlertTriangle
                size={26}
                color={COLORS.warningText}
                strokeWidth={2.3}
              />
            </View>

            <Text style={styles.confirmTitle}>Eksik Malzeme Uyarısı</Text>
            <Text style={styles.confirmDesc}>
              Şu malzemeler stoğunda eksik. Yine de yemeği yaptığını onaylıyor
              musun?
            </Text>

            <View style={styles.missingBox}>
              {matchInfo.missingIngredients.map((m) => (
                <View key={m.itemId} style={styles.missingBoxRow}>
                  <Text style={styles.missingBoxName} numberOfLines={1}>
                    • {m.name}
                  </Text>
                  <Text style={styles.missingBoxAmount}>
                    {formatQuantity(m.shortfallAmount, m.unit)} eksik
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.confirmActions}>
              <Pressable
                onPress={handleConfirmCookWithMissing}
                style={({ pressed }) => [
                  styles.confirmPrimaryBtn,
                  pressed && { opacity: 0.9 },
                ]}
              >
                <Text style={styles.confirmPrimaryText}>
                  Evet, Yine De Yaptım
                </Text>
              </Pressable>

              <Pressable
                onPress={handleAddMissingOnly}
                style={({ pressed }) => [
                  styles.confirmSecondaryBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <ShoppingBasket size={16} color={COLORS.accent} />
                <Text style={styles.confirmSecondaryText}>
                  Eksikleri Listeye Ekle (Yapmadım)
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setConfirmMissingVisible(false)}
                style={styles.confirmCancelBtn}
              >
                <Text style={styles.confirmCancelText}>Vazgeç</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  notFoundContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  notFoundTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.accent,
    marginBottom: SPACING.xs,
  },
  notFoundDesc: {
    ...TYPOGRAPHY.body,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  backFallbackBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.full,
  },
  backFallbackText: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.textOnPrimary,
  },
  heroWrap: {
    height: 260,
    width: '100%',
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  backBtn: {
    position: 'absolute',
    left: SPACING.lg,
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  heroMatchPill: {
    position: 'absolute',
    right: SPACING.lg,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    ...SHADOWS.card,
  },
  heroMatchText: {
    ...TYPOGRAPHY.small,
    fontWeight: '700',
  },
  contentBody: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.lg,
    gap: SPACING.md,
  },
  metaChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  catBadge: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  catBadgeText: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryDark,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaChipText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  title: {
    ...TYPOGRAPHY.hero,
    color: COLORS.accent,
  },
  description: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    lineHeight: 22,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.md,
    ...SHADOWS.card,
  },
  cardTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.accent,
  },
  cardSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  portionHeader: {
    gap: SPACING.md,
  },
  stepperGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  stepBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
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
  servingsCounter: {
    ...TYPOGRAPHY.h2,
    color: COLORS.accent,
  },
  presetRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  presetChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
  },
  presetChipActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  presetChipText: {
    ...TYPOGRAPHY.small,
    color: COLORS.textSecondary,
  },
  presetChipTextActive: {
    color: COLORS.accent,
    fontWeight: '700',
  },
  nutritionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.full,
    padding: 3,
  },
  modeBtn: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  modeBtnActive: {
    backgroundColor: COLORS.surface,
    ...SHADOWS.soft,
  },
  modeBtnText: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
  },
  modeBtnTextActive: {
    color: COLORS.accent,
    fontWeight: '700',
  },
  ingredientsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  addMissingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.warningSoft,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  addMissingPillText: {
    ...TYPOGRAPHY.small,
    color: COLORS.accent,
  },
  ingredientList: {
    gap: SPACING.sm,
  },
  ingredientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  ingredientStatusIcon: {
    width: 24,
    alignItems: 'center',
  },
  ingredientInfo: {
    flex: 1,
  },
  ingredientName: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.text,
  },
  ingredientStockText: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryDark,
    fontWeight: '500',
    marginTop: 2,
  },
  ingredientRequired: {
    ...TYPOGRAPHY.h3,
    color: COLORS.accent,
  },
  stepsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  stepsList: {
    gap: SPACING.md,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  stepNumberCircle: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  stepNumberText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '800',
  },
  stepBodyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.text,
    flex: 1,
    lineHeight: 22,
  },
  mealChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  mealChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  mealChipActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  mealChipText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  mealChipTextActive: {
    color: COLORS.accent,
    fontWeight: '700',
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    ...SHADOWS.floating,
  },
  cookButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    ...SHADOWS.card,
  },
  cookButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  cookButtonText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textOnPrimary,
  },
  missingCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.warningSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  missingCountText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.warningText,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
  },
  confirmCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    gap: SPACING.md,
    ...SHADOWS.floating,
  },
  confirmIconCircle: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.warningSoft,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  confirmTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.accent,
    textAlign: 'center',
  },
  confirmDesc: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  missingBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: SPACING.xs + 2,
  },
  missingBoxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  missingBoxName: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text,
    fontWeight: '600',
    flex: 1,
  },
  missingBoxAmount: {
    ...TYPOGRAPHY.caption,
    color: COLORS.dangerText,
    fontWeight: '700',
  },
  confirmActions: {
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  confirmPrimaryBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  confirmPrimaryText: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.textOnPrimary,
  },
  confirmSecondaryBtn: {
    backgroundColor: COLORS.warningSoft,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  confirmSecondaryText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.accent,
    fontWeight: '700',
  },
  confirmCancelBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  confirmCancelText: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.textMuted,
  },
});

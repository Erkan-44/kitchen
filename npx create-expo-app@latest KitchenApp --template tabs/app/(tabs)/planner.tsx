import { useRouter } from 'expo-router';
import {
  CalendarDays,
  ChevronRight,
  Clock,
  Flame,
  Plus,
  RotateCcw,
  ShoppingBasket,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PlannerRecipePickerModal } from '../../src/components/PlannerRecipePickerModal';
import { SafeImage } from '../../src/components/SafeImage';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../src/constants/theme';
import { useKitchenStore } from '../../src/store/useKitchenStore';
import {
  DayOfWeek,
  MealType,
  PlannerSlotMeal,
} from '../../src/types/types';
import {
  getRemainingMacros,
  recommendMeals,
} from '../../src/utils/mealAdvisor';
import { getTodayDateKey } from '../../src/utils/nutrition';

const DAYS: DayOfWeek[] = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const PLANNER_SLOTS: PlannerSlotMeal[] = ['Kahvaltı', 'Öğle', 'Akşam'];
const ADVISOR_MEAL_FILTERS: Array<MealType | 'Tümü'> = [
  'Tümü',
  'Kahvaltı',
  'Öğle',
  'Akşam',
  'Ara Öğün',
];

function formatLogTime(isoDate: string): string {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return '--:--';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function getTodayShortDay(): DayOfWeek {
  const jsDay = new Date().getDay(); // 0 = Sun, 1 = Mon...
  const map: Record<number, DayOfWeek> = {
    0: 'Paz',
    1: 'Pzt',
    2: 'Sal',
    3: 'Çar',
    4: 'Per',
    5: 'Cum',
    6: 'Cmt',
  };
  return map[jsDay] ?? 'Pzt';
}

interface MacroBarProps {
  label: string;
  consumed: number;
  target: number;
  unit: string;
  color: string;
}

function MacroProgressBar({
  label,
  consumed,
  target,
  unit,
  color,
}: MacroBarProps) {
  const safeTarget = Math.max(1, target);
  const ratio = Math.min(1, consumed / safeTarget);
  const overTarget = consumed > target;

  return (
    <View style={styles.macroBarRow}>
      <View style={styles.macroBarLabelRow}>
        <Text style={styles.macroBarLabel}>{label}</Text>
        <Text
          style={[
            styles.macroBarNumbers,
            overTarget && { color: COLORS.warningText },
          ]}
        >
          {Math.round(consumed)} / {Math.round(target)} {unit}
        </Text>
      </View>
      <View style={styles.progressTrack}>
        <View
          style={[
            styles.progressFill,
            {
              width: `${Math.round(ratio * 100)}%`,
              backgroundColor: overTarget ? COLORS.warning : color,
            },
          ]}
        />
      </View>
    </View>
  );
}

export default function PlannerTabScreen() {
  const router = useRouter();
  const userProfile = useKitchenStore((state) => state.userProfile);
  const dailyLogs = useKitchenStore((state) => state.dailyLogs);
  const recipes = useKitchenStore((state) => state.recipes);
  const kitchenItems = useKitchenStore((state) => state.kitchenItems);
  const weeklyPlan = useKitchenStore((state) => state.weeklyPlan);

  const removeDailyLog = useKitchenStore((state) => state.removeDailyLog);
  const addPlannedMeal = useKitchenStore((state) => state.addPlannedMeal);
  const removePlannedMeal = useKitchenStore((state) => state.removePlannedMeal);
  const syncWeeklyPlanMissingToShopping = useKitchenStore(
    (state) => state.syncWeeklyPlanMissingToShopping
  );

  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(getTodayShortDay);
  const [advisorMealFilter, setAdvisorMealFilter] = useState<MealType | 'Tümü'>(
    'Tümü'
  );
  const [advisorExpanded, setAdvisorExpanded] = useState(true);
  const [pickerSlot, setPickerSlot] = useState<PlannerSlotMeal | null>(null);

  const todayKey = getTodayDateKey();

  const todayLogs = useMemo(
    () => dailyLogs.filter((entry) => entry.date === todayKey),
    [dailyLogs, todayKey]
  );

  const todayIntake = useMemo(() => {
    return todayLogs.reduce(
      (acc, entry) => ({
        calories: acc.calories + entry.nutrition.calories,
        protein: acc.protein + entry.nutrition.protein,
        carbs: acc.carbs + entry.nutrition.carbs,
        fat: acc.fat + entry.nutrition.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [todayLogs]);

  const remaining = useMemo(
    () => getRemainingMacros(userProfile.dailyTargets, todayIntake),
    [userProfile.dailyTargets, todayIntake]
  );

  const recommendations = useMemo(
    () =>
      recommendMeals({
        recipes,
        kitchenItems,
        targets: userProfile.dailyTargets,
        consumedToday: todayIntake,
        mealFilter: advisorMealFilter,
        limit: 3,
      }),
    [recipes, kitchenItems, userProfile.dailyTargets, todayIntake, advisorMealFilter]
  );

  const daySlots = useMemo(() => {
    return PLANNER_SLOTS.map((mealType) => {
      const slot = weeklyPlan.find(
        (p) => p.day === selectedDay && p.mealType === mealType
      );
      const recipe = slot
        ? recipes.find((r) => r.id === slot.recipeId)
        : undefined;
      return { mealType, slot, recipe };
    });
  }, [weeklyPlan, selectedDay, recipes]);

  const dayPlannedTotals = useMemo(() => {
    return daySlots.reduce(
      (acc, item) => {
        if (!item.recipe) return acc;
        return {
          calories: acc.calories + item.recipe.nutritionPerServing.calories,
          protein: acc.protein + item.recipe.nutritionPerServing.protein,
          carbs: acc.carbs + item.recipe.nutritionPerServing.carbs,
          fat: acc.fat + item.recipe.nutritionPerServing.fat,
        };
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [daySlots]);

  const handleConfirmUndoMeal = (
    logId: string,
    title: string,
    hasDeductedStock: boolean
  ) => {
    Alert.alert(
      'Öğünü Geri Al',
      hasDeductedStock
        ? `"${title}" günlük beslenme kaydından silinecek ve bu yemek için Mutfağım stoğundan düşülen malzemeler geri eklenecek. Onaylıyor musun?`
        : `"${title}" günlük beslenme kaydından silinecek. Onaylıyor musun?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Geri Al & Sil',
          style: 'destructive',
          onPress: () => removeDailyLog(logId),
        },
      ]
    );
  };

  const handleAssignRecommendationToPlan = (
    recipeId: string,
    mealTypes: MealType[]
  ) => {
    const slotMeal: PlannerSlotMeal =
      mealTypes.includes('Kahvaltı')
        ? 'Kahvaltı'
        : mealTypes.includes('Akşam')
          ? 'Akşam'
          : 'Öğle';
    addPlannedMeal(selectedDay, slotMeal, recipeId, 1);
    Alert.alert(
      'Plana Eklendi',
      `Seçilen tarif ${selectedDay} günü ${slotMeal} öğününe eklendi.`
    );
  };

  const handleSyncDayMissing = () => {
    const added = syncWeeklyPlanMissingToShopping(selectedDay);
    if (added > 0) {
      Alert.alert(
        'Alışveriş Listesi Güncellendi',
        `${selectedDay} planı için eksik ${added} malzeme Alışveriş Listesine eklendi.`
      );
    } else {
      Alert.alert(
        'Eksik Malzeme Yok',
        `${selectedDay} günü planlanan yemekler için mutfak stoğun yeterli veya plan boş.`
      );
    }
  };

  const handleSyncWeekMissing = () => {
    const added = syncWeeklyPlanMissingToShopping();
    if (added > 0) {
      Alert.alert(
        'Haftalık Eksikler Eklendi',
        `Tüm haftalık plan için eksik ${added} malzeme Alışveriş Listesine eklendi.`
      );
    } else {
      Alert.alert(
        'Haftalık Plan Hazır',
        'Planlanan yemekler için eksik malzeme bulunamadı.'
      );
    }
  };

  const calorieDelta = userProfile.dailyTargets.calories - todayIntake.calories;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Başlık */}
        <View style={styles.header}>
          <Text style={styles.brand}>Kitchen</Text>
          <Text style={styles.title}>Planlayıcı & Takip</Text>
        </View>

        {/* 1. Günlük Makro & Kalori İlerleme Paneli */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.titleIconRow}>
              <Flame size={19} color={COLORS.primary} />
              <Text style={styles.cardTitle}>Günlük Beslenme Takibi</Text>
            </View>
            <View
              style={[
                styles.remainingPill,
                calorieDelta < 0 && { backgroundColor: COLORS.warningSoft },
              ]}
            >
              <Text
                style={[
                  styles.remainingPillText,
                  calorieDelta < 0 && { color: COLORS.warningText },
                ]}
              >
                {calorieDelta >= 0
                  ? `Kalan ${Math.round(calorieDelta)} kcal`
                  : `+${Math.abs(Math.round(calorieDelta))} kcal fazla`}
              </Text>
            </View>
          </View>

          <MacroProgressBar
            label="Kalori"
            consumed={todayIntake.calories}
            target={userProfile.dailyTargets.calories}
            unit="kcal"
            color={COLORS.macro.calories}
          />
          <MacroProgressBar
            label="Protein"
            consumed={todayIntake.protein}
            target={userProfile.dailyTargets.protein}
            unit="g"
            color={COLORS.macro.protein}
          />
          <MacroProgressBar
            label="Karbonhidrat"
            consumed={todayIntake.carbs}
            target={userProfile.dailyTargets.carbs}
            unit="g"
            color={COLORS.macro.carbs}
          />
          <MacroProgressBar
            label="Yağ"
            consumed={todayIntake.fat}
            target={userProfile.dailyTargets.fat}
            unit="g"
            color={COLORS.macro.fat}
          />
        </View>

        {/* 2. Bugün Yaptığım Yemekler (Öğün Geçmişi) */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.titleIconRow}>
              <Utensils size={18} color={COLORS.accent} />
              <Text style={styles.cardTitle}>
                Bugün Yaptığım Yemekler ({todayLogs.length})
              </Text>
            </View>
          </View>

          {todayLogs.length === 0 ? (
            <View style={styles.emptyLogBox}>
              <Text style={styles.emptyLogText}>
                Bugün henüz pişirdiğin veya kaydettiğin bir öğün yok. Tariflerden
                bir yemek seçip "Bu Yemeği Yaptım" diyebilirsin.
              </Text>
              <Pressable
                onPress={() => router.push('/(tabs)/recipes')}
                style={styles.browseRecipesBtn}
              >
                <Text style={styles.browseRecipesBtnText}>Tariflere Göz At</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.logList}>
              {todayLogs.map((entry) => {
                const hasStockHistory = Boolean(
                  entry.deductedIngredients && entry.deductedIngredients.length > 0
                );
                return (
                  <View key={entry.id} style={styles.logRow}>
                    <View style={styles.logInfoCol}>
                      <View style={styles.logTopMeta}>
                        <View style={styles.mealTypeBadge}>
                          <Text style={styles.mealTypeText}>
                            {entry.mealType}
                          </Text>
                        </View>
                        <View style={styles.timeRow}>
                          <Clock size={11} color={COLORS.textLight} />
                          <Text style={styles.timeText}>
                            {formatLogTime(entry.loggedAt)}
                          </Text>
                        </View>
                      </View>

                      <Text style={styles.logTitle}>{entry.title}</Text>
                      <Text style={styles.logSub}>
                        {entry.cookedServings && entry.cookedServings > 1
                          ? `${entry.cookedServings} kişilik pişirildi • ${entry.servings} porsiyon işlendi`
                          : `${entry.servings} porsiyon`}
                      </Text>
                      <Text style={styles.logMacros}>
                        {Math.round(entry.nutrition.calories)} kcal • P{' '}
                        {entry.nutrition.protein}g • K {entry.nutrition.carbs}g • Y{' '}
                        {entry.nutrition.fat}g
                      </Text>
                    </View>

                    <Pressable
                      onPress={() =>
                        handleConfirmUndoMeal(
                          entry.id,
                          entry.title,
                          hasStockHistory
                        )
                      }
                      style={styles.undoBtn}
                      hitSlop={8}
                    >
                      <RotateCcw size={16} color={COLORS.danger} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* 3. Akıllı Öğün Tavsiye Motoru ("Bana Öğün Öner") */}
        <View style={styles.advisorCard}>
          <View style={styles.advisorHeader}>
            <View style={styles.advisorTitleWrap}>
              <View style={styles.advisorBadge}>
                <Sparkles size={13} color={COLORS.primaryLight} />
                <Text style={styles.advisorBadgeText}>Akıllı Tavsiye Motoru</Text>
              </View>
              <Text style={styles.advisorTitle}>Sana Özel Öğün Önerileri</Text>
              <Text style={styles.advisorSub}>
                Kalan {remaining.calories} kcal • {remaining.protein}g protein açığına
                ve mutfak stoğuna göre puanlandı
              </Text>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.advisorFilterRow}
          >
            {ADVISOR_MEAL_FILTERS.map((meal) => {
              const active = advisorMealFilter === meal;
              return (
                <Pressable
                  key={meal}
                  onPress={() => {
                    setAdvisorMealFilter(meal);
                    setAdvisorExpanded(true);
                  }}
                  style={[
                    styles.advisorFilterChip,
                    active && styles.advisorFilterChipActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.advisorFilterText,
                      active && styles.advisorFilterTextActive,
                    ]}
                  >
                    {meal}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            onPress={() => setAdvisorExpanded((prev) => !prev)}
            style={styles.recommendBtn}
          >
            <Sparkles size={17} color={COLORS.accent} strokeWidth={2.4} />
            <Text style={styles.recommendBtnText}>
              {advisorExpanded ? 'Önerileri Gizle / Yenile' : 'Bana Öğün Öner'}
            </Text>
          </Pressable>

          {advisorExpanded && (
            <View style={styles.recList}>
              {recommendations.map((rec, idx) => (
                <View key={rec.recipe.id} style={styles.recCard}>
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/recipe/[id]',
                        params: { id: rec.recipe.id },
                      })
                    }
                    style={styles.recTopRow}
                  >
                    <SafeImage
                      uri={rec.recipe.imageUrl}
                      category="Sebze & Meyve"
                      style={styles.recThumb}
                      iconSize={24}
                    />
                    <View style={styles.recInfo}>
                      <View style={styles.recBadgeRow}>
                        <View style={styles.scoreBadge}>
                          <Text style={styles.scoreBadgeText}>
                            #{idx + 1} • %{rec.totalScore} Uyum
                          </Text>
                        </View>
                        <Text style={styles.recCalText}>
                          {rec.recipe.nutritionPerServing.calories} kcal • P{' '}
                          {rec.recipe.nutritionPerServing.protein}g
                        </Text>
                      </View>
                      <Text style={styles.recTitle} numberOfLines={1}>
                        {rec.recipe.title}
                      </Text>
                      <Text style={styles.recReason} numberOfLines={2}>
                        {rec.reasons.join(' • ')}
                      </Text>
                    </View>
                    <ChevronRight size={18} color={COLORS.textLight} />
                  </Pressable>

                  <View style={styles.recActions}>
                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: '/recipe/[id]',
                          params: { id: rec.recipe.id },
                        })
                      }
                      style={styles.recSecondaryBtn}
                    >
                      <Text style={styles.recSecondaryBtnText}>Tarifi Aç</Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        handleAssignRecommendationToPlan(
                          rec.recipe.id,
                          rec.recipe.mealTypes
                        )
                      }
                      style={styles.recPrimaryBtn}
                    >
                      <Plus size={14} color={COLORS.textOnPrimary} strokeWidth={2.5} />
                      <Text style={styles.recPrimaryBtnText}>
                        {selectedDay} Planına Ekle
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* 4. Haftalık Öğün Planlayıcı */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.titleIconRow}>
              <CalendarDays size={19} color={COLORS.primary} />
              <Text style={styles.cardTitle}>Haftalık Öğün Takvimi</Text>
            </View>
            {dayPlannedTotals.calories > 0 && (
              <Text style={styles.dayCalTotal}>
                {dayPlannedTotals.calories} kcal
              </Text>
            )}
          </View>

          {/* Gün Seçici (Pzt - Paz) */}
          <View style={styles.dayStrip}>
            {DAYS.map((day) => {
              const active = selectedDay === day;
              const hasMeals = weeklyPlan.some((p) => p.day === day);
              return (
                <Pressable
                  key={day}
                  onPress={() => setSelectedDay(day)}
                  style={[styles.dayPill, active && styles.dayPillActive]}
                >
                  <Text
                    style={[
                      styles.dayPillText,
                      active && styles.dayPillTextActive,
                    ]}
                  >
                    {day}
                  </Text>
                  <View
                    style={[
                      styles.dayDot,
                      hasMeals
                        ? active
                          ? styles.dayDotActive
                          : styles.dayDotFilled
                        : styles.dayDotHidden,
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>

          {/* Öğün Slotları (Kahvaltı / Öğle / Akşam) */}
          <View style={styles.slotList}>
            {daySlots.map(({ mealType, slot, recipe }) => (
              <View key={mealType} style={styles.slotCard}>
                <View style={styles.slotHeader}>
                  <Text style={styles.slotMealLabel}>{mealType}</Text>
                  {slot && (
                    <Pressable
                      onPress={() => removePlannedMeal(slot.id)}
                      hitSlop={8}
                    >
                      <X size={16} color={COLORS.textMuted} />
                    </Pressable>
                  )}
                </View>

                {slot && recipe ? (
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/recipe/[id]',
                        params: { id: recipe.id },
                      })
                    }
                    style={styles.slotAssignedRow}
                  >
                    <SafeImage
                      uri={recipe.imageUrl}
                      category="Sebze & Meyve"
                      style={styles.slotThumb}
                      iconSize={20}
                    />
                    <View style={styles.slotInfo}>
                      <Text style={styles.slotRecipeTitle} numberOfLines={1}>
                        {recipe.title}
                      </Text>
                      <Text style={styles.slotRecipeMeta}>
                        {slot.servings} Kişilik •{' '}
                        {recipe.nutritionPerServing.calories} kcal/porsiyon
                      </Text>
                    </View>
                    <ChevronRight size={18} color={COLORS.textLight} />
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => setPickerSlot(mealType)}
                    style={styles.assignSlotBtn}
                  >
                    <Plus size={16} color={COLORS.primary} strokeWidth={2.5} />
                    <Text style={styles.assignSlotText}>
                      {mealType} için Tarif Ata
                    </Text>
                  </Pressable>
                )}
              </View>
            ))}
          </View>

          {/* Plan Eksiklerini Alışveriş Listesine Aktar */}
          <View style={styles.planSyncRow}>
            <Pressable
              onPress={handleSyncDayMissing}
              style={styles.planSyncBtn}
            >
              <ShoppingBasket size={15} color={COLORS.accent} />
              <Text style={styles.planSyncText}>
                {selectedDay} Eksiklerini Listeye Ekle
              </Text>
            </Pressable>

            <Pressable
              onPress={handleSyncWeekMissing}
              style={[styles.planSyncBtn, styles.planSyncBtnPrimary]}
            >
              <ShoppingBasket size={15} color={COLORS.textOnPrimary} />
              <Text style={styles.planSyncTextPrimary}>Tüm Hafta</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {pickerSlot && (
        <PlannerRecipePickerModal
          visible={pickerSlot !== null}
          day={selectedDay}
          mealType={pickerSlot}
          recipes={recipes}
          kitchenItems={kitchenItems}
          onClose={() => setPickerSlot(null)}
          onSelect={(recipeId, servings) =>
            addPlannedMeal(selectedDay, pickerSlot, recipeId, servings)
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxxl,
    gap: SPACING.lg,
  },
  header: {
    paddingTop: SPACING.md,
  },
  brand: {
    ...TYPOGRAPHY.small,
    color: COLORS.primary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  title: {
    ...TYPOGRAPHY.hero,
    color: COLORS.accent,
    marginTop: 1,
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
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  titleIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flex: 1,
  },
  cardTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.accent,
  },
  remainingPill: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  remainingPillText: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryDark,
  },
  macroBarRow: {
    gap: 5,
  },
  macroBarLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  macroBarLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  macroBarNumbers: {
    ...TYPOGRAPHY.caption,
    color: COLORS.accent,
    fontWeight: '700',
  },
  progressTrack: {
    height: 9,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceAlt,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  emptyLogBox: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    gap: SPACING.sm,
  },
  emptyLogText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 19,
  },
  browseRecipesBtn: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.lg,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  browseRecipesBtnText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  logList: {
    gap: SPACING.sm,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: SPACING.md,
  },
  logInfoCol: {
    flex: 1,
    gap: 3,
  },
  logTopMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  mealTypeBadge: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  mealTypeText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  timeText: {
    ...TYPOGRAPHY.small,
    color: COLORS.textLight,
    fontWeight: '500',
  },
  logTitle: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.accent,
  },
  logSub: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  logMacros: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryDark,
  },
  undoBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  advisorCard: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.md,
    ...SHADOWS.floating,
  },
  advisorHeader: {
    gap: 4,
  },
  advisorTitleWrap: {
    gap: 4,
  },
  advisorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.24)',
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    marginBottom: 2,
  },
  advisorBadgeText: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryLight,
  },
  advisorTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.textOnPrimary,
  },
  advisorSub: {
    ...TYPOGRAPHY.caption,
    color: 'rgba(255,255,255,0.82)',
  },
  advisorFilterRow: {
    gap: SPACING.xs + 2,
  },
  advisorFilterChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  advisorFilterChipActive: {
    backgroundColor: COLORS.primary,
  },
  advisorFilterText: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryLight,
  },
  advisorFilterTextActive: {
    color: COLORS.textOnPrimary,
  },
  recommendBtn: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.lg,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  recommendBtnText: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.accent,
  },
  recList: {
    gap: SPACING.sm + 2,
  },
  recCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  recTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  recThumb: {
    width: 60,
    height: 60,
    borderRadius: RADIUS.md,
  },
  recInfo: {
    flex: 1,
    gap: 3,
  },
  recBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    flexWrap: 'wrap',
  },
  scoreBadge: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  scoreBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  recCalText: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  recTitle: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.accent,
  },
  recReason: {
    ...TYPOGRAPHY.small,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  recActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    paddingTop: SPACING.xs,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  recSecondaryBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  recSecondaryBtnText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.accent,
    fontWeight: '600',
  },
  recPrimaryBtn: {
    flex: 1.4,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  recPrimaryBtnText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnPrimary,
    fontWeight: '700',
  },
  dayCalTotal: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  dayStrip: {
    flexDirection: 'row',
    gap: 6,
  },
  dayPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    gap: 4,
  },
  dayPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  dayPillText: {
    ...TYPOGRAPHY.small,
    color: COLORS.textSecondary,
  },
  dayPillTextActive: {
    color: COLORS.textOnPrimary,
    fontWeight: '800',
  },
  dayDot: {
    width: 5,
    height: 5,
    borderRadius: RADIUS.full,
  },
  dayDotFilled: {
    backgroundColor: COLORS.primary,
  },
  dayDotActive: {
    backgroundColor: COLORS.textOnPrimary,
  },
  dayDotHidden: {
    backgroundColor: 'transparent',
  },
  slotList: {
    gap: SPACING.sm,
  },
  slotCard: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  slotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  slotMealLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.accent,
    fontWeight: '700',
  },
  slotAssignedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  slotThumb: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.sm,
  },
  slotInfo: {
    flex: 1,
  },
  slotRecipeTitle: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.text,
  },
  slotRecipeMeta: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
    fontWeight: '500',
    marginTop: 2,
  },
  assignSlotBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primarySoft,
  },
  assignSlotText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  planSyncRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  planSyncBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.warningSoft,
    borderRadius: RADIUS.md,
    paddingVertical: 11,
    paddingHorizontal: SPACING.sm,
  },
  planSyncBtnPrimary: {
    flex: 1,
    backgroundColor: COLORS.accent,
  },
  planSyncText: {
    ...TYPOGRAPHY.small,
    color: COLORS.accent,
  },
  planSyncTextPrimary: {
    ...TYPOGRAPHY.small,
    color: COLORS.textOnPrimary,
  },
});

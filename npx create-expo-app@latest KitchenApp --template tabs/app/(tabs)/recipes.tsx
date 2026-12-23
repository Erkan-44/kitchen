import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  Clock,
  Flame,
  Search,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SafeImage } from '../../src/components/SafeImage';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../src/constants/theme';
import { useKitchenStore } from '../../src/store/useKitchenStore';
import { MealType, RecipeCategory, RecipeMatchInfo } from '../../src/types/types';
import { evaluateRecipeMatch, getMatchBadgeInfo } from '../../src/utils/recipeMatch';

type StockFilterMode = 'all' | 'ready' | 'almost';
type MealOrCatFilter = 'Tümü' | MealType | RecipeCategory;

const FILTER_CHIPS: MealOrCatFilter[] = [
  'Tümü',
  'Kahvaltı',
  'Öğle',
  'Akşam',
  'Ara Öğün',
  'Türk Mutfağı',
  'Fit & Sağlıklı',
  'Dünya Mutfağı',
];

export default function RecipesTabScreen() {
  const router = useRouter();
  const recipes = useKitchenStore((state) => state.recipes);
  const kitchenItems = useKitchenStore((state) => state.kitchenItems);

  const [stockFilter, setStockFilter] = useState<StockFilterMode>('all');
  const [selectedTag, setSelectedTag] = useState<MealOrCatFilter>('Tümü');
  const [searchQuery, setSearchQuery] = useState('');

  const evaluatedRecipes = useMemo(() => {
    return recipes
      .map((recipe) => evaluateRecipeMatch(recipe, kitchenItems, recipe.baseServings))
      .sort((a, b) => b.matchPercentage - a.matchPercentage);
  }, [recipes, kitchenItems]);

  const readyCount = useMemo(
    () =>
      evaluatedRecipes.filter((item) => item.missingIngredients.length === 0)
        .length,
    [evaluatedRecipes]
  );

  const almostCount = useMemo(
    () =>
      evaluatedRecipes.filter(
        (item) =>
          item.missingIngredients.length > 0 &&
          item.missingIngredients.length <= 2
      ).length,
    [evaluatedRecipes]
  );

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return evaluatedRecipes.filter((match) => {
      const { recipe, missingIngredients } = match;

      if (stockFilter === 'ready' && missingIngredients.length > 0) {
        return false;
      }
      if (
        stockFilter === 'almost' &&
        (missingIngredients.length === 0 || missingIngredients.length > 2)
      ) {
        return false;
      }

      if (selectedTag !== 'Tümü') {
        const matchesMeal = recipe.mealTypes.includes(selectedTag as MealType);
        const matchesCategory = recipe.category === selectedTag;
        if (!matchesMeal && !matchesCategory) {
          return false;
        }
      }

      if (q.length > 0) {
        const titleHit = recipe.title.toLowerCase().includes(q);
        const ingHit = recipe.ingredients.some((i) =>
          i.name.toLowerCase().includes(q)
        );
        if (!titleHit && !ingHit) {
          return false;
        }
      }

      return true;
    });
  }, [evaluatedRecipes, stockFilter, selectedTag, searchQuery]);

  const renderRecipeCard = ({ item }: { item: RecipeMatchInfo }) => {
    const { recipe } = item;
    const badge = getMatchBadgeInfo(item);
    const totalTime = recipe.prepTimeMinutes + recipe.cookTimeMinutes;

    const badgeStyle =
      badge.tone === 'perfect'
        ? { bg: COLORS.primary, text: COLORS.textOnPrimary }
        : badge.tone === 'partial'
          ? { bg: COLORS.warningSoft, text: COLORS.warningText }
          : { bg: COLORS.dangerSoft, text: COLORS.dangerText };

    return (
      <Pressable
        onPress={() =>
          router.push({
            pathname: '/recipe/[id]',
            params: { id: recipe.id },
          })
        }
        style={({ pressed }) => [
          styles.recipeCard,
          pressed && styles.recipeCardPressed,
        ]}
      >
        <View style={styles.imageContainer}>
          <SafeImage
            uri={recipe.imageUrl}
            category="Sebze & Meyve"
            style={styles.heroImage}
            iconSize={42}
          />
          <View style={styles.imageOverlayTop}>
            <View
              style={[styles.matchBadge, { backgroundColor: badgeStyle.bg }]}
            >
              {badge.tone === 'perfect' && (
                <CheckCircle2
                  size={13}
                  color={COLORS.textOnPrimary}
                  strokeWidth={2.5}
                />
              )}
              <Text
                style={[styles.matchBadgeText, { color: badgeStyle.text }]}
              >
                {badge.label}
              </Text>
            </View>

            <View style={styles.timeBadge}>
              <Clock size={12} color={COLORS.accent} strokeWidth={2.3} />
              <Text style={styles.timeBadgeText}>{totalTime} dk</Text>
            </View>
          </View>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.metaRow}>
            <Text style={styles.categoryTag}>{recipe.category}</Text>
            <Text style={styles.difficultyDot}>•</Text>
            <Text style={styles.difficultyText}>{recipe.difficulty}</Text>
            <Text style={styles.difficultyDot}>•</Text>
            <Text style={styles.difficultyText}>
              {recipe.mealTypes.join(', ')}
            </Text>
          </View>

          <Text style={styles.recipeTitle} numberOfLines={1}>
            {recipe.title}
          </Text>
          <Text style={styles.recipeDesc} numberOfLines={2}>
            {recipe.description}
          </Text>

          <View style={styles.macroStrip}>
            <View style={styles.kcalBadge}>
              <Flame size={13} color={COLORS.primaryDark} />
              <Text style={styles.kcalText}>
                {recipe.nutritionPerServing.calories} kcal
              </Text>
            </View>

            <Text style={styles.macroSummary}>
              P {recipe.nutritionPerServing.protein}g • K{' '}
              {recipe.nutritionPerServing.carbs}g • Y{' '}
              {recipe.nutritionPerServing.fat}g
            </Text>

            <View style={styles.servingsChip}>
              <Utensils size={11} color={COLORS.textMuted} />
              <Text style={styles.servingsText}>1 Porsiyon</Text>
            </View>
          </View>
        </View>
      </Pressable>
    );
  };

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      {/* Stok Uyum Özeti */}
      <View style={styles.pantryReadyBanner}>
        <View style={styles.bannerIcon}>
          <Sparkles size={20} color={COLORS.primary} />
        </View>
        <View style={styles.bannerTextWrap}>
          <Text style={styles.bannerTitle}>
            Mutfaktakilerle {readyCount} Tarif Hazır
          </Text>
          <Text style={styles.bannerSub}>
            Tarifler mutfak stoğuna göre otomatik eşleştirildi
          </Text>
        </View>
      </View>

      {/* Arama Çubuğu */}
      <View style={styles.searchBar}>
        <Search size={18} color={COLORS.textLight} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Tarif veya malzeme ara (örn: Tavuk, Menemen)..."
          placeholderTextColor={COLORS.textLight}
          style={styles.searchInput}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
            <X size={16} color={COLORS.textMuted} />
          </Pressable>
        )}
      </View>

      {/* Akıllı Stok Filtresi */}
      <View style={styles.stockFilterRow}>
        <Pressable
          onPress={() => setStockFilter('all')}
          style={[
            styles.stockTab,
            stockFilter === 'all' && styles.stockTabActive,
          ]}
        >
          <Text
            style={[
              styles.stockTabText,
              stockFilter === 'all' && styles.stockTabTextActive,
            ]}
          >
            Tümü ({evaluatedRecipes.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setStockFilter('ready')}
          style={[
            styles.stockTab,
            stockFilter === 'ready' && styles.stockTabActive,
          ]}
        >
          <Text
            style={[
              styles.stockTabText,
              stockFilter === 'ready' && styles.stockTabTextActive,
            ]}
          >
            Yapabileceklerim ({readyCount})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setStockFilter('almost')}
          style={[
            styles.stockTab,
            stockFilter === 'almost' && styles.stockTabActive,
          ]}
        >
          <Text
            style={[
              styles.stockTabText,
              stockFilter === 'almost' && styles.stockTabTextActive,
            ]}
          >
            Az Eksikli ({almostCount})
          </Text>
        </Pressable>
      </View>

      {/* Öğün & Kategori Çipleri */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {FILTER_CHIPS.map((chip) => {
          const active = selectedTag === chip;
          return (
            <Pressable
              key={chip}
              onPress={() => setSelectedTag(chip)}
              style={[styles.filterChip, active && styles.filterChipActive]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  active && styles.filterChipTextActive,
                ]}
              >
                {chip}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topHeader}>
        <Text style={styles.brand}>Kitchen</Text>
        <Text style={styles.title}>Yemek Tarifleri</Text>
      </View>

      <FlatList
        data={filteredRecipes}
        keyExtractor={(item) => item.recipe.id}
        ListHeaderComponent={renderHeader}
        renderItem={renderRecipeCard}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>Uygun Tarif Bulunamadı</Text>
            <Text style={styles.emptyDesc}>
              Filtreyi "Tümü" olarak değiştirerek tüm Türk ve dünya mutfağı
              tariflerini görebilirsin.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topHeader: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xs,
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
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  headerBlock: {
    gap: SPACING.md,
    marginTop: SPACING.sm,
    marginBottom: SPACING.md,
  },
  pantryReadyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    ...SHADOWS.soft,
  },
  bannerIcon: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTextWrap: {
    flex: 1,
  },
  bannerTitle: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.accent,
  },
  bannerSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    ...TYPOGRAPHY.body,
    color: COLORS.text,
    paddingVertical: 0,
  },
  stockFilterRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    padding: 4,
    gap: 4,
  },
  stockTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  stockTabActive: {
    backgroundColor: COLORS.surface,
    ...SHADOWS.soft,
  },
  stockTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  stockTabTextActive: {
    color: COLORS.accent,
    fontWeight: '700',
  },
  chipRow: {
    gap: SPACING.sm,
    paddingVertical: 2,
  },
  filterChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
  },
  filterChipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  filterChipText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: COLORS.textOnPrimary,
    fontWeight: '700',
  },
  separator: {
    height: SPACING.md,
  },
  recipeCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
    ...SHADOWS.card,
  },
  recipeCardPressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
  imageContainer: {
    height: 176,
    width: '100%',
    position: 'relative',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlayTop: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
    right: SPACING.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    ...SHADOWS.soft,
  },
  matchBadgeText: {
    ...TYPOGRAPHY.small,
    fontWeight: '700',
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  timeBadgeText: {
    ...TYPOGRAPHY.small,
    color: COLORS.accent,
  },
  cardBody: {
    padding: SPACING.md + 2,
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  categoryTag: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryDark,
  },
  difficultyDot: {
    color: COLORS.textLight,
    fontSize: 11,
  },
  difficultyText: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  recipeTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.accent,
  },
  recipeDesc: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  macroStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.xs + 2,
    paddingTop: SPACING.sm + 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    gap: SPACING.sm,
  },
  kcalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.xs + 2,
  },
  kcalText: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryDark,
  },
  macroSummary: {
    ...TYPOGRAPHY.small,
    color: COLORS.textSecondary,
    fontWeight: '500',
    flex: 1,
  },
  servingsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  servingsText: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  emptyTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.accent,
    marginBottom: SPACING.xs,
  },
  emptyDesc: {
    ...TYPOGRAPHY.body,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
});

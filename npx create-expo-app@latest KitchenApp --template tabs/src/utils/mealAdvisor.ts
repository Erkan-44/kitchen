import {
  KitchenItem,
  MacroNutrition,
  MealType,
  Recipe,
  RecipeMatchInfo,
} from '../types/types';
import { evaluateRecipeMatch } from './recipeMatch';

export interface MealRecommendation {
  recipe: Recipe;
  matchInfo: RecipeMatchInfo;
  totalScore: number;
  stockScore: number;
  macroScore: number;
  reasons: string[];
}

export function getRemainingMacros(
  targets: MacroNutrition,
  consumed: MacroNutrition
): MacroNutrition {
  return {
    calories: Math.max(0, Math.round(targets.calories - consumed.calories)),
    protein: Math.max(0, Math.round(targets.protein - consumed.protein)),
    carbs: Math.max(0, Math.round(targets.carbs - consumed.carbs)),
    fat: Math.max(0, Math.round(targets.fat - consumed.fat)),
  };
}

/**
 * Kullanıcının kalan kalori/makro açığını ve mutfaktaki mevcut stokları birlikte analiz ederek
 * en uygun tarifleri 100 üzerinden puanlar.
 */
export function recommendMeals(params: {
  recipes: Recipe[];
  kitchenItems: KitchenItem[];
  targets: MacroNutrition;
  consumedToday: MacroNutrition;
  mealFilter?: MealType | 'Tümü';
  limit?: number;
}): MealRecommendation[] {
  const {
    recipes,
    kitchenItems,
    targets,
    consumedToday,
    mealFilter = 'Tümü',
    limit = 3,
  } = params;

  const remaining = getRemainingMacros(targets, consumedToday);

  const candidateRecipes =
    mealFilter === 'Tümü'
      ? recipes
      : recipes.filter((r) => r.mealTypes.includes(mealFilter));

  const pool = candidateRecipes.length > 0 ? candidateRecipes : recipes;

  const scored: MealRecommendation[] = pool.map((recipe) => {
    const matchInfo = evaluateRecipeMatch(recipe, kitchenItems, 1);
    // 1. Stok Uyumu (0 - 50 puan)
    const stockScore = Math.round((matchInfo.matchPercentage / 100) * 50);

    // 2. Kalori ve Makro Açığı Uyumu (0 - 50 puan)
    const nut = recipe.nutritionPerServing;

    let calFit = 0;
    if (remaining.calories <= 100) {
      // Günlük hedef neredeyse dolmuşsa hafif tarifleri öne çıkar
      calFit = Math.max(0, 22 - Math.max(0, nut.calories - 380) / 25);
    } else if (nut.calories <= remaining.calories * 1.08) {
      // Kalan bütçeye sığan doyurucu öğün
      const idealRatio = Math.min(1, nut.calories / Math.max(250, remaining.calories));
      calFit = 14 + idealRatio * 8;
    } else {
      // Bütçeyi aşan öğüne kademeli ceza
      const overflow = nut.calories - remaining.calories;
      calFit = Math.max(0, 18 - overflow / 30);
    }

    // Protein açığı uyumu (0 - 16 puan)
    let proteinFit = 0;
    if (remaining.protein > 10) {
      const proteinRatio = Math.min(1, nut.protein / Math.min(45, remaining.protein));
      proteinFit = proteinRatio * 16;
    } else {
      proteinFit = nut.protein >= 20 ? 12 : 8;
    }

    // Karbonhidrat & Yağ dengesi (0 - 12 puan)
    const carbPenalty =
      remaining.carbs > 0 && nut.carbs > remaining.carbs * 1.2 ? 4 : 0;
    const fatPenalty =
      remaining.fat > 0 && nut.fat > remaining.fat * 1.25 ? 4 : 0;
    const balanceFit = Math.max(0, 12 - carbPenalty - fatPenalty);

    const macroScore = Math.min(50, Math.round(calFit + proteinFit + balanceFit));
    const totalScore = Math.min(100, stockScore + macroScore);

    const reasons: string[] = [];
    if (matchInfo.missingIngredients.length === 0) {
      reasons.push('Stoktaki malzemelerle %100 hazır');
    } else {
      reasons.push(
        `Stoğun %${matchInfo.matchPercentage} uyumlu (${matchInfo.missingIngredients.length} eksik)`
      );
    }

    if (remaining.protein >= 20 && nut.protein >= 25) {
      reasons.push(`Yüksek protein (${nut.protein}g) ile açığını destekler`);
    } else if (remaining.calories > 0 && nut.calories <= remaining.calories) {
      reasons.push(`Kalan ${remaining.calories} kcal bütçene tam uyuyor`);
    } else {
      reasons.push(`${nut.calories} kcal dengeli öğün`);
    }

    return {
      recipe,
      matchInfo,
      totalScore,
      stockScore,
      macroScore,
      reasons,
    };
  });

  return scored
    .sort((a, b) => b.totalScore - a.totalScore)
    .slice(0, limit);
}

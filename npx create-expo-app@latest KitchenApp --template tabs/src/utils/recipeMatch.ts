import {
  KitchenItem,
  MacroNutrition,
  Recipe,
  RecipeMatchInfo,
  UnitType,
} from '../types/types';
import { roundAmount } from './nutrition';

export function findMatchingKitchenItem(
  kitchenItems: KitchenItem[],
  itemId: string,
  name: string
): KitchenItem | undefined {
  const normalizedName = name.trim().toLowerCase();
  return kitchenItems.find(
    (k) =>
      k.id === itemId || k.name.trim().toLowerCase() === normalizedName
  );
}

export function scaleIngredientAmount(
  amount: number,
  baseServings: number,
  targetServings: number,
  unit: UnitType
): number {
  const ratio = Math.max(0.5, targetServings) / Math.max(1, baseServings);
  return roundAmount(amount * ratio, unit);
}

export function scaleRecipeNutrition(
  nutritionPerServing: MacroNutrition,
  servings: number
): MacroNutrition {
  const factor = Math.max(0.5, servings);
  return {
    calories: Math.round(nutritionPerServing.calories * factor),
    protein: Math.round(nutritionPerServing.protein * factor * 10) / 10,
    carbs: Math.round(nutritionPerServing.carbs * factor * 10) / 10,
    fat: Math.round(nutritionPerServing.fat * factor * 10) / 10,
  };
}

export function evaluateRecipeMatch(
  recipe: Recipe,
  kitchenItems: KitchenItem[],
  targetServings: number = recipe.baseServings
): RecipeMatchInfo {
  const requiredIngredients = recipe.ingredients.filter((ing) => !ing.optional);
  const checkList =
    requiredIngredients.length > 0 ? requiredIngredients : recipe.ingredients;

  let availableCount = 0;
  const missingIngredients: RecipeMatchInfo['missingIngredients'] = [];

  for (const ing of checkList) {
    const requiredAmount = scaleIngredientAmount(
      ing.amount,
      recipe.baseServings,
      targetServings,
      ing.unit
    );
    const stockItem = findMatchingKitchenItem(
      kitchenItems,
      ing.itemId,
      ing.name
    );
    const availableAmount = stockItem?.quantity ?? 0;

    if (availableAmount >= requiredAmount) {
      availableCount += 1;
    } else {
      const shortfallAmount = roundAmount(
        Math.max(0, requiredAmount - availableAmount),
        ing.unit
      );
      missingIngredients.push({
        itemId: ing.itemId,
        name: ing.name,
        requiredAmount,
        availableAmount,
        shortfallAmount,
        unit: ing.unit,
      });
    }
  }

  const totalRequiredCount = checkList.length;
  const matchPercentage =
    totalRequiredCount > 0
      ? Math.round((availableCount / totalRequiredCount) * 100)
      : 100;

  return {
    recipe,
    matchPercentage,
    availableCount,
    totalRequiredCount,
    missingIngredients,
  };
}

export function getMatchBadgeInfo(match: RecipeMatchInfo): {
  label: string;
  tone: 'perfect' | 'partial' | 'missing';
} {
  if (match.missingIngredients.length === 0) {
    return { label: '%100 Uyumlu', tone: 'perfect' };
  }
  const missingCount = match.missingIngredients.length;
  return {
    label: `${missingCount} Eksik • %${match.matchPercentage}`,
    tone: match.matchPercentage >= 65 ? 'partial' : 'missing',
  };
}

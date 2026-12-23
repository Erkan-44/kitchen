export type ProductCategory =
  | 'Sebze & Meyve'
  | 'Et & Tavuk & Balık'
  | 'Süt & Kahvaltılık'
  | 'Bakliyat & Tahıl'
  | 'Baharat & Soslar'
  | 'İçecekler'
  | 'Atıştırmalıklar';

export type UnitType = 'g' | 'ml' | 'adet';

export type CategoryIconKey =
  | 'carrot'
  | 'beef'
  | 'milk'
  | 'wheat'
  | 'flame'
  | 'cup-soda'
  | 'nut';

export interface CategoryMeta {
  id: ProductCategory;
  label: string;
  shortLabel: string;
  imageUrl: string;
  iconName: CategoryIconKey;
  accentColor: string;
  softColor: string;
}

export interface MacroNutrition {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface KitchenItem {
  id: string;
  name: string;
  category: ProductCategory;
  quantity: number;
  unit: UnitType;
  minThreshold: number;
  stepAmount: number;
  imageUrl?: string;
  /** 'g' ve 'ml' için 100g/100ml başına; 'adet' için 1 adet başına besin değeri */
  nutrition: MacroNutrition;
  updatedAt: string;
  isCustom?: boolean;
}

export type MealType = 'Kahvaltı' | 'Öğle' | 'Akşam' | 'Ara Öğün';

export type RecipeCategory =
  | 'Türk Mutfağı'
  | 'Kahvaltı'
  | 'Ana Yemek'
  | 'Çorba & Salata'
  | 'Fit & Sağlıklı'
  | 'Dünya Mutfağı';

export type RecipeDifficulty = 'Kolay' | 'Orta' | 'Şef';

export interface RecipeIngredient {
  itemId: string;
  name: string;
  /** baseServings porsiyonu için gerekli miktar */
  amount: number;
  unit: UnitType;
  optional?: boolean;
}

export interface Recipe {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  category: RecipeCategory;
  mealTypes: MealType[];
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  difficulty: RecipeDifficulty;
  baseServings: number;
  ingredients: RecipeIngredient[];
  instructions: string[];
  /** 1 porsiyon için besin değerleri */
  nutritionPerServing: MacroNutrition;
  tags: string[];
}

export type Gender = 'male' | 'female';

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active';

export type FitnessGoal = 'lose_weight' | 'maintain' | 'gain_muscle';

export interface UserProfile {
  name: string;
  age: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: FitnessGoal;
  dailyTargets: MacroNutrition;
  hasCompletedOnboarding: boolean;
  updatedAt: string;
}

export interface DeductedIngredientRecord {
  itemId: string;
  name: string;
  amount: number;
  unit: UnitType;
}

export interface DailyIntakeEntry {
  id: string;
  /** YYYY-MM-DD biçiminde yerel tarih */
  date: string;
  mealType: MealType;
  recipeId?: string;
  title: string;
  servings: number;
  cookedServings?: number;
  deductedIngredients?: DeductedIngredientRecord[];
  nutrition: MacroNutrition;
  loggedAt: string;
}

export type DayOfWeek = 'Pzt' | 'Sal' | 'Çar' | 'Per' | 'Cum' | 'Cmt' | 'Paz';

export type PlannerSlotMeal = 'Kahvaltı' | 'Öğle' | 'Akşam';

export interface PlannedMeal {
  id: string;
  day: DayOfWeek;
  mealType: PlannerSlotMeal;
  recipeId: string;
  servings: number;
}

export type ShoppingSource = 'low_stock' | 'recipe' | 'planned_meal' | 'manual';

export interface ShoppingListItem {
  id: string;
  itemId?: string;
  name: string;
  category: ProductCategory;
  quantity: number;
  unit: UnitType;
  checked: boolean;
  source: ShoppingSource;
  sourceLabel?: string;
  nutrition?: MacroNutrition;
  addedAt: string;
}

export interface RecipeMatchInfo {
  recipe: Recipe;
  matchPercentage: number;
  availableCount: number;
  totalRequiredCount: number;
  missingIngredients: Array<{
    itemId: string;
    name: string;
    requiredAmount: number;
    availableAmount: number;
    shortfallAmount: number;
    unit: UnitType;
  }>;
}

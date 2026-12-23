import {
  ActivityLevel,
  FitnessGoal,
  Gender,
  MacroNutrition,
  UnitType,
} from '../types/types';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const GOAL_CALORIE_OFFSET: Record<FitnessGoal, number> = {
  lose_weight: -450,
  maintain: 0,
  gain_muscle: 350,
};

/**
 * Mifflin-St Jeor formülü ile günlük hedef kalori ve makro (g) değerlerini hesaplar.
 */
export function calculateDailyTargets(params: {
  age: number;
  gender: Gender;
  heightCm: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  goal: FitnessGoal;
}): MacroNutrition {
  const { age, gender, heightCm, weightKg, activityLevel, goal } = params;

  const baseBmr = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const bmr = gender === 'male' ? baseBmr + 5 : baseBmr - 161;
  const tdee = bmr * ACTIVITY_MULTIPLIERS[activityLevel];

  const targetCalories = Math.max(
    1200,
    Math.round(tdee + GOAL_CALORIE_OFFSET[goal])
  );

  // Hedefe göre protein (g/kg) ve yağ oranı belirleme
  const proteinPerKg =
    goal === 'gain_muscle' ? 2.0 : goal === 'lose_weight' ? 1.8 : 1.6;
  const proteinGrams = Math.round(weightKg * proteinPerKg);
  const fatCaloriesRatio = goal === 'lose_weight' ? 0.27 : 0.25;
  const fatGrams = Math.round((targetCalories * fatCaloriesRatio) / 9);

  const remainingCalories = Math.max(
    200,
    targetCalories - proteinGrams * 4 - fatGrams * 9
  );
  const carbsGrams = Math.round(remainingCalories / 4);

  return {
    calories: targetCalories,
    protein: proteinGrams,
    carbs: carbsGrams,
    fat: fatGrams,
  };
}

export function getTodayDateKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatQuantity(quantity: number, unit: UnitType): string {
  const clean =
    unit === 'adet'
      ? Math.round(quantity * 10) / 10
      : Math.round(quantity);
  return `${clean} ${unit}`;
}

export function roundAmount(value: number, unit: UnitType): number {
  if (unit === 'adet') {
    return Math.max(0, Math.round(value * 10) / 10);
  }
  return Math.max(0, Math.round(value));
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { SEED_KITCHEN_ITEMS, SEED_RECIPES } from '../data/seedData';
import {
  DailyIntakeEntry,
  DayOfWeek,
  DeductedIngredientRecord,
  KitchenItem,
  MealType,
  PlannedMeal,
  PlannerSlotMeal,
  ProductCategory,
  Recipe,
  ShoppingListItem,
  UnitType,
  UserProfile,
} from '../types/types';
import {
  calculateDailyTargets,
  getTodayDateKey,
  roundAmount,
} from '../utils/nutrition';

const createId = (prefix: string): string =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

const DEFAULT_PROFILE: UserProfile = {
  name: 'Mutfak Şefi',
  age: 28,
  gender: 'female',
  heightCm: 168,
  weightKg: 64,
  activityLevel: 'moderate',
  goal: 'maintain',
  dailyTargets: calculateDailyTargets({
    age: 28,
    gender: 'female',
    heightCm: 168,
    weightKg: 64,
    activityLevel: 'moderate',
    goal: 'maintain',
  }),
  hasCompletedOnboarding: false,
  updatedAt: new Date().toISOString(),
};

const INITIAL_SHOPPING_LIST: ShoppingListItem[] = SEED_KITCHEN_ITEMS.filter(
  (item) => item.quantity <= item.minThreshold
).map((item) => ({
  id: createId('shop'),
  itemId: item.id,
  name: item.name,
  category: item.category,
  quantity: Math.max(item.minThreshold * 2 - item.quantity, item.stepAmount),
  unit: item.unit,
  checked: false,
  source: 'low_stock',
  sourceLabel: 'Kritik Stok',
  nutrition: item.nutrition,
  addedAt: new Date().toISOString(),
}));

export interface KitchenState {
  hasHydrated: boolean;
  kitchenItems: KitchenItem[];
  recipes: Recipe[];
  userProfile: UserProfile;
  dailyLogs: DailyIntakeEntry[];
  weeklyPlan: PlannedMeal[];
  shoppingList: ShoppingListItem[];

  // Hydration
  setHasHydrated: (value: boolean) => void;

  // Profil & Onboarding
  completeOnboarding: (
    profile: Omit<UserProfile, 'hasCompletedOnboarding' | 'updatedAt' | 'dailyTargets'>
  ) => void;
  updateUserProfile: (partial: Partial<UserProfile>) => void;

  // Mutfağım Stok Yönetimi
  addKitchenItem: (item: Omit<KitchenItem, 'id' | 'updatedAt'>) => void;
  updateKitchenItem: (
    id: string,
    partial: Partial<Omit<KitchenItem, 'id'>>
  ) => void;
  updateItemQuantity: (id: string, delta: number) => void;
  setItemQuantity: (id: string, quantity: number) => void;
  removeKitchenItem: (id: string) => void;

  // Tarif Pişirme (Stok doğrulama + opsiyonel eksik stokla pişirme + günlük beslenmeye işleme)
  cookRecipe: (
    recipeId: string,
    servings: number,
    mealType?: MealType,
    allowMissing?: boolean
  ) => {
    success: boolean;
    deductedCount: number;
    addedToShoppingCount: number;
    missingIngredients: Array<{
      itemId: string;
      name: string;
      requiredAmount: number;
      availableAmount: number;
      shortfallAmount: number;
      unit: UnitType;
    }>;
  };

  // Günlük Beslenme Takibi
  addDailyLog: (entry: Omit<DailyIntakeEntry, 'id' | 'loggedAt'>) => void;
  removeDailyLog: (id: string) => void;

  // Haftalık Planlayıcı
  addPlannedMeal: (
    day: DayOfWeek,
    mealType: PlannerSlotMeal,
    recipeId: string,
    servings?: number
  ) => void;
  removePlannedMeal: (id: string) => void;
  syncWeeklyPlanMissingToShopping: (day?: DayOfWeek) => number;

  // Akıllı Alışveriş Listesi
  addToShoppingList: (item: Omit<ShoppingListItem, 'id' | 'addedAt'>) => void;
  updateShoppingItemQuantity: (id: string, quantity: number) => void;
  toggleShoppingItem: (id: string) => void;
  removeShoppingItem: (id: string) => void;
  syncLowStockToShoppingList: () => number;
  transferCheckedToKitchen: () => number;

  // Sıfırlama
  resetStoreToSeed: () => void;
}

function upsertShoppingItem(
  list: ShoppingListItem[],
  incoming: Omit<ShoppingListItem, 'id' | 'addedAt'>
): ShoppingListItem[] {
  const existingIndex = list.findIndex(
    (entry) =>
      !entry.checked &&
      ((incoming.itemId && entry.itemId === incoming.itemId) ||
        (entry.name.trim().toLowerCase() === incoming.name.trim().toLowerCase() &&
          entry.unit === incoming.unit))
  );

  if (existingIndex >= 0) {
    const updated = [...list];
    const current = updated[existingIndex];
    updated[existingIndex] = {
      ...current,
      quantity: roundAmount(current.quantity + incoming.quantity, current.unit),
      sourceLabel: incoming.sourceLabel || current.sourceLabel,
    };
    return updated;
  }

  return [
    {
      ...incoming,
      id: createId('shop'),
      addedAt: new Date().toISOString(),
    },
    ...list,
  ];
}

export const useKitchenStore = create<KitchenState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      kitchenItems: SEED_KITCHEN_ITEMS,
      recipes: SEED_RECIPES,
      userProfile: DEFAULT_PROFILE,
      dailyLogs: [],
      weeklyPlan: [],
      shoppingList: INITIAL_SHOPPING_LIST,

      setHasHydrated: (value) => set({ hasHydrated: value }),

      completeOnboarding: (profileInput) => {
        const dailyTargets = calculateDailyTargets({
          age: profileInput.age,
          gender: profileInput.gender,
          heightCm: profileInput.heightCm,
          weightKg: profileInput.weightKg,
          activityLevel: profileInput.activityLevel,
          goal: profileInput.goal,
        });

        set({
          userProfile: {
            ...profileInput,
            dailyTargets,
            hasCompletedOnboarding: true,
            updatedAt: new Date().toISOString(),
          },
        });
      },

      updateUserProfile: (partial) => {
        const current = get().userProfile;
        const merged: UserProfile = {
          ...current,
          ...partial,
          updatedAt: new Date().toISOString(),
        };
        merged.dailyTargets = calculateDailyTargets({
          age: merged.age,
          gender: merged.gender,
          heightCm: merged.heightCm,
          weightKg: merged.weightKg,
          activityLevel: merged.activityLevel,
          goal: merged.goal,
        });
        set({ userProfile: merged });
      },

      addKitchenItem: (itemInput) => {
        const newItem: KitchenItem = {
          ...itemInput,
          id: createId('ing-custom'),
          isCustom: itemInput.isCustom ?? true,
          updatedAt: new Date().toISOString(),
        };
        set((state) => ({
          kitchenItems: [newItem, ...state.kitchenItems],
        }));
      },

      updateKitchenItem: (id, partial) => {
        set((state) => ({
          kitchenItems: state.kitchenItems.map((item) => {
            if (item.id !== id) return item;
            const nextUnit = partial.unit ?? item.unit;
            const nextQty =
              partial.quantity !== undefined
                ? roundAmount(partial.quantity, nextUnit)
                : item.quantity;
            return {
              ...item,
              ...partial,
              unit: nextUnit,
              quantity: nextQty,
              updatedAt: new Date().toISOString(),
            };
          }),
        }));
      },

      updateItemQuantity: (id, delta) => {
        set((state) => {
          const updatedItems = state.kitchenItems.map((item) => {
            if (item.id !== id) return item;
            const nextQty = roundAmount(item.quantity + delta, item.unit);
            return {
              ...item,
              quantity: nextQty,
              updatedAt: new Date().toISOString(),
            };
          });
          return { kitchenItems: updatedItems };
        });
      },

      setItemQuantity: (id, quantity) => {
        set((state) => ({
          kitchenItems: state.kitchenItems.map((item) =>
            item.id === id
              ? {
                  ...item,
                  quantity: roundAmount(quantity, item.unit),
                  updatedAt: new Date().toISOString(),
                }
              : item
          ),
        }));
      },

      removeKitchenItem: (id) => {
        set((state) => ({
          kitchenItems: state.kitchenItems.filter((item) => item.id !== id),
        }));
      },

      cookRecipe: (recipeId, servings, mealType, allowMissing = false) => {
        const state = get();
        const recipe = state.recipes.find((r) => r.id === recipeId);
        if (!recipe) {
          return {
            success: false,
            deductedCount: 0,
            addedToShoppingCount: 0,
            missingIngredients: [],
          };
        }

        const scale = Math.max(0.5, servings) / recipe.baseServings;
        const requiredList = recipe.ingredients.filter((ing) => !ing.optional);
        const validationList =
          requiredList.length > 0 ? requiredList : recipe.ingredients;

        // 1. Adım: Eksik malzeme kontrolü
        const missingIngredients: Array<{
          itemId: string;
          name: string;
          requiredAmount: number;
          availableAmount: number;
          shortfallAmount: number;
          unit: UnitType;
        }> = [];

        for (const ingredient of validationList) {
          const requiredAmount = roundAmount(
            ingredient.amount * scale,
            ingredient.unit
          );
          const stockItem = state.kitchenItems.find(
            (k) =>
              k.id === ingredient.itemId ||
              k.name.trim().toLowerCase() ===
                ingredient.name.trim().toLowerCase()
          );
          const availableAmount = stockItem?.quantity ?? 0;

          if (availableAmount < requiredAmount) {
            missingIngredients.push({
              itemId: ingredient.itemId,
              name: ingredient.name,
              requiredAmount,
              availableAmount,
              shortfallAmount: roundAmount(
                requiredAmount - availableAmount,
                ingredient.unit
              ),
              unit: ingredient.unit,
            });
          }
        }

        if (missingIngredients.length > 0 && !allowMissing) {
          return {
            success: false,
            deductedCount: 0,
            addedToShoppingCount: 0,
            missingIngredients,
          };
        }

        // 2. Adım: Stokları 0'ın altına düşürmeden güncelle ve eksikleri alışveriş listesine ekle
        const nextKitchen = [...state.kitchenItems];
        let nextShopping = [...state.shoppingList];
        let deductedCount = 0;
        let addedToShoppingCount = 0;
        const deductedIngredients: DeductedIngredientRecord[] = [];

        for (const ingredient of recipe.ingredients) {
          const requiredAmount = roundAmount(
            ingredient.amount * scale,
            ingredient.unit
          );
          const itemIndex = nextKitchen.findIndex(
            (k) =>
              k.id === ingredient.itemId ||
              k.name.trim().toLowerCase() ===
                ingredient.name.trim().toLowerCase()
          );

          if (itemIndex >= 0) {
            const stockItem = nextKitchen[itemIndex];
            const available = stockItem.quantity;

            if (available >= requiredAmount) {
              const remaining = roundAmount(
                available - requiredAmount,
                stockItem.unit
              );
              nextKitchen[itemIndex] = {
                ...stockItem,
                quantity: remaining,
                updatedAt: new Date().toISOString(),
              };
              if (requiredAmount > 0) {
                deductedCount += 1;
                deductedIngredients.push({
                  itemId: stockItem.id,
                  name: stockItem.name,
                  amount: requiredAmount,
                  unit: stockItem.unit,
                });
              }

              if (remaining <= stockItem.minThreshold) {
                nextShopping = upsertShoppingItem(nextShopping, {
                  itemId: stockItem.id,
                  name: stockItem.name,
                  category: stockItem.category,
                  quantity: Math.max(
                    stockItem.minThreshold * 2 - remaining,
                    stockItem.stepAmount
                  ),
                  unit: stockItem.unit,
                  checked: false,
                  source: 'low_stock',
                  sourceLabel: 'Kritik Stok',
                  nutrition: stockItem.nutrition,
                });
                addedToShoppingCount += 1;
              }
            } else {
              const shortfall = roundAmount(
                requiredAmount - available,
                stockItem.unit
              );
              if (available > 0) {
                deductedCount += 1;
                deductedIngredients.push({
                  itemId: stockItem.id,
                  name: stockItem.name,
                  amount: available,
                  unit: stockItem.unit,
                });
              }
              nextKitchen[itemIndex] = {
                ...stockItem,
                quantity: 0,
                updatedAt: new Date().toISOString(),
              };
              if (shortfall > 0 && !ingredient.optional) {
                nextShopping = upsertShoppingItem(nextShopping, {
                  itemId: stockItem.id,
                  name: stockItem.name,
                  category: stockItem.category,
                  quantity: shortfall,
                  unit: stockItem.unit,
                  checked: false,
                  source: 'recipe',
                  sourceLabel: recipe.title,
                  nutrition: stockItem.nutrition,
                });
                addedToShoppingCount += 1;
              }
            }
          } else if (!ingredient.optional && requiredAmount > 0) {
            nextShopping = upsertShoppingItem(nextShopping, {
              itemId: ingredient.itemId,
              name: ingredient.name,
              category: 'Sebze & Meyve',
              quantity: requiredAmount,
              unit: ingredient.unit,
              checked: false,
              source: 'recipe',
              sourceLabel: recipe.title,
            });
            addedToShoppingCount += 1;
          }
        }

        // 3. Adım: Yemeğin 1 porsiyonluk kalori ve makrolarını günlük beslenme takibine işle
        const logEntry: DailyIntakeEntry = {
          id: createId('log'),
          date: getTodayDateKey(),
          mealType: mealType ?? recipe.mealTypes[0] ?? 'Öğle',
          recipeId: recipe.id,
          title: recipe.title,
          servings: 1,
          cookedServings: servings,
          deductedIngredients,
          nutrition: { ...recipe.nutritionPerServing },
          loggedAt: new Date().toISOString(),
        };

        set({
          kitchenItems: nextKitchen,
          shoppingList: nextShopping,
          dailyLogs: [logEntry, ...state.dailyLogs],
        });

        return {
          success: true,
          deductedCount,
          addedToShoppingCount,
          missingIngredients,
        };
      },

      addDailyLog: (entryInput) => {
        const entry: DailyIntakeEntry = {
          ...entryInput,
          id: createId('log'),
          loggedAt: new Date().toISOString(),
        };
        set((state) => ({
          dailyLogs: [entry, ...state.dailyLogs],
        }));
      },

      removeDailyLog: (id) => {
        const state = get();
        const targetEntry = state.dailyLogs.find((entry) => entry.id === id);
        if (!targetEntry) return;

        let nextKitchen = state.kitchenItems;
        if (
          targetEntry.deductedIngredients &&
          targetEntry.deductedIngredients.length > 0
        ) {
          nextKitchen = [...state.kitchenItems];
          for (const deducted of targetEntry.deductedIngredients) {
            const idx = nextKitchen.findIndex(
              (k) =>
                k.id === deducted.itemId ||
                k.name.trim().toLowerCase() ===
                  deducted.name.trim().toLowerCase()
            );
            if (idx >= 0) {
              const current = nextKitchen[idx];
              nextKitchen[idx] = {
                ...current,
                quantity: roundAmount(
                  current.quantity + deducted.amount,
                  current.unit
                ),
                updatedAt: new Date().toISOString(),
              };
            }
          }
        }

        set({
          kitchenItems: nextKitchen,
          dailyLogs: state.dailyLogs.filter((entry) => entry.id !== id),
        });
      },

      addPlannedMeal: (day, mealType, recipeId, servings = 1) => {
        set((state) => {
          const filtered = state.weeklyPlan.filter(
            (slot) => !(slot.day === day && slot.mealType === mealType)
          );
          const nextPlan: PlannedMeal = {
            id: createId('plan'),
            day,
            mealType,
            recipeId,
            servings,
          };
          return { weeklyPlan: [...filtered, nextPlan] };
        });
      },

      removePlannedMeal: (id) => {
        set((state) => ({
          weeklyPlan: state.weeklyPlan.filter((slot) => slot.id !== id),
        }));
      },

      syncWeeklyPlanMissingToShopping: (day) => {
        const state = get();
        const targetSlots = day
          ? state.weeklyPlan.filter((slot) => slot.day === day)
          : state.weeklyPlan;

        if (targetSlots.length === 0) return 0;

        // Tüm seçili planlanan yemeklerin toplam malzeme ihtiyacını grupla
        const totalNeeded = new Map<
          string,
          { itemId: string; name: string; amount: number; unit: UnitType }
        >();

        for (const slot of targetSlots) {
          const recipe = state.recipes.find((r) => r.id === slot.recipeId);
          if (!recipe) continue;
          const ratio =
            Math.max(1, slot.servings) / Math.max(1, recipe.baseServings);

          for (const ing of recipe.ingredients) {
            if (ing.optional) continue;
            const key = ing.itemId || ing.name.toLowerCase();
            const scaled = roundAmount(ing.amount * ratio, ing.unit);
            const existing = totalNeeded.get(key);
            if (existing) {
              existing.amount = roundAmount(
                existing.amount + scaled,
                existing.unit
              );
            } else {
              totalNeeded.set(key, {
                itemId: ing.itemId,
                name: ing.name,
                amount: scaled,
                unit: ing.unit,
              });
            }
          }
        }

        let nextShopping = [...state.shoppingList];
        let addedCount = 0;

        for (const req of totalNeeded.values()) {
          const stockItem = state.kitchenItems.find(
            (k) =>
              k.id === req.itemId ||
              k.name.trim().toLowerCase() === req.name.trim().toLowerCase()
          );
          const available = stockItem?.quantity ?? 0;
          if (available < req.amount) {
            const shortfall = roundAmount(req.amount - available, req.unit);
            if (shortfall > 0) {
              nextShopping = upsertShoppingItem(nextShopping, {
                itemId: stockItem?.id ?? req.itemId,
                name: stockItem?.name ?? req.name,
                category: stockItem?.category ?? 'Sebze & Meyve',
                quantity: shortfall,
                unit: req.unit,
                checked: false,
                source: 'planned_meal',
                sourceLabel: day ? `${day} Planı` : 'Haftalık Plan',
                nutrition: stockItem?.nutrition,
              });
              addedCount += 1;
            }
          }
        }

        if (addedCount > 0) {
          set({ shoppingList: nextShopping });
        }
        return addedCount;
      },

      addToShoppingList: (itemInput) => {
        set((state) => ({
          shoppingList: upsertShoppingItem(state.shoppingList, itemInput),
        }));
      },

      updateShoppingItemQuantity: (id, quantity) => {
        set((state) => ({
          shoppingList: state.shoppingList.map((item) => {
            if (item.id !== id) return item;
            const minQty = item.unit === 'adet' ? 1 : 10;
            const cleanQty = Math.max(minQty, roundAmount(quantity, item.unit));
            return { ...item, quantity: cleanQty };
          }),
        }));
      },

      toggleShoppingItem: (id) => {
        set((state) => ({
          shoppingList: state.shoppingList.map((item) =>
            item.id === id ? { ...item, checked: !item.checked } : item
          ),
        }));
      },

      removeShoppingItem: (id) => {
        set((state) => ({
          shoppingList: state.shoppingList.filter((item) => item.id !== id),
        }));
      },

      syncLowStockToShoppingList: () => {
        const state = get();
        let nextList = [...state.shoppingList];
        let added = 0;

        for (const item of state.kitchenItems) {
          if (item.quantity <= item.minThreshold) {
            const exists = nextList.some(
              (s) =>
                !s.checked &&
                (s.itemId === item.id ||
                  s.name.trim().toLowerCase() === item.name.trim().toLowerCase())
            );
            if (!exists) {
              nextList = upsertShoppingItem(nextList, {
                itemId: item.id,
                name: item.name,
                category: item.category,
                quantity: Math.max(
                  item.minThreshold * 2 - item.quantity,
                  item.stepAmount
                ),
                unit: item.unit,
                checked: false,
                source: 'low_stock',
                sourceLabel: 'Kritik Stok',
                nutrition: item.nutrition,
              });
              added += 1;
            }
          }
        }

        if (added > 0) {
          set({ shoppingList: nextList });
        }
        return added;
      },

      transferCheckedToKitchen: () => {
        const state = get();
        const checkedItems = state.shoppingList.filter((item) => item.checked);
        if (checkedItems.length === 0) return 0;

        const nextKitchen = [...state.kitchenItems];

        for (const shopItem of checkedItems) {
          const matchIndex = nextKitchen.findIndex(
            (k) =>
              (shopItem.itemId && k.id === shopItem.itemId) ||
              (k.name.trim().toLowerCase() === shopItem.name.trim().toLowerCase() &&
                k.unit === shopItem.unit)
          );

          if (matchIndex >= 0) {
            const existing = nextKitchen[matchIndex];
            nextKitchen[matchIndex] = {
              ...existing,
              quantity: roundAmount(
                existing.quantity + shopItem.quantity,
                existing.unit
              ),
              updatedAt: new Date().toISOString(),
            };
          } else {
            const defaultStep: Record<UnitType, number> = {
              g: 100,
              ml: 100,
              adet: 1,
            };
            const fallbackCategory: ProductCategory = shopItem.category;
            nextKitchen.unshift({
              id: shopItem.itemId || createId('ing-shop'),
              name: shopItem.name,
              category: fallbackCategory,
              quantity: roundAmount(shopItem.quantity, shopItem.unit),
              unit: shopItem.unit,
              minThreshold: Math.max(
                defaultStep[shopItem.unit],
                Math.round(shopItem.quantity * 0.25)
              ),
              stepAmount: defaultStep[shopItem.unit],
              nutrition: shopItem.nutrition ?? {
                calories: 100,
                protein: 4,
                carbs: 15,
                fat: 2,
              },
              updatedAt: new Date().toISOString(),
              isCustom: true,
            });
          }
        }

        set({
          kitchenItems: nextKitchen,
          shoppingList: state.shoppingList.filter((item) => !item.checked),
        });

        return checkedItems.length;
      },

      resetStoreToSeed: () => {
        set({
          kitchenItems: SEED_KITCHEN_ITEMS,
          recipes: SEED_RECIPES,
          userProfile: DEFAULT_PROFILE,
          dailyLogs: [],
          weeklyPlan: [],
          shoppingList: INITIAL_SHOPPING_LIST,
        });
      },
    }),
    {
      name: 'kitchen-smart-pantry-storage-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        kitchenItems: state.kitchenItems,
        recipes: state.recipes,
        userProfile: state.userProfile,
        dailyLogs: state.dailyLogs,
        weeklyPlan: state.weeklyPlan,
        shoppingList: state.shoppingList,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

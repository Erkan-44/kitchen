import { Tabs } from 'expo-router';
import {
  CalendarDays,
  ChefHat,
  Refrigerator,
  ShoppingBasket,
  UserRound,
} from 'lucide-react-native';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../../src/constants/theme';
import { useKitchenStore } from '../../src/store/useKitchenStore';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const shoppingPendingCount = useKitchenStore(
    (state) => state.shoppingList.filter((item) => !item.checked).length
  );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarLabelStyle: styles.tabLabel,
        tabBarStyle: {
          ...styles.tabBar,
          height: 60 + Math.max(insets.bottom, 8),
          paddingBottom: Math.max(insets.bottom, 8),
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Mutfağım',
          tabBarIcon: ({ color, size }) => (
            <Refrigerator color={color} size={size} strokeWidth={2.1} />
          ),
        }}
      />
      <Tabs.Screen
        name="recipes"
        options={{
          title: 'Tarifler',
          tabBarIcon: ({ color, size }) => (
            <ChefHat color={color} size={size} strokeWidth={2.1} />
          ),
        }}
      />
      <Tabs.Screen
        name="planner"
        options={{
          title: 'Planlayıcı',
          tabBarIcon: ({ color, size }) => (
            <CalendarDays color={color} size={size} strokeWidth={2.1} />
          ),
        }}
      />
      <Tabs.Screen
        name="shopping"
        options={{
          title: 'Alışveriş',
          tabBarBadge:
            shoppingPendingCount > 0 ? shoppingPendingCount : undefined,
          tabBarBadgeStyle: styles.badge,
          tabBarIcon: ({ color, size }) => (
            <ShoppingBasket color={color} size={size} strokeWidth={2.1} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color, size }) => (
            <UserRound color={color} size={size} strokeWidth={2.1} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.accent,
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.06,
        shadowRadius: 12,
      },
      android: {
        elevation: 10,
      },
    }),
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  badge: {
    backgroundColor: COLORS.warning,
    color: COLORS.textOnPrimary,
    fontSize: 10,
    fontWeight: '700',
  },
});

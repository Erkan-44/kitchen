import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { COLORS } from '../src/constants/theme';
import { useKitchenStore } from '../src/store/useKitchenStore';

function NavigationGuard() {
  const router = useRouter();
  const segments = useSegments();
  const navigationState = useRootNavigationState();
  const hasHydrated = useKitchenStore((state) => state.hasHydrated);
  const hasCompletedOnboarding = useKitchenStore(
    (state) => state.userProfile.hasCompletedOnboarding
  );

  useEffect(() => {
    if (!navigationState?.key || !hasHydrated) {
      return;
    }

    const inOnboarding = segments[0] === 'onboarding';

    if (!hasCompletedOnboarding && !inOnboarding) {
      router.replace('/onboarding');
    } else if (hasCompletedOnboarding && inOnboarding) {
      router.replace('/(tabs)');
    }
  }, [
    navigationState?.key,
    hasHydrated,
    hasCompletedOnboarding,
    segments,
    router,
  ]);

  return null;
}

export default function RootLayout() {
  const hasHydrated = useKitchenStore((state) => state.hasHydrated);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <NavigationGuard />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="onboarding"
          options={{ headerShown: false, gestureEnabled: false }}
        />
        <Stack.Screen name="recipe/[id]" options={{ headerShown: false }} />
      </Stack>
      {!hasHydrated && (
        <View style={styles.hydrationOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  hydrationOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
});

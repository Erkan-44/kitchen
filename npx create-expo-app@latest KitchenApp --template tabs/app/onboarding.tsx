import { useRouter } from 'expo-router';
import {
  Activity,
  ArrowRight,
  Flame,
  Leaf,
  Minus,
  Plus,
  Sparkles,
  Target,
  UserRound,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ACTIVITY_OPTIONS,
  GENDER_OPTIONS,
  GOAL_OPTIONS,
} from '../src/constants/profileOptions';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../src/constants/theme';
import { useKitchenStore } from '../src/store/useKitchenStore';
import { ActivityLevel, FitnessGoal, Gender } from '../src/types/types';
import { calculateDailyTargets } from '../src/utils/nutrition';

interface MetricStepperProps {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
}

function MetricStepper({
  label,
  unit,
  value,
  min,
  max,
  onChange,
}: MetricStepperProps) {
  const [textValue, setTextValue] = useState(String(value));
  const [isFocused, setIsFocused] = useState(false);
  const latestValueRef = useRef(value);
  const holdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  latestValueRef.current = value;

  useEffect(() => {
    if (!isFocused) {
      setTextValue(String(value));
    }
  }, [value, isFocused]);

  const clamp = (val: number) => Math.min(max, Math.max(min, Math.round(val)));

  const stopHold = () => {
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  };

  useEffect(() => stopHold, []);

  const startHold = (delta: number) => {
    stopHold();
    const nextFirst = clamp(latestValueRef.current + delta);
    latestValueRef.current = nextFirst;
    onChange(nextFirst);

    holdTimeoutRef.current = setTimeout(() => {
      holdIntervalRef.current = setInterval(() => {
        const stepped = clamp(latestValueRef.current + delta);
        latestValueRef.current = stepped;
        onChange(stepped);
      }, 65);
    }, 320);
  };

  const handleChangeText = (raw: string) => {
    const digitsOnly = raw.replace(/[^0-9]/g, '');
    setTextValue(digitsOnly);
    if (digitsOnly.length > 0) {
      const parsed = Number(digitsOnly);
      if (parsed >= min && parsed <= max) {
        onChange(parsed);
      }
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    const parsed = Number(textValue);
    const safeVal = Number.isFinite(parsed) && textValue.length > 0 ? clamp(parsed) : value;
    onChange(safeVal);
    setTextValue(String(safeVal));
  };

  return (
    <View style={styles.metricCard}>
      <Text style={styles.metricLabel}>{label}</Text>
      <View style={styles.metricValueRow}>
        <TextInput
          value={textValue}
          onChangeText={handleChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          keyboardType="number-pad"
          maxLength={3}
          selectTextOnFocus
          style={styles.metricInput}
        />
        <Text style={styles.metricUnit}>{unit}</Text>
      </View>
      <View style={styles.stepperButtons}>
        <Pressable
          onPressIn={() => startHold(-1)}
          onPressOut={stopHold}
          style={({ pressed }) => [
            styles.stepBtn,
            pressed && styles.stepBtnPressed,
          ]}
          hitSlop={6}
        >
          <Minus size={16} color={COLORS.accent} strokeWidth={2.4} />
        </Pressable>
        <Pressable
          onPressIn={() => startHold(1)}
          onPressOut={stopHold}
          style={({ pressed }) => [
            styles.stepBtn,
            styles.stepBtnPlus,
            pressed && styles.stepBtnPressed,
          ]}
          hitSlop={6}
        >
          <Plus size={16} color={COLORS.textOnPrimary} strokeWidth={2.4} />
        </Pressable>
      </View>
    </View>
  );
}

export default function OnboardingScreen() {
  const router = useRouter();
  const existingProfile = useKitchenStore((state) => state.userProfile);
  const completeOnboarding = useKitchenStore(
    (state) => state.completeOnboarding
  );

  const [name, setName] = useState(existingProfile.name || 'Mutfak Şefi');
  const [gender, setGender] = useState<Gender>(existingProfile.gender);
  const [age, setAge] = useState<number>(existingProfile.age);
  const [heightCm, setHeightCm] = useState<number>(existingProfile.heightCm);
  const [weightKg, setWeightKg] = useState<number>(existingProfile.weightKg);
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    existingProfile.activityLevel
  );
  const [goal, setGoal] = useState<FitnessGoal>(existingProfile.goal);

  const liveTargets = useMemo(
    () =>
      calculateDailyTargets({
        age,
        gender,
        heightCm,
        weightKg,
        activityLevel,
        goal,
      }),
    [age, gender, heightCm, weightKg, activityLevel, goal]
  );

  const handleComplete = () => {
    completeOnboarding({
      name: name.trim() || 'Mutfak Şefi',
      age,
      gender,
      heightCm,
      weightKg,
      activityLevel,
      goal,
    });
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Hero Header */}
          <View style={styles.heroBanner}>
            <View style={styles.logoPill}>
              <Leaf size={16} color={COLORS.primary} strokeWidth={2.3} />
              <Text style={styles.logoPillText}>Kitchen Akıllı Mutfak</Text>
            </View>
            <Text style={styles.heroTitle}>Kişisel Beslenme Profilin</Text>
            <Text style={styles.heroSubtitle}>
              Mifflin-St Jeor formülüyle günlük kalori ve makro hedeflerini
              hesaplayalım, mutfağındaki stoğa göre sana en uygun öğünleri
              önerelim.
            </Text>
          </View>

          {/* İsim & Cinsiyet */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <UserRound size={18} color={COLORS.accent} />
              <Text style={styles.sectionTitle}>Temel Bilgiler</Text>
            </View>

            <Text style={styles.inputLabel}>Adın veya Hitap</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Örn: Ahmet"
              placeholderTextColor={COLORS.textLight}
              style={styles.textInput}
            />

            <Text style={[styles.inputLabel, { marginTop: SPACING.md }]}>
              Cinsiyet
            </Text>
            <View style={styles.segmentRow}>
              {GENDER_OPTIONS.map((option) => {
                const selected = gender === option.id;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => setGender(option.id)}
                    style={[
                      styles.segmentOption,
                      selected && styles.segmentOptionActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentOptionText,
                        selected && styles.segmentOptionTextActive,
                      ]}
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Yaş, Boy, Kilo */}
            <View style={styles.metricsRow}>
              <MetricStepper
                label="Yaş"
                unit="yıl"
                value={age}
                min={15}
                max={95}
                onChange={setAge}
              />
              <MetricStepper
                label="Boy"
                unit="cm"
                value={heightCm}
                min={130}
                max={220}
                onChange={setHeightCm}
              />
              <MetricStepper
                label="Kilo"
                unit="kg"
                value={weightKg}
                min={35}
                max={180}
                onChange={setWeightKg}
              />
            </View>
          </View>

          {/* Aktivite Seviyesi */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Activity size={18} color={COLORS.accent} />
              <Text style={styles.sectionTitle}>Aktivite Seviyen</Text>
            </View>

            <View style={styles.optionList}>
              {ACTIVITY_OPTIONS.map((item) => {
                const selected = activityLevel === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setActivityLevel(item.id)}
                    style={[
                      styles.choiceCard,
                      selected && styles.choiceCardActive,
                    ]}
                  >
                    <View style={styles.choiceRadio}>
                      {selected && <View style={styles.choiceRadioInner} />}
                    </View>
                    <View style={styles.choiceTextWrap}>
                      <Text
                        style={[
                          styles.choiceTitle,
                          selected && styles.choiceTitleActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                      <Text style={styles.choiceDesc}>{item.description}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Hedef */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Target size={18} color={COLORS.accent} />
              <Text style={styles.sectionTitle}>Beslenme Hedefin</Text>
            </View>

            <View style={styles.optionList}>
              {GOAL_OPTIONS.map((item) => {
                const selected = goal === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setGoal(item.id)}
                    style={[
                      styles.choiceCard,
                      selected && styles.choiceCardActive,
                    ]}
                  >
                    <View style={styles.choiceRadio}>
                      {selected && <View style={styles.choiceRadioInner} />}
                    </View>
                    <View style={styles.choiceTextWrap}>
                      <Text
                        style={[
                          styles.choiceTitle,
                          selected && styles.choiceTitleActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                      <Text style={styles.choiceDesc}>{item.subtitle}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Canlı Mifflin-St Jeor Önizleme Kartı */}
          <View style={styles.previewCard}>
            <View style={styles.previewTopRow}>
              <View style={styles.previewBadge}>
                <Sparkles size={14} color={COLORS.primaryLight} />
                <Text style={styles.previewBadgeText}>
                  Hesaplanan Günlük Hedef
                </Text>
              </View>
              <Flame size={20} color={COLORS.primaryLight} />
            </View>

            <View style={styles.calorieRow}>
              <Text style={styles.calorieValue}>{liveTargets.calories}</Text>
              <Text style={styles.calorieUnit}>kcal / gün</Text>
            </View>

            <View style={styles.macroPreviewGrid}>
              <View style={styles.macroPreviewBox}>
                <Text style={styles.macroPreviewLabel}>Protein</Text>
                <Text style={styles.macroPreviewVal}>
                  {liveTargets.protein}g
                </Text>
              </View>
              <View style={styles.macroPreviewBox}>
                <Text style={styles.macroPreviewLabel}>Karbonhidrat</Text>
                <Text style={styles.macroPreviewVal}>{liveTargets.carbs}g</Text>
              </View>
              <View style={styles.macroPreviewBox}>
                <Text style={styles.macroPreviewLabel}>Yağ</Text>
                <Text style={styles.macroPreviewVal}>{liveTargets.fat}g</Text>
              </View>
            </View>
          </View>
        </ScrollView>

        {/* Sabit Alt CTA */}
        <View style={styles.footerBar}>
          <Pressable
            onPress={handleComplete}
            style={({ pressed }) => [
              styles.ctaButton,
              pressed && styles.ctaButtonPressed,
            ]}
          >
            <Text style={styles.ctaButtonText}>
              Profilimi Kaydet & Mutfağa Geç
            </Text>
            <ArrowRight size={20} color={COLORS.textOnPrimary} strokeWidth={2.4} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xxxl,
    gap: SPACING.lg,
  },
  heroBanner: {
    paddingVertical: SPACING.sm,
  },
  logoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    marginBottom: SPACING.md,
  },
  logoPillText: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryDark,
  },
  heroTitle: {
    ...TYPOGRAPHY.hero,
    color: COLORS.accent,
    marginBottom: SPACING.xs,
  },
  heroSubtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.accent,
  },
  inputLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.text,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  segmentOption: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
  },
  segmentOptionActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  segmentOptionText: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.textSecondary,
  },
  segmentOptionTextActive: {
    color: COLORS.accent,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  metricCard: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.sm,
    alignItems: 'center',
  },
  metricLabel: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
  },
  metricValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 3,
    marginVertical: SPACING.xs,
  },
  metricInput: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.accent,
    textAlign: 'center',
    minWidth: 42,
    paddingVertical: 2,
    paddingHorizontal: 4,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.primaryLight,
  },
  metricUnit: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
  },
  stepperButtons: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 2,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnPlus: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  stepBtnPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
  optionList: {
    gap: SPACING.sm,
  },
  choiceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  choiceCardActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  choiceRadio: {
    width: 20,
    height: 20,
    borderRadius: RADIUS.full,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceRadioInner: {
    width: 10,
    height: 10,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
  },
  choiceTextWrap: {
    flex: 1,
  },
  choiceTitle: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.text,
  },
  choiceTitleActive: {
    color: COLORS.accent,
  },
  choiceDesc: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  previewCard: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    ...SHADOWS.floating,
  },
  previewTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  previewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.22)',
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  previewBadgeText: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryLight,
  },
  calorieRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginBottom: SPACING.md,
  },
  calorieValue: {
    fontSize: 36,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
    letterSpacing: -0.8,
  },
  calorieUnit: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.primaryLight,
  },
  macroPreviewGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  macroPreviewBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
  },
  macroPreviewLabel: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryLight,
  },
  macroPreviewVal: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textOnPrimary,
    marginTop: 2,
  },
  footerBar: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  ctaButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: 15,
    paddingHorizontal: SPACING.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    ...SHADOWS.card,
  },
  ctaButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  ctaButtonText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textOnPrimary,
  },
});

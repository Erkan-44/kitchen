import { useRouter } from 'expo-router';
import {
  Check,
  Edit3,
  Flame,
  RotateCcw,
  SlidersHorizontal,
  UserRound,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ACTIVITY_LABEL_MAP,
  ACTIVITY_OPTIONS,
  GENDER_OPTIONS,
  GOAL_LABEL_MAP,
  GOAL_OPTIONS,
} from '../../src/constants/profileOptions';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../src/constants/theme';
import { useKitchenStore } from '../../src/store/useKitchenStore';
import { ActivityLevel, FitnessGoal, Gender } from '../../src/types/types';
import { getTodayDateKey } from '../../src/utils/nutrition';

export default function ProfileTabScreen() {
  const router = useRouter();
  const userProfile = useKitchenStore((state) => state.userProfile);
  const dailyLogs = useKitchenStore((state) => state.dailyLogs);
  const updateUserProfile = useKitchenStore((state) => state.updateUserProfile);
  const resetStoreToSeed = useKitchenStore((state) => state.resetStoreToSeed);

  const [editVisible, setEditVisible] = useState(false);
  const [name, setName] = useState(userProfile.name);
  const [gender, setGender] = useState<Gender>(userProfile.gender);
  const [age, setAge] = useState(String(userProfile.age));
  const [heightCm, setHeightCm] = useState(String(userProfile.heightCm));
  const [weightKg, setWeightKg] = useState(String(userProfile.weightKg));
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(
    userProfile.activityLevel
  );
  const [goal, setGoal] = useState<FitnessGoal>(userProfile.goal);

  const todayKey = getTodayDateKey();
  const todayIntake = useMemo(() => {
    return dailyLogs
      .filter((entry) => entry.date === todayKey)
      .reduce(
        (acc, entry) => ({
          calories: acc.calories + entry.nutrition.calories,
          protein: acc.protein + entry.nutrition.protein,
          carbs: acc.carbs + entry.nutrition.carbs,
          fat: acc.fat + entry.nutrition.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      );
  }, [dailyLogs, todayKey]);

  const openEditModal = () => {
    setName(userProfile.name);
    setGender(userProfile.gender);
    setAge(String(userProfile.age));
    setHeightCm(String(userProfile.heightCm));
    setWeightKg(String(userProfile.weightKg));
    setActivityLevel(userProfile.activityLevel);
    setGoal(userProfile.goal);
    setEditVisible(true);
  };

  const handleSaveProfile = () => {
    const parsedAge = Math.min(95, Math.max(15, Number(age) || userProfile.age));
    const parsedHeight = Math.min(
      220,
      Math.max(130, Number(heightCm) || userProfile.heightCm)
    );
    const parsedWeight = Math.min(
      180,
      Math.max(35, Number(weightKg) || userProfile.weightKg)
    );

    updateUserProfile({
      name: name.trim() || 'Mutfak Şefi',
      gender,
      age: parsedAge,
      heightCm: parsedHeight,
      weightKg: parsedWeight,
      activityLevel,
      goal,
    });
    setEditVisible(false);
  };

  const handleResetConfirm = () => {
    Alert.alert(
      'Verileri Sıfırla',
      'Tüm mutfak stoğu, alışveriş listesi ve profil ayarları başlangıç durumuna döndürülecek. Emin misin?',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sıfırla',
          style: 'destructive',
          onPress: () => resetStoreToSeed(),
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>Kitchen Profil</Text>
            <Text style={styles.title}>{userProfile.name}</Text>
          </View>
          <Pressable onPress={openEditModal} style={styles.editButton}>
            <Edit3 size={16} color={COLORS.accent} />
            <Text style={styles.editButtonText}>Düzenle</Text>
          </Pressable>
        </View>

        <View style={styles.targetHeroCard}>
          <View style={styles.targetTopRow}>
            <View style={styles.goalBadge}>
              <Text style={styles.goalBadgeText}>
                {GOAL_LABEL_MAP[userProfile.goal]}
              </Text>
            </View>
            <Flame size={20} color={COLORS.primaryLight} />
          </View>

          <Text style={styles.targetLabel}>Günlük Kalori Hedefi</Text>
          <View style={styles.targetCaloriesRow}>
            <Text style={styles.targetCaloriesVal}>
              {userProfile.dailyTargets.calories}
            </Text>
            <Text style={styles.targetCaloriesUnit}>kcal</Text>
          </View>
          <Text style={styles.todaySubtext}>
            Bugün alınan: {Math.round(todayIntake.calories)} kcal
          </Text>

          <View style={styles.macroGrid}>
            <View style={styles.macroBox}>
              <Text style={styles.macroLabel}>Protein</Text>
              <Text style={styles.macroValue}>
                {userProfile.dailyTargets.protein}g
              </Text>
            </View>
            <View style={styles.macroBox}>
              <Text style={styles.macroLabel}>Karbonhidrat</Text>
              <Text style={styles.macroValue}>
                {userProfile.dailyTargets.carbs}g
              </Text>
            </View>
            <View style={styles.macroBox}>
              <Text style={styles.macroLabel}>Yağ</Text>
              <Text style={styles.macroValue}>
                {userProfile.dailyTargets.fat}g
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <UserRound size={18} color={COLORS.primary} />
            <Text style={styles.cardTitle}>Vücut & Aktivite Bilgileri</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Cinsiyet</Text>
            <Text style={styles.infoValue}>
              {userProfile.gender === 'female' ? 'Kadın' : 'Erkek'}
            </Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoKey}>Yaş / Boy / Kilo</Text>
            <Text style={styles.infoValue}>
              {userProfile.age} yaş • {userProfile.heightCm} cm •{' '}
              {userProfile.weightKg} kg
            </Text>
          </View>
          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.infoKey}>Aktivite</Text>
            <Text style={styles.infoValue}>
              {ACTIVITY_LABEL_MAP[userProfile.activityLevel]}
            </Text>
          </View>
        </View>

        <View style={styles.actionsCard}>
          <Pressable
            onPress={() => router.push('/onboarding')}
            style={styles.actionRow}
          >
            <View style={styles.actionIconBox}>
              <SlidersHorizontal size={18} color={COLORS.primary} />
            </View>
            <View style={styles.actionTextWrap}>
              <Text style={styles.actionTitle}>Kurulum Sihirbazını Aç</Text>
              <Text style={styles.actionSubtitle}>
                Hedeflerini adım adım yeniden hesapla
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={handleResetConfirm}
            style={[styles.actionRow, { borderBottomWidth: 0 }]}
          >
            <View
              style={[
                styles.actionIconBox,
                { backgroundColor: COLORS.dangerSoft },
              ]}
            >
              <RotateCcw size={18} color={COLORS.danger} />
            </View>
            <View style={styles.actionTextWrap}>
              <Text style={[styles.actionTitle, { color: COLORS.danger }]}>
                Uygulamayı Başlangıca Sıfırla
              </Text>
              <Text style={styles.actionSubtitle}>
                30 başlangıç ürünü ve 12 tarifi geri yükle
              </Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={editVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setEditVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Profili Güncelle</Text>
              <Pressable onPress={() => setEditVisible(false)}>
                <Text style={styles.modalCancel}>İptal</Text>
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalBody}
            >
              <Text style={styles.fieldLabel}>İsim</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                style={styles.input}
                placeholder="İsminiz"
                placeholderTextColor={COLORS.textLight}
              />

              <Text style={styles.fieldLabel}>Cinsiyet</Text>
              <View style={styles.pillRow}>
                {GENDER_OPTIONS.map((g) => (
                  <Pressable
                    key={g.id}
                    onPress={() => setGender(g.id)}
                    style={[
                      styles.pill,
                      gender === g.id && styles.pillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        gender === g.id && styles.pillTextActive,
                      ]}
                    >
                      {g.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.tripleRow}>
                <View style={styles.tripleField}>
                  <Text style={styles.fieldLabel}>Yaş</Text>
                  <TextInput
                    value={age}
                    onChangeText={setAge}
                    keyboardType="number-pad"
                    style={styles.input}
                  />
                </View>
                <View style={styles.tripleField}>
                  <Text style={styles.fieldLabel}>Boy (cm)</Text>
                  <TextInput
                    value={heightCm}
                    onChangeText={setHeightCm}
                    keyboardType="number-pad"
                    style={styles.input}
                  />
                </View>
                <View style={styles.tripleField}>
                  <Text style={styles.fieldLabel}>Kilo (kg)</Text>
                  <TextInput
                    value={weightKg}
                    onChangeText={setWeightKg}
                    keyboardType="number-pad"
                    style={styles.input}
                  />
                </View>
              </View>

              <Text style={styles.fieldLabel}>Aktivite Seviyesi</Text>
              <View style={styles.pillWrap}>
                {ACTIVITY_OPTIONS.map((opt) => (
                  <Pressable
                    key={opt.id}
                    onPress={() => setActivityLevel(opt.id)}
                    style={[
                      styles.pillChip,
                      activityLevel === opt.id && styles.pillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        activityLevel === opt.id && styles.pillTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Hedef</Text>
              <View style={styles.pillWrap}>
                {GOAL_OPTIONS.map((opt) => (
                  <Pressable
                    key={opt.id}
                    onPress={() => setGoal(opt.id)}
                    style={[
                      styles.pillChip,
                      goal === opt.id && styles.pillActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pillText,
                        goal === opt.id && styles.pillTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            <Pressable onPress={handleSaveProfile} style={styles.saveBtn}>
              <Check size={18} color={COLORS.textOnPrimary} />
              <Text style={styles.saveBtnText}>
                Kaydet & Hedefleri Güncelle
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    marginTop: 2,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    ...SHADOWS.soft,
  },
  editButtonText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.accent,
    fontWeight: '600',
  },
  targetHeroCard: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    ...SHADOWS.floating,
  },
  targetTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  goalBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.24)',
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  goalBadgeText: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryLight,
  },
  targetLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryLight,
  },
  targetCaloriesRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 2,
  },
  targetCaloriesVal: {
    fontSize: 36,
    fontWeight: '800',
    color: COLORS.textOnPrimary,
  },
  targetCaloriesUnit: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.primaryLight,
  },
  todaySubtext: {
    ...TYPOGRAPHY.caption,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
    marginBottom: SPACING.lg,
  },
  macroGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  macroBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  macroLabel: {
    ...TYPOGRAPHY.small,
    color: COLORS.primaryLight,
  },
  macroValue: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textOnPrimary,
    marginTop: 2,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  cardTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.accent,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  infoKey: {
    ...TYPOGRAPHY.body,
    color: COLORS.textMuted,
  },
  infoValue: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.text,
  },
  actionsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingVertical: SPACING.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  actionIconBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionTextWrap: {
    flex: 1,
  },
  actionTitle: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.accent,
  },
  actionSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
    paddingTop: SPACING.sm,
    maxHeight: '88%',
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.accent,
  },
  modalCancel: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.textMuted,
  },
  modalBody: {
    gap: SPACING.sm,
    paddingBottom: SPACING.lg,
  },
  fieldLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.text,
  },
  tripleRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  tripleField: {
    flex: 1,
  },
  pillRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  pill: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
  },
  pillWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  pillChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  pillActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  pillText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  pillTextActive: {
    color: COLORS.accent,
    fontWeight: '700',
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  saveBtnText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textOnPrimary,
  },
});

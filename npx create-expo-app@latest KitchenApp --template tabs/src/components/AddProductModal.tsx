import { Check, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { CATEGORY_METADATA } from '../data/seedData';
import { KitchenItem, ProductCategory, UnitType } from '../types/types';
import { CategoryVectorIcon, SafeImage } from './SafeImage';

interface AddProductModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (item: Omit<KitchenItem, 'id' | 'updatedAt'>) => void;
}

const UNITS: UnitType[] = ['g', 'ml', 'adet'];

export function AddProductModal({
  visible,
  onClose,
  onSubmit,
}: AddProductModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Sebze & Meyve');
  const [quantity, setQuantity] = useState('500');
  const [unit, setUnit] = useState<UnitType>('g');
  const [minThreshold, setMinThreshold] = useState('150');
  const [calories, setCalories] = useState('120');
  const [protein, setProtein] = useState('4');
  const [carbs, setCarbs] = useState('18');
  const [fat, setFat] = useState('2');
  const [imageUrl, setImageUrl] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const resetForm = () => {
    setName('');
    setCategory('Sebze & Meyve');
    setQuantity('500');
    setUnit('g');
    setMinThreshold('150');
    setCalories('120');
    setProtein('4');
    setCarbs('18');
    setFat('2');
    setImageUrl('');
    setErrorMsg('');
  };

  const handleSelectUnit = (nextUnit: UnitType) => {
    setUnit(nextUnit);
    if (nextUnit === 'adet') {
      setQuantity('6');
      setMinThreshold('2');
    } else if (nextUnit === 'ml') {
      setQuantity('500');
      setMinThreshold('150');
    } else {
      setQuantity('500');
      setMinThreshold('150');
    }
  };

  const handleSave = () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg('Lütfen ürün adını girin.');
      return;
    }

    const parsedQty = Math.max(0, Number(quantity.replace(',', '.')) || 0);
    const parsedMin = Math.max(0, Number(minThreshold.replace(',', '.')) || 0);
    const parsedCal = Math.max(0, Number(calories.replace(',', '.')) || 0);
    const parsedPro = Math.max(0, Number(protein.replace(',', '.')) || 0);
    const parsedCarbs = Math.max(0, Number(carbs.replace(',', '.')) || 0);
    const parsedFat = Math.max(0, Number(fat.replace(',', '.')) || 0);

    const stepAmount = unit === 'adet' ? 1 : 50;

    onSubmit({
      name: trimmedName,
      category,
      quantity: parsedQty,
      unit,
      minThreshold: parsedMin,
      stepAmount,
      imageUrl: imageUrl.trim() || undefined,
      nutrition: {
        calories: parsedCal,
        protein: parsedPro,
        carbs: parsedCarbs,
        fat: parsedFat,
      },
      isCustom: true,
    });

    resetForm();
    onClose();
  };

  const basisLabel =
    unit === 'adet' ? '1 adet başına' : unit === 'ml' ? '100 ml başına' : '100 g başına';

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={styles.backdropTouch} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <Text style={styles.title}>Mutfağa Ürün Ekle</Text>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={20} color={COLORS.textMuted} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollBody}
          >
            {/* Otomatik Vektör / Görsel Önizleme */}
            <View style={styles.previewStrip}>
              <SafeImage
                uri={imageUrl}
                category={category}
                style={styles.previewThumb}
                iconSize={24}
              />
              <View style={styles.previewTextWrap}>
                <Text style={styles.previewTitle}>
                  {name.trim() || 'Yeni Mutfak Ürünü'}
                </Text>
                <Text style={styles.previewSubtitle}>
                  {imageUrl.trim()
                    ? 'Özel görsel URL kullanılacak'
                    : `${category} kategorisi için özel vektör kartı atanır`}
                </Text>
              </View>
            </View>

            {errorMsg.length > 0 && (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            <Text style={styles.label}>Ürün Adı *</Text>
            <TextInput
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="Örn: Avokado, Tam Buğday Unu..."
              placeholderTextColor={COLORS.textLight}
              style={styles.input}
            />

            <Text style={styles.label}>Kategori</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catChipRow}
            >
              {CATEGORY_METADATA.map((cat) => {
                const active = category === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setCategory(cat.id)}
                    style={[
                      styles.catChip,
                      active && styles.catChipActive,
                    ]}
                  >
                    <CategoryVectorIcon
                      category={cat.id}
                      size={15}
                      color={active ? COLORS.accent : cat.accentColor}
                    />
                    <Text
                      style={[
                        styles.catChipText,
                        active && styles.catChipTextActive,
                      ]}
                    >
                      {cat.shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>Birim</Text>
            <View style={styles.unitRow}>
              {UNITS.map((u) => {
                const active = unit === u;
                return (
                  <Pressable
                    key={u}
                    onPress={() => handleSelectUnit(u)}
                    style={[styles.unitBtn, active && styles.unitBtnActive]}
                  >
                    <Text
                      style={[
                        styles.unitBtnText,
                        active && styles.unitBtnTextActive,
                      ]}
                    >
                      {u === 'g' ? 'Gram (g)' : u === 'ml' ? 'Mililitre (ml)' : 'Adet'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.row2}>
              <View style={styles.col}>
                <Text style={styles.label}>Mevcut Miktar ({unit})</Text>
                <TextInput
                  value={quantity}
                  onChangeText={setQuantity}
                  keyboardType="decimal-pad"
                  style={styles.input}
                />
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Kritik Eşik ({unit})</Text>
                <TextInput
                  value={minThreshold}
                  onChangeText={setMinThreshold}
                  keyboardType="decimal-pad"
                  style={styles.input}
                />
              </View>
            </View>

            <Text style={styles.label}>Besin Değerleri ({basisLabel})</Text>
            <View style={styles.macroGrid}>
              <View style={styles.macroCell}>
                <Text style={styles.macroCellLabel}>Kalori</Text>
                <TextInput
                  value={calories}
                  onChangeText={setCalories}
                  keyboardType="decimal-pad"
                  style={styles.macroInput}
                />
              </View>
              <View style={styles.macroCell}>
                <Text style={styles.macroCellLabel}>Protein (g)</Text>
                <TextInput
                  value={protein}
                  onChangeText={setProtein}
                  keyboardType="decimal-pad"
                  style={styles.macroInput}
                />
              </View>
              <View style={styles.macroCell}>
                <Text style={styles.macroCellLabel}>Karb (g)</Text>
                <TextInput
                  value={carbs}
                  onChangeText={setCarbs}
                  keyboardType="decimal-pad"
                  style={styles.macroInput}
                />
              </View>
              <View style={styles.macroCell}>
                <Text style={styles.macroCellLabel}>Yağ (g)</Text>
                <TextInput
                  value={fat}
                  onChangeText={setFat}
                  keyboardType="decimal-pad"
                  style={styles.macroInput}
                />
              </View>
            </View>

            <Text style={styles.label}>Görsel URL (İsteğe Bağlı)</Text>
            <TextInput
              value={imageUrl}
              onChangeText={setImageUrl}
              placeholder="https://... (boşsa kategori ikonu atanır)"
              placeholderTextColor={COLORS.textLight}
              autoCapitalize="none"
              keyboardType="url"
              style={styles.input}
            />
          </ScrollView>

          <Pressable onPress={handleSave} style={styles.submitBtn}>
            <Check size={18} color={COLORS.textOnPrimary} strokeWidth={2.5} />
            <Text style={styles.submitBtnText}>Mutfağa Ekle</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  backdropTouch: {
    flex: 1,
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
    maxHeight: '88%',
  },
  handle: {
    width: 44,
    height: 4,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.h2,
    color: COLORS.accent,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    paddingBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  previewStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: SPACING.sm + 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  previewThumb: {
    width: 50,
    height: 50,
    borderRadius: RADIUS.sm,
  },
  previewTextWrap: {
    flex: 1,
  },
  previewTitle: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.accent,
  },
  previewSubtitle: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  errorBanner: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.dangerText,
  },
  label: {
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
  catChipRow: {
    gap: SPACING.sm,
    paddingVertical: 2,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  catChipText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  catChipTextActive: {
    color: COLORS.accent,
    fontWeight: '700',
  },
  unitRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  unitBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  unitBtnActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  unitBtnText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  unitBtnTextActive: {
    color: COLORS.accent,
    fontWeight: '700',
  },
  row2: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  col: {
    flex: 1,
  },
  macroGrid: {
    flexDirection: 'row',
    gap: SPACING.xs + 2,
  },
  macroCell: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.sm,
    alignItems: 'center',
  },
  macroCellLabel: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
    marginBottom: 4,
  },
  macroInput: {
    width: '100%',
    textAlign: 'center',
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.accent,
    paddingVertical: 2,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  submitBtnText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textOnPrimary,
  },
});

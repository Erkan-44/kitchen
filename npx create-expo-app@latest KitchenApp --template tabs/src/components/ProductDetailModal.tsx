import {
  Check,
  Minus,
  Plus,
  ShoppingBasket,
  Trash2,
  X,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Alert,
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
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../constants/theme';
import { CATEGORY_METADATA } from '../data/seedData';
import { KitchenItem, ProductCategory, UnitType } from '../types/types';
import { roundAmount } from '../utils/nutrition';
import { CategoryVectorIcon, SafeImage } from './SafeImage';

interface ProductDetailModalProps {
  item: KitchenItem | null;
  visible: boolean;
  isInShoppingList: boolean;
  onClose: () => void;
  onSave: (id: string, partial: Partial<Omit<KitchenItem, 'id'>>) => void;
  onDelete: (id: string) => void;
  onAddToShopping: (item: KitchenItem) => void;
}

const UNITS: UnitType[] = ['g', 'ml', 'adet'];

export function ProductDetailModal({
  item,
  visible,
  isInShoppingList,
  onClose,
  onSave,
  onDelete,
  onAddToShopping,
}: ProductDetailModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Sebze & Meyve');
  const [unit, setUnit] = useState<UnitType>('g');
  const [quantity, setQuantity] = useState('0');
  const [minThreshold, setMinThreshold] = useState('0');
  const [calories, setCalories] = useState('0');
  const [protein, setProtein] = useState('0');
  const [carbs, setCarbs] = useState('0');
  const [fat, setFat] = useState('0');
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    if (!item) return;
    setName(item.name);
    setCategory(item.category);
    setUnit(item.unit);
    setQuantity(String(item.quantity));
    setMinThreshold(String(item.minThreshold));
    setCalories(String(item.nutrition.calories));
    setProtein(String(item.nutrition.protein));
    setCarbs(String(item.nutrition.carbs));
    setFat(String(item.nutrition.fat));
    setImageUrl(item.imageUrl ?? '');
  }, [item]);

  if (!item) return null;

  const numericQty = Math.max(0, Number(quantity.replace(',', '.')) || 0);
  const numericMin = Math.max(0, Number(minThreshold.replace(',', '.')) || 0);
  const isOut = numericQty <= 0;
  const isLow = numericQty > 0 && numericQty <= numericMin;

  const statusConfig = isOut
    ? { label: 'Tükendi', bg: COLORS.dangerSoft, text: COLORS.dangerText }
    : isLow
      ? { label: 'Kritik Stok', bg: COLORS.warningSoft, text: COLORS.warningText }
      : { label: 'Stokta Yeterli', bg: COLORS.primarySoft, text: COLORS.primaryDark };

  const basisLabel =
    unit === 'adet' ? '1 adet başına' : unit === 'ml' ? '100 ml başına' : '100 g başına';

  const handleStepQty = (delta: number) => {
    const next = roundAmount(numericQty + delta, unit);
    setQuantity(String(next));
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Eksik Bilgi', 'Ürün adı boş bırakılamaz.');
      return;
    }

    onSave(item.id, {
      name: trimmed,
      category,
      unit,
      quantity: roundAmount(numericQty, unit),
      minThreshold: roundAmount(numericMin, unit),
      stepAmount: unit === 'adet' ? 1 : item.stepAmount || 50,
      imageUrl: imageUrl.trim() || undefined,
      nutrition: {
        calories: Math.max(0, Number(calories.replace(',', '.')) || 0),
        protein: Math.max(0, Number(protein.replace(',', '.')) || 0),
        carbs: Math.max(0, Number(carbs.replace(',', '.')) || 0),
        fat: Math.max(0, Number(fat.replace(',', '.')) || 0),
      },
    });
    onClose();
  };

  const handleConfirmDelete = () => {
    Alert.alert(
      'Ürünü Sil',
      `"${item.name}" mutfak stoğundan kaldırılsın mı?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: () => {
            onDelete(item.id);
            onClose();
          },
        },
      ]
    );
  };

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
            <View style={styles.headerLeft}>
              <View style={[styles.statusBadge, { backgroundColor: statusConfig.bg }]}>
                <Text style={[styles.statusText, { color: statusConfig.text }]}>
                  {statusConfig.label}
                </Text>
              </View>
            </View>
            <View style={styles.headerActions}>
              <Pressable
                onPress={handleConfirmDelete}
                style={styles.deleteIconBtn}
                hitSlop={8}
              >
                <Trash2 size={18} color={COLORS.danger} />
              </Pressable>
              <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
                <X size={20} color={COLORS.textMuted} />
              </Pressable>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollBody}
          >
            {/* Hero Ürün Görseli */}
            <View style={styles.heroCard}>
              <SafeImage
                uri={imageUrl}
                category={category}
                style={styles.heroImage}
                iconSize={48}
              />
              <View style={styles.heroMeta}>
                <Text style={styles.heroTitle}>{name.trim() || item.name}</Text>
                <Text style={styles.heroCategory}>{category}</Text>
                <Pressable
                  onPress={() => onAddToShopping(item)}
                  disabled={isInShoppingList}
                  style={[
                    styles.shopBtn,
                    isInShoppingList && styles.shopBtnDisabled,
                  ]}
                >
                  {isInShoppingList ? (
                    <Check size={14} color={COLORS.primaryDark} strokeWidth={2.5} />
                  ) : (
                    <ShoppingBasket size={14} color={COLORS.accent} strokeWidth={2.2} />
                  )}
                  <Text
                    style={[
                      styles.shopBtnText,
                      isInShoppingList && styles.shopBtnTextDisabled,
                    ]}
                  >
                    {isInShoppingList
                      ? 'Alışveriş Listesinde'
                      : 'Alışveriş Listesine Ekle'}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Hızlı Stok & Kritik Eşik Kartı */}
            <View style={styles.sectionBox}>
              <Text style={styles.sectionTitle}>Stok & Eşik Yönetimi</Text>
              <View style={styles.qtyControlRow}>
                <Pressable
                  onPress={() => handleStepQty(-item.stepAmount)}
                  style={styles.qtyStepBtn}
                >
                  <Minus size={18} color={COLORS.accent} strokeWidth={2.5} />
                </Pressable>
                <View style={styles.qtyInputWrap}>
                  <TextInput
                    value={quantity}
                    onChangeText={setQuantity}
                    keyboardType="decimal-pad"
                    style={styles.qtyInput}
                  />
                  <Text style={styles.qtyUnit}>{unit}</Text>
                </View>
                <Pressable
                  onPress={() => handleStepQty(item.stepAmount)}
                  style={[styles.qtyStepBtn, styles.qtyStepBtnAdd]}
                >
                  <Plus size={18} color={COLORS.textOnPrimary} strokeWidth={2.5} />
                </Pressable>
              </View>

              <View style={styles.thresholdRow}>
                <Text style={styles.thresholdLabel}>
                  Kritik Stok Uyarı Eşiği ({unit})
                </Text>
                <TextInput
                  value={minThreshold}
                  onChangeText={setMinThreshold}
                  keyboardType="decimal-pad"
                  style={styles.thresholdInput}
                />
              </View>
            </View>

            {/* Besin Değerleri */}
            <View style={styles.sectionBox}>
              <Text style={styles.sectionTitle}>
                Besin Değerleri ({basisLabel})
              </Text>
              <View style={styles.macroGrid}>
                <View style={styles.macroCard}>
                  <Text style={styles.macroLabel}>Kalori</Text>
                  <TextInput
                    value={calories}
                    onChangeText={setCalories}
                    keyboardType="decimal-pad"
                    style={styles.macroInput}
                  />
                  <Text style={styles.macroUnit}>kcal</Text>
                </View>
                <View style={styles.macroCard}>
                  <Text style={styles.macroLabel}>Protein</Text>
                  <TextInput
                    value={protein}
                    onChangeText={setProtein}
                    keyboardType="decimal-pad"
                    style={styles.macroInput}
                  />
                  <Text style={styles.macroUnit}>gram</Text>
                </View>
                <View style={styles.macroCard}>
                  <Text style={styles.macroLabel}>Karb</Text>
                  <TextInput
                    value={carbs}
                    onChangeText={setCarbs}
                    keyboardType="decimal-pad"
                    style={styles.macroInput}
                  />
                  <Text style={styles.macroUnit}>gram</Text>
                </View>
                <View style={styles.macroCard}>
                  <Text style={styles.macroLabel}>Yağ</Text>
                  <TextInput
                    value={fat}
                    onChangeText={setFat}
                    keyboardType="decimal-pad"
                    style={styles.macroInput}
                  />
                  <Text style={styles.macroUnit}>gram</Text>
                </View>
              </View>
            </View>

            {/* Ürün Bilgisi Düzenleme */}
            <View style={styles.sectionBox}>
              <Text style={styles.sectionTitle}>Ürün Bilgileri</Text>

              <Text style={styles.fieldLabel}>Ürün Adı</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                style={styles.input}
                placeholder="Ürün adı"
                placeholderTextColor={COLORS.textLight}
              />

              <Text style={styles.fieldLabel}>Birim</Text>
              <View style={styles.unitRow}>
                {UNITS.map((u) => {
                  const active = unit === u;
                  return (
                    <Pressable
                      key={u}
                      onPress={() => setUnit(u)}
                      style={[styles.unitBtn, active && styles.unitBtnActive]}
                    >
                      <Text
                        style={[
                          styles.unitBtnText,
                          active && styles.unitBtnTextActive,
                        ]}
                      >
                        {u}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Kategori</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.catRow}
              >
                {CATEGORY_METADATA.map((cat) => {
                  const active = category === cat.id;
                  return (
                    <Pressable
                      key={cat.id}
                      onPress={() => setCategory(cat.id)}
                      style={[styles.catChip, active && styles.catChipActive]}
                    >
                      <CategoryVectorIcon
                        category={cat.id}
                        size={14}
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

              <Text style={styles.fieldLabel}>Görsel URL</Text>
              <TextInput
                value={imageUrl}
                onChangeText={setImageUrl}
                placeholder="https://... (boşsa kategori ikonu kullanılır)"
                placeholderTextColor={COLORS.textLight}
                autoCapitalize="none"
                keyboardType="url"
                style={styles.input}
              />
            </View>
          </ScrollView>

          <Pressable onPress={handleSave} style={styles.saveBtn}>
            <Check size={18} color={COLORS.textOnPrimary} strokeWidth={2.5} />
            <Text style={styles.saveBtnText}>Değişiklikleri Kaydet</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
    justifyContent: 'flex-end',
  },
  backdropTouch: {
    flex: 1,
  },
  sheet: {
    backgroundColor: COLORS.background,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
    maxHeight: '90%',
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  statusText: {
    ...TYPOGRAPHY.small,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  deleteIconBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollBody: {
    gap: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  heroImage: {
    width: 88,
    height: 88,
    borderRadius: RADIUS.md,
  },
  heroMeta: {
    flex: 1,
    gap: 4,
  },
  heroTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.accent,
  },
  heroCategory: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  shopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    marginTop: 4,
    backgroundColor: COLORS.warningSoft,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
  },
  shopBtnDisabled: {
    backgroundColor: COLORS.primarySoft,
  },
  shopBtnText: {
    ...TYPOGRAPHY.small,
    color: COLORS.accent,
  },
  shopBtnTextDisabled: {
    color: COLORS.primaryDark,
  },
  sectionBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md + 2,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: SPACING.sm,
    ...SHADOWS.soft,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.accent,
  },
  qtyControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginTop: 2,
  },
  qtyStepBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyStepBtnAdd: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  qtyInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
  },
  qtyInput: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.accent,
    textAlign: 'center',
    minWidth: 60,
    paddingVertical: 0,
  },
  qtyUnit: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.textMuted,
  },
  thresholdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.xs,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  thresholdLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    flex: 1,
  },
  thresholdInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    minWidth: 74,
    textAlign: 'center',
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.accent,
  },
  macroGrid: {
    flexDirection: 'row',
    gap: SPACING.xs + 2,
  },
  macroCard: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.sm,
    alignItems: 'center',
  },
  macroLabel: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
  },
  macroInput: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.accent,
    textAlign: 'center',
    width: '100%',
    paddingVertical: 2,
  },
  macroUnit: {
    fontSize: 10,
    color: COLORS.textLight,
    fontWeight: '600',
  },
  fieldLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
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
  unitRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  unitBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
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
  catRow: {
    gap: SPACING.sm,
    paddingVertical: 2,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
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
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
    ...SHADOWS.card,
  },
  saveBtnText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textOnPrimary,
  },
});

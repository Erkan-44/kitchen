import {
  ArrowRightCircle,
  Check,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBasket,
  Trash2,
  X,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CategoryVectorIcon } from '../../src/components/SafeImage';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../src/constants/theme';
import { CATEGORY_METADATA } from '../../src/data/seedData';
import { useKitchenStore } from '../../src/store/useKitchenStore';
import { ProductCategory, ShoppingListItem, UnitType } from '../../src/types/types';
import { formatQuantity } from '../../src/utils/nutrition';

const UNITS: UnitType[] = ['g', 'ml', 'adet'];

interface ShoppingRowProps {
  item: ShoppingListItem;
  onToggle: () => void;
  onUpdateQty: (nextQty: number) => void;
  onRemove: () => void;
}

function ShoppingItemRow({
  item,
  onToggle,
  onUpdateQty,
  onRemove,
}: ShoppingRowProps) {
  const [qtyText, setQtyText] = useState(String(item.quantity));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setQtyText(String(item.quantity));
    }
  }, [item.quantity, focused]);

  const step = item.unit === 'adet' ? 1 : 100;
  const minQty = item.unit === 'adet' ? 1 : 10;

  const handleStep = (delta: number) => {
    const next = Math.max(minQty, item.quantity + delta);
    onUpdateQty(next);
  };

  const handleTextChange = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, '');
    setQtyText(digits);
    if (digits.length > 0) {
      const parsed = Number(digits);
      if (parsed >= minQty) {
        onUpdateQty(parsed);
      }
    }
  };

  const handleBlur = () => {
    setFocused(false);
    const parsed = Number(qtyText);
    const safe =
      Number.isFinite(parsed) && parsed >= minQty ? parsed : item.quantity;
    onUpdateQty(safe);
    setQtyText(String(safe));
  };

  return (
    <View style={[styles.itemCard, item.checked && styles.itemCardChecked]}>
      <View style={styles.itemTopRow}>
        <Pressable
          onPress={onToggle}
          style={styles.itemToggleArea}
          hitSlop={4}
        >
          <View
            style={[styles.checkbox, item.checked && styles.checkboxChecked]}
          >
            {item.checked && (
              <Check size={14} color={COLORS.textOnPrimary} strokeWidth={3} />
            )}
          </View>

          <View style={styles.itemBody}>
            <Text
              style={[
                styles.itemName,
                item.checked && styles.itemNameChecked,
              ]}
            >
              {item.name}
            </Text>
            <View style={styles.itemMetaRow}>
              <Text style={styles.itemQty}>
                {formatQuantity(item.quantity, item.unit)}
              </Text>
              {item.sourceLabel && (
                <View style={styles.sourceBadge}>
                  <Text style={styles.sourceBadgeText}>{item.sourceLabel}</Text>
                </View>
              )}
            </View>
          </View>
        </Pressable>

        <Pressable onPress={onRemove} style={styles.deleteBtn} hitSlop={8}>
          <Trash2 size={16} color={COLORS.textLight} />
        </Pressable>
      </View>

      {/* Özel Miktar Seçici */}
      <View style={styles.qtyEditorBar}>
        <Text style={styles.qtyEditorLabel}>Alınacak Miktar:</Text>
        <View style={styles.qtyStepperGroup}>
          <Pressable
            onPress={() => handleStep(-step)}
            style={styles.qtyStepBtn}
            hitSlop={6}
          >
            <Minus size={14} color={COLORS.accent} strokeWidth={2.4} />
          </Pressable>

          <View style={styles.qtyInputPill}>
            <TextInput
              value={qtyText}
              onChangeText={handleTextChange}
              onFocus={() => setFocused(true)}
              onBlur={handleBlur}
              keyboardType="number-pad"
              selectTextOnFocus
              style={styles.qtyTextInput}
            />
            <Text style={styles.qtyUnitText}>{item.unit}</Text>
          </View>

          <Pressable
            onPress={() => handleStep(step)}
            style={[styles.qtyStepBtn, styles.qtyStepBtnAdd]}
            hitSlop={6}
          >
            <Plus size={14} color={COLORS.textOnPrimary} strokeWidth={2.4} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

export default function ShoppingTabScreen() {
  const shoppingList = useKitchenStore((state) => state.shoppingList);
  const toggleShoppingItem = useKitchenStore(
    (state) => state.toggleShoppingItem
  );
  const updateShoppingItemQuantity = useKitchenStore(
    (state) => state.updateShoppingItemQuantity
  );
  const removeShoppingItem = useKitchenStore(
    (state) => state.removeShoppingItem
  );
  const addToShoppingList = useKitchenStore((state) => state.addToShoppingList);
  const syncLowStockToShoppingList = useKitchenStore(
    (state) => state.syncLowStockToShoppingList
  );
  const transferCheckedToKitchen = useKitchenStore(
    (state) => state.transferCheckedToKitchen
  );

  const [manualModalVisible, setManualModalVisible] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualQty, setManualQty] = useState('500');
  const [manualUnit, setManualUnit] = useState<UnitType>('g');
  const [manualCategory, setManualCategory] =
    useState<ProductCategory>('Sebze & Meyve');

  const checkedCount = useMemo(
    () => shoppingList.filter((item) => item.checked).length,
    [shoppingList]
  );
  const pendingCount = shoppingList.length - checkedCount;

  const sections = useMemo(() => {
    const grouped = new Map<ProductCategory, ShoppingListItem[]>();
    for (const item of shoppingList) {
      const list = grouped.get(item.category) ?? [];
      list.push(item);
      grouped.set(item.category, list);
    }

    return CATEGORY_METADATA.map((cat) => ({
      title: cat.id,
      data: grouped.get(cat.id) ?? [],
    })).filter((sec) => sec.data.length > 0);
  }, [shoppingList]);

  const handleSyncLowStock = () => {
    const added = syncLowStockToShoppingList();
    if (added > 0) {
      Alert.alert(
        'Eksikler Eklendi',
        `${added} kritik stok ürünü alışveriş listesine eklendi.`
      );
    } else {
      Alert.alert(
        'Liste Güncel',
        'Mutfaktaki tüm eksik ürünler zaten alışveriş listesinde.'
      );
    }
  };

  const handleTransferToKitchen = () => {
    const transferred = transferCheckedToKitchen();
    if (transferred > 0) {
      Alert.alert(
        'Mutfağa Aktarıldı',
        `${transferred} ürün otomatik olarak Mutfağım stoğuna eklendi.`
      );
    }
  };

  const handleAddManual = () => {
    const trimmed = manualName.trim();
    if (!trimmed) {
      Alert.alert('Eksik Bilgi', 'Lütfen ürün adını girin.');
      return;
    }
    const qty = Math.max(1, Number(manualQty.replace(',', '.')) || 1);
    addToShoppingList({
      name: trimmed,
      category: manualCategory,
      quantity: qty,
      unit: manualUnit,
      checked: false,
      source: 'manual',
      sourceLabel: 'Manuel',
    });
    setManualName('');
    setManualQty(manualUnit === 'adet' ? '4' : '500');
    setManualModalVisible(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Üst Başlık */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>Kitchen</Text>
          <Text style={styles.title}>Alışveriş Listesi</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            onPress={handleSyncLowStock}
            style={styles.iconActionBtn}
            hitSlop={6}
          >
            <RefreshCw size={18} color={COLORS.accent} />
          </Pressable>
          <Pressable
            onPress={() => setManualModalVisible(true)}
            style={styles.addBtn}
          >
            <Plus size={17} color={COLORS.textOnPrimary} strokeWidth={2.5} />
            <Text style={styles.addBtnText}>Ekle</Text>
          </Pressable>
        </View>
      </View>

      {/* Özet Durum Kartı */}
      <View style={styles.summaryBar}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryValue}>{pendingCount}</Text>
          <Text style={styles.summaryLabel}>Alınacak</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryValue, { color: COLORS.primary }]}>
            {checkedCount}
          </Text>
          <Text style={styles.summaryLabel}>Sepette Seçili</Text>
        </View>
      </View>

      {/* Kategori Gruplu Liste */}
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          checkedCount > 0 && { paddingBottom: 110 },
        ]}
        renderSectionHeader={({ section: { title } }) => (
          <View style={styles.sectionHeader}>
            <CategoryVectorIcon category={title} size={16} />
            <Text style={styles.sectionHeaderText}>{title}</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <ShoppingItemRow
            item={item}
            onToggle={() => toggleShoppingItem(item.id)}
            onUpdateQty={(qty) => updateShoppingItemQuantity(item.id, qty)}
            onRemove={() => removeShoppingItem(item.id)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconBox}>
              <ShoppingBasket size={28} color={COLORS.primary} />
            </View>
            <Text style={styles.emptyTitle}>Alışveriş Listen Boş</Text>
            <Text style={styles.emptyDesc}>
              Mutfaktaki kritik stokları yukarıdaki yenile butonuyla veya sağ
              üstten manuel ürün ekleyerek listeye alabilirsin.
            </Text>
          </View>
        }
      />

      {/* Seçilenleri Mutfağa Aktar Sabit Çubuğu */}
      {checkedCount > 0 && (
        <View style={styles.transferBar}>
          <Pressable
            onPress={handleTransferToKitchen}
            style={({ pressed }) => [
              styles.transferBtn,
              pressed && styles.transferBtnPressed,
            ]}
          >
            <ArrowRightCircle
              size={20}
              color={COLORS.textOnPrimary}
              strokeWidth={2.2}
            />
            <Text style={styles.transferBtnText}>
              Alınanları Mutfağa Aktar ({checkedCount})
            </Text>
          </Pressable>
        </View>
      )}

      {/* Manuel Ürün Ekleme Modalı */}
      <Modal
        visible={manualModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setManualModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.backdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable
            style={styles.backdropTouch}
            onPress={() => setManualModalVisible(false)}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Alışveriş Listesine Ekle</Text>
              <Pressable
                onPress={() => setManualModalVisible(false)}
                hitSlop={8}
              >
                <X size={20} color={COLORS.textMuted} />
              </Pressable>
            </View>

            <Text style={styles.fieldLabel}>Ürün Adı</Text>
            <TextInput
              value={manualName}
              onChangeText={setManualName}
              placeholder="Örn: Avokado, Zeytin..."
              placeholderTextColor={COLORS.textLight}
              style={styles.input}
            />

            <Text style={styles.fieldLabel}>Kategori</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catScroll}
            >
              {CATEGORY_METADATA.map((cat) => {
                const active = manualCategory === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setManualCategory(cat.id)}
                    style={[styles.catPill, active && styles.catPillActive]}
                  >
                    <Text
                      style={[
                        styles.catPillText,
                        active && styles.catPillTextActive,
                      ]}
                    >
                      {cat.shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.qtyRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Miktar</Text>
                <TextInput
                  value={manualQty}
                  onChangeText={setManualQty}
                  keyboardType="decimal-pad"
                  style={styles.input}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Birim</Text>
                <View style={styles.unitRow}>
                  {UNITS.map((u) => (
                    <Pressable
                      key={u}
                      onPress={() => setManualUnit(u)}
                      style={[
                        styles.unitChip,
                        manualUnit === u && styles.unitChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.unitChipText,
                          manualUnit === u && styles.unitChipTextActive,
                        ]}
                      >
                        {u}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </View>

            <Pressable onPress={handleAddManual} style={styles.submitBtn}>
              <Check size={18} color={COLORS.textOnPrimary} strokeWidth={2.5} />
              <Text style={styles.submitBtnText}>Listeye Ekle</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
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
    marginTop: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  iconActionBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.soft,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
    borderRadius: RADIUS.full,
    ...SHADOWS.card,
  },
  addBtnText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnPrimary,
    fontWeight: '700',
  },
  summaryBar: {
    marginHorizontal: SPACING.lg,
    marginVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    ...SHADOWS.soft,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.accent,
  },
  summaryLabel: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.border,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  sectionHeaderText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.accent,
    fontWeight: '700',
  },
  itemCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
    ...SHADOWS.soft,
  },
  itemCardChecked: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primaryLight,
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  itemToggleArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  qtyEditorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: SPACING.xs + 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  qtyEditorLabel: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  qtyStepperGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qtyStepBtn: {
    width: 28,
    height: 28,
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
  qtyInputPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    gap: 4,
    minWidth: 74,
    justifyContent: 'center',
  },
  qtyTextInput: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.accent,
    textAlign: 'center',
    minWidth: 34,
    paddingVertical: 0,
  },
  qtyUnitText: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: RADIUS.xs + 2,
    borderWidth: 2,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  checkboxChecked: {
    backgroundColor: COLORS.primary,
  },
  itemBody: {
    flex: 1,
  },
  itemName: {
    ...TYPOGRAPHY.bodySemibold,
    color: COLORS.text,
  },
  itemNameChecked: {
    textDecorationLine: 'line-through',
    color: COLORS.textMuted,
  },
  itemMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: 3,
  },
  itemQty: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  sourceBadge: {
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.xs,
  },
  sourceBadgeText: {
    ...TYPOGRAPHY.small,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  deleteBtn: {
    padding: 6,
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    marginTop: SPACING.lg,
    ...SHADOWS.card,
  },
  emptyIconBox: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.accent,
    marginBottom: SPACING.xs,
  },
  emptyDesc: {
    ...TYPOGRAPHY.body,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  transferBar: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    bottom: SPACING.md,
  },
  transferBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.lg,
    paddingVertical: 15,
    paddingHorizontal: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    ...SHADOWS.floating,
  },
  transferBtnPressed: {
    opacity: 0.9,
  },
  transferBtnText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textOnPrimary,
  },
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
    gap: SPACING.sm,
  },
  sheetHandle: {
    width: 42,
    height: 4,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: SPACING.sm,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  modalTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.accent,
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
  catScroll: {
    gap: SPACING.xs + 2,
    paddingVertical: 2,
  },
  catPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  catPillActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  catPillText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  catPillTextActive: {
    color: COLORS.accent,
    fontWeight: '700',
  },
  qtyRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  unitRow: {
    flexDirection: 'row',
    gap: 6,
  },
  unitChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
  },
  unitChipActive: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  unitChipText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  unitChipTextActive: {
    color: COLORS.accent,
    fontWeight: '700',
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  submitBtnText: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textOnPrimary,
  },
});

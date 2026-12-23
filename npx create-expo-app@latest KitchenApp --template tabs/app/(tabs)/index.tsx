import {
  AlertTriangle,
  PackageCheck,
  Plus,
  Search,
  ShoppingBasket,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AddProductModal } from '../../src/components/AddProductModal';
import { KitchenItemCard } from '../../src/components/KitchenItemCard';
import { ProductDetailModal } from '../../src/components/ProductDetailModal';
import { SafeImage } from '../../src/components/SafeImage';
import { COLORS, RADIUS, SHADOWS, SPACING, TYPOGRAPHY } from '../../src/constants/theme';
import { CATEGORY_METADATA } from '../../src/data/seedData';
import { useKitchenStore } from '../../src/store/useKitchenStore';
import { KitchenItem, ProductCategory } from '../../src/types/types';

type PantryTabMode = 'all' | 'missing';

export default function MyKitchenTabScreen() {
  const kitchenItems = useKitchenStore((state) => state.kitchenItems);
  const shoppingList = useKitchenStore((state) => state.shoppingList);
  const updateItemQuantity = useKitchenStore(
    (state) => state.updateItemQuantity
  );
  const addKitchenItem = useKitchenStore((state) => state.addKitchenItem);
  const updateKitchenItem = useKitchenStore((state) => state.updateKitchenItem);
  const removeKitchenItem = useKitchenStore((state) => state.removeKitchenItem);
  const addToShoppingList = useKitchenStore((state) => state.addToShoppingList);
  const syncLowStockToShoppingList = useKitchenStore(
    (state) => state.syncLowStockToShoppingList
  );

  const [tabMode, setTabMode] = useState<PantryTabMode>('all');
  const [selectedCategory, setSelectedCategory] = useState<
    ProductCategory | 'Tümü'
  >('Tümü');
  const [searchQuery, setSearchQuery] = useState('');
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const selectedItem = useMemo(
    () => kitchenItems.find((item) => item.id === selectedItemId) ?? null,
    [kitchenItems, selectedItemId]
  );

  const lowStockItems = useMemo(
    () => kitchenItems.filter((item) => item.quantity <= item.minThreshold),
    [kitchenItems]
  );

  const inStockCount = useMemo(
    () => kitchenItems.filter((item) => item.quantity > 0).length,
    [kitchenItems]
  );

  const shoppingActiveIds = useMemo(() => {
    const ids = new Set<string>();
    for (const entry of shoppingList) {
      if (!entry.checked && entry.itemId) {
        ids.add(entry.itemId);
      }
    }
    return ids;
  }, [shoppingList]);

  const filteredItems = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    return kitchenItems.filter((item) => {
      if (tabMode === 'missing' && item.quantity > item.minThreshold) {
        return false;
      }
      if (selectedCategory !== 'Tümü' && item.category !== selectedCategory) {
        return false;
      }
      if (
        normalizedSearch.length > 0 &&
        !item.name.toLowerCase().includes(normalizedSearch)
      ) {
        return false;
      }
      return true;
    });
  }, [kitchenItems, tabMode, selectedCategory, searchQuery]);

  const handleAddSingleToShopping = (item: KitchenItem) => {
    const suggestedQty = Math.max(
      item.minThreshold * 2 - item.quantity,
      item.stepAmount
    );
    addToShoppingList({
      itemId: item.id,
      name: item.name,
      category: item.category,
      quantity: suggestedQty,
      unit: item.unit,
      checked: false,
      source: 'low_stock',
      sourceLabel: 'Kritik Stok',
      nutrition: item.nutrition,
    });
  };

  const handleSyncAllMissing = () => {
    const added = syncLowStockToShoppingList();
    if (added > 0) {
      Alert.alert(
        'Listeye Eklendi',
        `${added} kritik/eksik ürün Alışveriş Listesine eklendi.`
      );
    } else {
      Alert.alert(
        'Liste Güncel',
        'Tüm kritik ürünler zaten Alışveriş Listesinde bulunuyor.'
      );
    }
  };

  const renderHeader = () => (
    <View style={styles.listHeader}>
      {/* Üst Özet Kartı */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryStatCol}>
          <View style={styles.summaryIconGreen}>
            <PackageCheck size={20} color={COLORS.primary} />
          </View>
          <View>
            <Text style={styles.summaryNumber}>{kitchenItems.length}</Text>
            <Text style={styles.summaryLabel}>
              Toplam Çeşit ({inStockCount} stokta)
            </Text>
          </View>
        </View>

        <View style={styles.summaryDivider} />

        <Pressable
          onPress={() =>
            setTabMode((prev) => (prev === 'missing' ? 'all' : 'missing'))
          }
          style={styles.summaryStatCol}
        >
          <View
            style={[
              styles.summaryIconWarn,
              lowStockItems.length === 0 && styles.summaryIconGreen,
            ]}
          >
            <AlertTriangle
              size={20}
              color={
                lowStockItems.length > 0 ? COLORS.warning : COLORS.primary
              }
            />
          </View>
          <View>
            <Text
              style={[
                styles.summaryNumber,
                lowStockItems.length > 0 && { color: COLORS.warningText },
              ]}
            >
              {lowStockItems.length}
            </Text>
            <Text style={styles.summaryLabel}>Kritik / Eksik</Text>
          </View>
        </Pressable>
      </View>

      {/* Stoklarım vs Eksikler Sekme Anahtarı */}
      <View style={styles.modeSwitch}>
        <Pressable
          onPress={() => setTabMode('all')}
          style={[
            styles.modeBtn,
            tabMode === 'all' && styles.modeBtnActive,
          ]}
        >
          <Text
            style={[
              styles.modeBtnText,
              tabMode === 'all' && styles.modeBtnTextActive,
            ]}
          >
            Tüm Stoklar ({kitchenItems.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setTabMode('missing')}
          style={[
            styles.modeBtn,
            tabMode === 'missing' && styles.modeBtnMissingActive,
          ]}
        >
          <Text
            style={[
              styles.modeBtnText,
              tabMode === 'missing' && styles.modeBtnMissingTextActive,
            ]}
          >
            Eksikler ({lowStockItems.length})
          </Text>
        </Pressable>
      </View>

      {/* Eksikler sekmesinde toplu aktarım barı */}
      {tabMode === 'missing' && lowStockItems.length > 0 && (
        <Pressable onPress={handleSyncAllMissing} style={styles.syncMissingBar}>
          <ShoppingBasket size={17} color={COLORS.accent} />
          <Text style={styles.syncMissingText}>
            Eksiklerin Tümünü Alışveriş Listesine Ekle
          </Text>
        </Pressable>
      )}

      {/* Arama Çubuğu */}
      <View style={styles.searchBar}>
        <Search size={18} color={COLORS.textLight} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Ürün ara (örn: Tavuk, Yumurta, Domates)..."
          placeholderTextColor={COLORS.textLight}
          style={styles.searchInput}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
            <X size={16} color={COLORS.textMuted} />
          </Pressable>
        )}
      </View>

      {/* Yatay Kaydırılabilir Görselli Kategori Filtresi */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
      >
        <Pressable
          onPress={() => setSelectedCategory('Tümü')}
          style={[
            styles.categoryChip,
            selectedCategory === 'Tümü' && styles.categoryChipActive,
          ]}
        >
          <View style={styles.allCategoryDot}>
            <Text style={styles.allCategoryDotText}>30+</Text>
          </View>
          <Text
            style={[
              styles.categoryChipLabel,
              selectedCategory === 'Tümü' && styles.categoryChipLabelActive,
            ]}
          >
            Tümü
          </Text>
        </Pressable>

        {CATEGORY_METADATA.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <Pressable
              key={cat.id}
              onPress={() => setSelectedCategory(cat.id)}
              style={[
                styles.categoryChip,
                active && styles.categoryChipActive,
              ]}
            >
              <SafeImage
                uri={cat.imageUrl}
                category={cat.id}
                style={styles.categoryThumb}
                iconSize={14}
              />
              <Text
                style={[
                  styles.categoryChipLabel,
                  active && styles.categoryChipLabelActive,
                ]}
              >
                {cat.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Üst Başlık */}
      <View style={styles.topHeader}>
        <View>
          <Text style={styles.brand}>Kitchen</Text>
          <Text style={styles.title}>Mutfağım</Text>
        </View>
        <Pressable
          onPress={() => setAddModalVisible(true)}
          style={({ pressed }) => [
            styles.addBtn,
            pressed && styles.addBtnPressed,
          ]}
        >
          <Plus size={18} color={COLORS.textOnPrimary} strokeWidth={2.5} />
          <Text style={styles.addBtnText}>Ürün Ekle</Text>
        </Pressable>
      </View>

      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => (
          <KitchenItemCard
            item={item}
            isInShoppingList={shoppingActiveIds.has(item.id)}
            onPress={() => setSelectedItemId(item.id)}
            onIncrement={() => updateItemQuantity(item.id, item.stepAmount)}
            onDecrement={() => updateItemQuantity(item.id, -item.stepAmount)}
            onAddToShopping={() => handleAddSingleToShopping(item)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>
              {tabMode === 'missing'
                ? 'Harika! Eksik Ürün Yok'
                : 'Eşleşen Ürün Bulunamadı'}
            </Text>
            <Text style={styles.emptyDesc}>
              {tabMode === 'missing'
                ? 'Mutfağındaki tüm ürünlerin stoğu kritik seviyenin üzerinde.'
                : 'Arama kriterini değiştirebilir veya sağ üstten yeni ürün ekleyebilirsin.'}
            </Text>
          </View>
        }
      />

      <AddProductModal
        visible={addModalVisible}
        onClose={() => setAddModalVisible(false)}
        onSubmit={addKitchenItem}
      />

      <ProductDetailModal
        item={selectedItem}
        visible={selectedItem !== null}
        isInShoppingList={
          selectedItem ? shoppingActiveIds.has(selectedItem.id) : false
        }
        onClose={() => setSelectedItemId(null)}
        onSave={updateKitchenItem}
        onDelete={removeKitchenItem}
        onAddToShopping={handleAddSingleToShopping}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topHeader: {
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    ...SHADOWS.card,
  },
  addBtnPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  addBtnText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textOnPrimary,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  listHeader: {
    gap: SPACING.md,
    marginBottom: SPACING.md,
    marginTop: SPACING.xs,
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md + 2,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    ...SHADOWS.card,
  },
  summaryStatCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
  },
  summaryIconGreen: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryIconWarn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.warningSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.accent,
  },
  summaryLabel: {
    ...TYPOGRAPHY.small,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  summaryDivider: {
    width: 1,
    height: 36,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.sm,
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: COLORS.surface,
    ...SHADOWS.soft,
  },
  modeBtnMissingActive: {
    backgroundColor: COLORS.warningSoft,
    ...SHADOWS.soft,
  },
  modeBtnText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  modeBtnTextActive: {
    color: COLORS.accent,
    fontWeight: '700',
  },
  modeBtnMissingTextActive: {
    color: COLORS.warningText,
    fontWeight: '700',
  },
  syncMissingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.warningSoft,
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: RADIUS.md,
    paddingVertical: 10,
    paddingHorizontal: SPACING.md,
  },
  syncMissingText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.accent,
    fontWeight: '700',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    ...TYPOGRAPHY.body,
    color: COLORS.text,
    paddingVertical: 0,
  },
  categoryScroll: {
    gap: SPACING.sm,
    paddingVertical: 2,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
    paddingLeft: 6,
    paddingRight: SPACING.md,
    paddingVertical: 5,
    ...SHADOWS.soft,
  },
  categoryChipActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  allCategoryDot: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  allCategoryDotText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  categoryThumb: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.full,
  },
  categoryChipLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.text,
    fontWeight: '600',
  },
  categoryChipLabelActive: {
    color: COLORS.textOnPrimary,
  },
  separator: {
    height: SPACING.md,
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    marginTop: SPACING.md,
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
});

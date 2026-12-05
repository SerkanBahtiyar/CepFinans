
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
    deleteTransaction,
    getTransactions,
    type Transaction,
} from '@/database/database';

const NAVY = '#101C35';
const GOLD = '#C6A15B';
const BG = '#F3F5F8';
const MUTED = '#8993A5';
const GREEN = '#269B70';
const RED = '#D45D5D';

type TypeFilter = 'all' | 'income' | 'expense';
type DateFilter = 'all' | 'today' | 'week' | 'month';

const TYPE_FILTERS: { label: string; value: TypeFilter }[] = [
  { label: 'Tümü', value: 'all' },
  { label: 'Gelir', value: 'income' },
  { label: 'Gider', value: 'expense' },
];

const DATE_FILTERS: { label: string; value: DateFilter }[] = [
  { label: 'Tüm zamanlar', value: 'all' },
  { label: 'Bugün', value: 'today' },
  { label: 'Son 7 gün', value: 'week' },
  { label: 'Bu ay', value: 'month' },
];

function parseTransactionDate(value: string) {
  if (!value) return null;

  const datePart = value.substring(0, 10);

  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    const [year, month, day] = datePart.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() === year &&
      date.getMonth() === month - 1 &&
      date.getDate() === day
    ) {
      return date;
    }
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatDate(value: string) {
  const date = parseTransactionDate(value);

  if (!date) return 'Tarih belirtilmemiş';

  return date.toLocaleDateString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

function formatAmount(amount: number) {
  return amount.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function TransactionsScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [dateFilter, setDateFilter] = useState<DateFilter>('all');
  const [selectedCategory, setSelectedCategory] = useState('Tümü');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadTransactions = useCallback(async () => {
    try {
      const data = await getTransactions();
      setTransactions(data);
    } catch (error) {
      console.error('İşlemler yüklenemedi:', error);
      Alert.alert('Hata', 'İşlemler yüklenirken bir sorun oluştu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadTransactions();
    }, [loadTransactions])
  );

  const categories = useMemo(() => {
    const uniqueCategories = Array.from(
      new Set(transactions.map((item) => item.category).filter(Boolean))
    );

    return ['Tümü', ...uniqueCategories];
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    const now = new Date();

    return transactions.filter((item) => {
      if (typeFilter !== 'all' && item.type !== typeFilter) {
        return false;
      }

      if (
        selectedCategory !== 'Tümü' &&
        item.category !== selectedCategory
      ) {
        return false;
      }

      const searchText = search.trim().toLocaleLowerCase('tr-TR');

      if (searchText) {
        const searchableText = [
          item.title,
          item.category,
          item.note,
        ]
          .join(' ')
          .toLocaleLowerCase('tr-TR');

        if (!searchableText.includes(searchText)) {
          return false;
        }
      }

      if (dateFilter !== 'all') {
        const transactionDate = parseTransactionDate(item.date);

        if (!transactionDate) return false;

        const startOfToday = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate()
        );

        if (dateFilter === 'today') {
          if (transactionDate < startOfToday) return false;
        }

        if (dateFilter === 'week') {
          const sevenDaysAgo = new Date(startOfToday);
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);

          if (
            transactionDate < sevenDaysAgo ||
            transactionDate > now
          ) {
            return false;
          }
        }

        if (dateFilter === 'month') {
          if (
            transactionDate.getMonth() !== now.getMonth() ||
            transactionDate.getFullYear() !== now.getFullYear()
          ) {
            return false;
          }
        }
      }

      return true;
    });
  }, [
    transactions,
    typeFilter,
    dateFilter,
    selectedCategory,
    search,
  ]);

  const totalIncome = filteredTransactions
    .filter((item) => item.type === 'income')
    .reduce((sum, item) => sum + item.amount, 0);

  const totalExpense = filteredTransactions
    .filter((item) => item.type === 'expense')
    .reduce((sum, item) => sum + item.amount, 0);

  const handleDetail = (item: Transaction) => {
    router.push({
      pathname: '/(main)/transaction-detail',
      params: { id: item.id },
    });
  };

  const handleEdit = (item: Transaction) => {
    router.push({
      pathname: '/(main)/edit-transaction',
      params: { id: item.id },
    });
  };

  const handleDelete = (item: Transaction) => {
    Alert.alert(
      'İşlemi sil',
      `"${item.title}" kaydını silmek istediğine emin misin?`,
      [
        {
          text: 'Vazgeç',
          style: 'cancel',
        },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTransaction(item.id);
              await loadTransactions();
            } catch (error) {
              console.error('İşlem silinemedi:', error);
              Alert.alert('Hata', 'İşlem silinirken bir sorun oluştu.');
            }
          },
        },
      ]
    );
  };

  const clearFilters = () => {
    setTypeFilter('all');
    setDateFilter('all');
    setSelectedCategory('Tümü');
    setSearch('');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={23} color={NAVY} />
          </TouchableOpacity>

          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>İşlemler</Text>
            <Text style={styles.headerSubtitle}>
              Gelir ve gider kayıtların
            </Text>
          </View>

          <TouchableOpacity
            style={styles.addButton}
            onPress={() => router.push('/(main)/add-transaction')}
          >
            <Ionicons name="add" size={25} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryIcon}>
              <Ionicons
                name="arrow-down-circle-outline"
                size={21}
                color={GREEN}
              />
            </View>
            <Text style={styles.summaryLabel}>Toplam gelir</Text>
            <Text style={[styles.summaryAmount, { color: GREEN }]}>
              ₺{formatAmount(totalIncome)}
            </Text>
          </View>

          <View style={styles.summaryCard}>
            <View style={styles.summaryIcon}>
              <Ionicons
                name="arrow-up-circle-outline"
                size={21}
                color={RED}
              />
            </View>
            <Text style={styles.summaryLabel}>Toplam gider</Text>
            <Text style={[styles.summaryAmount, { color: RED }]}>
              ₺{formatAmount(totalExpense)}
            </Text>
          </View>
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={21} color={MUTED} />
          <TextInput
            style={styles.searchInput}
            placeholder="İşlem, kategori veya not ara..."
            placeholderTextColor={MUTED}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={20} color={MUTED} />
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.sectionTitle}>İşlem türü</Text>

        <View style={styles.filterRow}>
          {TYPE_FILTERS.map((item) => (
            <TouchableOpacity
              key={item.value}
              style={[
                styles.typeFilterButton,
                typeFilter === item.value && styles.activeFilter,
              ]}
              onPress={() => setTypeFilter(item.value)}
            >
              <Text
                style={[
                  styles.filterText,
                  typeFilter === item.value && styles.activeFilterText,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Tarih aralığı</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalFilters}
        >
          {DATE_FILTERS.map((item) => (
            <TouchableOpacity
              key={item.value}
              style={[
                styles.dateFilterButton,
                dateFilter === item.value && styles.activeFilter,
              ]}
              onPress={() => setDateFilter(item.value)}
            >
              <Text
                style={[
                  styles.filterText,
                  dateFilter === item.value && styles.activeFilterText,
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.sectionTitle}>Kategori</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalFilters}
        >
          {categories.map((item) => (
            <TouchableOpacity
              key={item}
              style={[
                styles.categoryFilterButton,
                selectedCategory === item && styles.activeCategoryFilter,
              ]}
              onPress={() => setSelectedCategory(item)}
            >
              <Text
                style={[
                  styles.categoryFilterText,
                  selectedCategory === item && styles.activeCategoryFilterText,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.listHeader}>
          <View>
            <Text style={styles.sectionTitle}>Kayıtların</Text>
            <Text style={styles.recordCount}>
              {filteredTransactions.length} işlem gösteriliyor
            </Text>
          </View>

          <TouchableOpacity onPress={clearFilters}>
            <Text style={styles.clearText}>Filtreleri temizle</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.emptyContainer}>
            <ActivityIndicator size="large" color={GOLD} />
            <Text style={styles.emptyText}>İşlemler yükleniyor...</Text>
          </View>
        ) : filteredTransactions.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIcon}>
              <Ionicons name="receipt-outline" size={34} color={GOLD} />
            </View>
            <Text style={styles.emptyTitle}>İşlem bulunamadı</Text>
            <Text style={styles.emptyText}>
              Arama veya filtre kriterlerine uygun bir kayıt bulunmuyor.
            </Text>
          </View>
        ) : (
          filteredTransactions.map((item) => (
            <View key={item.id} style={styles.transactionCard}>
              <TouchableOpacity
                style={styles.transactionMain}
                activeOpacity={0.75}
                onPress={() => handleDetail(item)}
              >
                <View
                  style={[
                    styles.transactionIcon,
                    item.type === 'income'
                      ? styles.incomeIcon
                      : styles.expenseIcon,
                  ]}
                >
                  <Ionicons
                    name={
                      item.type === 'income'
                        ? 'arrow-down-outline'
                        : 'arrow-up-outline'
                    }
                    size={22}
                    color={item.type === 'income' ? GREEN : RED}
                  />
                </View>

                <View style={styles.transactionInfo}>
                  <Text style={styles.transactionTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.transactionCategory}>
                    {item.category}
                  </Text>
                  <Text style={styles.transactionDate}>
                    {formatDate(item.date)}
                  </Text>

                  {!!item.note && (
                    <Text style={styles.transactionNote} numberOfLines={2}>
                      {item.note}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>

              <View style={styles.transactionRight}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => handleDetail(item)}
                >
                  <Text
                    style={[
                      styles.transactionAmount,
                      {
                        color: item.type === 'income' ? GREEN : RED,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {item.type === 'income' ? '+' : '-'}₺
                    {formatAmount(item.amount)}
                  </Text>
                </TouchableOpacity>

                <View style={styles.actionButtons}>
                  <TouchableOpacity
                    style={styles.editButton}
                    onPress={() => handleEdit(item)}
                  >
                    <Ionicons name="create-outline" size={19} color={NAVY} />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDelete(item)}
                  >
                    <Ionicons name="trash-outline" size={19} color={RED} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    color: NAVY,
    fontSize: 24,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: MUTED,
    fontSize: 12,
    marginTop: 3,
  },
  addButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: NAVY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
  },
  summaryIcon: {
    width: 35,
    height: 35,
    borderRadius: 11,
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  summaryLabel: {
    color: MUTED,
    fontSize: 12,
    fontWeight: '600',
  },
  summaryAmount: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 6,
  },
  searchContainer: {
    height: 52,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 22,
  },
  searchInput: {
    flex: 1,
    color: NAVY,
    fontSize: 13,
  },
  sectionTitle: {
    color: NAVY,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 11,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 9,
    marginBottom: 21,
  },
  typeFilterButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  activeFilter: {
    backgroundColor: NAVY,
  },
  filterText: {
    color: NAVY,
    fontSize: 12,
    fontWeight: '700',
  },
  activeFilterText: {
    color: '#FFFFFF',
  },
  horizontalFilters: {
    gap: 9,
    paddingBottom: 3,
    marginBottom: 19,
  },
  dateFilterButton: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 11,
  },
  categoryFilterButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#E7EAF0',
  },
  activeCategoryFilter: {
    backgroundColor: '#F5EEDF',
    borderColor: GOLD,
  },
  categoryFilterText: {
    color: NAVY,
    fontSize: 12,
    fontWeight: '600',
  },
  activeCategoryFilterText: {
    fontWeight: '800',
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 3,
    marginBottom: 12,
  },
  recordCount: {
    color: MUTED,
    fontSize: 11,
    marginTop: -5,
  },
  clearText: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '800',
  },
  transactionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 11,
  },
  transactionMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  transactionIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  incomeIcon: {
    backgroundColor: '#E8F5EF',
  },
  expenseIcon: {
    backgroundColor: '#FBECEC',
  },
  transactionInfo: {
    flex: 1,
    minWidth: 0,
  },
  transactionTitle: {
    color: NAVY,
    fontSize: 13,
    fontWeight: '800',
  },
  transactionCategory: {
    color: MUTED,
    fontSize: 11,
    marginTop: 4,
  },
  transactionDate: {
    color: MUTED,
    fontSize: 10,
    marginTop: 4,
  },
  transactionNote: {
    color: '#A0A8B5',
    fontSize: 10,
    marginTop: 5,
  },
  transactionRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 10,
  },
  transactionAmount: {
    fontSize: 12,
    fontWeight: '800',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 7,
  },
  editButton: {
    width: 31,
    height: 31,
    borderRadius: 9,
    backgroundColor: '#F0F2F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    width: 31,
    height: 31,
    borderRadius: 9,
    backgroundColor: '#FBECEC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 45,
    paddingHorizontal: 25,
  },
  emptyIcon: {
    width: 66,
    height: 66,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    color: NAVY,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 7,
  },
  emptyText: {
    color: MUTED,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
  },
});

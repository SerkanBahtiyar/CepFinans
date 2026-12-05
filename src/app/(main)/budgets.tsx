
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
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
    addBudget,
    deleteBudget,
    getBudgets,
    getCategoryExpenses,
    type Budget,
} from '@/database/database';

const COLORS = {
  navy: '#101C35',
  gold: '#C6A15B',
  background: '#F3F5F8',
  muted: '#8993A5',
  white: '#FFFFFF',
  green: '#239B72',
  orange: '#E69A35',
  red: '#D9534F',
};

const CATEGORIES = [
  'Yemek',
  'Ulaşım',
  'Alışveriş',
  'Faturalar',
  'Sağlık',
  'Eğlence',
  'Eğitim',
  'Kira',
  'Market',
  'Diğer',
];

function getMonth() {
  const now = new Date();

  return `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, '0')}`;
}

function formatMoney(value: number) {
  return `${value.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ₺`;
}

function getMonthLabel(month: string) {
  const [year, monthNumber] = month.split('-').map(Number);

  return new Date(year, monthNumber - 1, 1).toLocaleDateString('tr-TR', {
    month: 'long',
    year: 'numeric',
  });
}

function changeMonth(month: string, difference: number) {
  const [year, monthNumber] = month.split('-').map(Number);
  const date = new Date(year, monthNumber - 1 + difference, 1);

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, '0')}`;
}

export default function BudgetsScreen() {
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [expenses, setExpenses] = useState<
    { category: string; total: number }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('Yemek');
  const [amount, setAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(getMonth());

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const [budgetData, expenseData] = await Promise.all([
        getBudgets(selectedMonth),
        getCategoryExpenses(selectedMonth),
      ]);

      setBudgets(budgetData);
      setExpenses(expenseData);
    } catch (error) {
      console.error('Bütçeler yüklenemedi:', error);
      Alert.alert('Hata', 'Bütçeler yüklenirken bir sorun oluştu.');
    } finally {
      setLoading(false);
    }
  }, [selectedMonth]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalBudget = budgets.reduce(
    (sum, budget) => sum + budget.amount,
    0
  );

  const totalSpent = budgets.reduce((sum, budget) => {
    const expense = expenses.find(
      (item) => item.category === budget.category
    );

    return sum + (expense?.total ?? 0);
  }, 0);

  const remaining = totalBudget - totalSpent;

  const handleSave = async () => {
    const parsedAmount = Number(
      amount.replace(/\./g, '').replace(',', '.')
    );

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Geçersiz tutar', 'Lütfen geçerli bir bütçe tutarı gir.');
      return;
    }

    setSaving(true);

    try {
      const existingBudget = budgets.find(
        (budget) => budget.category === selectedCategory
      );

      await addBudget({
        id: existingBudget?.id ?? `${Date.now()}`,
        category: selectedCategory,
        amount: parsedAmount,
        month: selectedMonth,
      });

      setModalVisible(false);
      setAmount('');
      await loadData();
    } catch (error) {
      console.error('Bütçe kaydedilemedi:', error);
      Alert.alert('Hata', 'Bütçe kaydedilirken bir sorun oluştu.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (budget: Budget) => {
    Alert.alert(
      'Bütçeyi sil',
      `${budget.category} bütçesini silmek istediğine emin misin?`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteBudget(budget.id);
              await loadData();
            } catch (error) {
              console.error('Bütçe silinemedi:', error);
              Alert.alert('Hata', 'Bütçe silinirken bir sorun oluştu.');
            }
          },
        },
      ]
    );
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 100) return COLORS.red;
    if (percentage >= 90) return COLORS.orange;
    if (percentage >= 75) return COLORS.gold;

    return COLORS.green;
  };

  const goToPreviousMonth = () => {
    setSelectedMonth((current) => changeMonth(current, -1));
  };

  const goToNextMonth = () => {
    setSelectedMonth((current) => changeMonth(current, 1));
  };

  const isCurrentMonth = selectedMonth === getMonth();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Bütçelerim</Text>

        <TouchableOpacity
          style={styles.addButton}
          onPress={() => {
            setSelectedCategory('Yemek');
            setAmount('');
            setModalVisible(true);
          }}
        >
          <Ionicons name="add" size={25} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.monthRow}>
          <TouchableOpacity
            style={styles.monthArrow}
            onPress={goToPreviousMonth}
          >
            <Ionicons
              name="chevron-back"
              size={22}
              color={COLORS.navy}
            />
          </TouchableOpacity>

          <View style={styles.monthCenter}>
            <Text style={styles.monthTitle}>
              {getMonthLabel(selectedMonth)}
            </Text>

            {isCurrentMonth && (
              <Text style={styles.currentMonthText}>İçinde bulunduğumuz ay</Text>
            )}
          </View>

          <TouchableOpacity
            style={styles.monthArrow}
            onPress={goToNextMonth}
          >
            <Ionicons
              name="chevron-forward"
              size={22}
              color={COLORS.navy}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Toplam bütçe</Text>
          <Text style={styles.summaryAmount}>
            {formatMoney(totalBudget)}
          </Text>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryStats}>
            <View style={styles.summaryStat}>
              <Text style={styles.statLabel}>Harcanan</Text>
              <Text style={styles.spentAmount}>
                {formatMoney(totalSpent)}
              </Text>
            </View>

            <View style={styles.summaryStat}>
              <Text style={styles.statLabel}>Kalan</Text>
              <Text
                style={[
                  styles.remainingAmount,
                  remaining < 0 && { color: COLORS.red },
                ]}
              >
                {formatMoney(remaining)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Kategori bütçeleri</Text>
            <Text style={styles.sectionSubtitle}>
              Harcamalarını kategori bazında takip et
            </Text>
          </View>

          <Text style={styles.budgetCount}>{budgets.length} bütçe</Text>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={COLORS.gold}
            style={styles.loader}
          />
        ) : budgets.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="wallet-outline"
                size={32}
                color={COLORS.gold}
              />
            </View>

            <Text style={styles.emptyTitle}>
              Bu ay için henüz bütçen yok
            </Text>
            <Text style={styles.emptyText}>
              {getMonthLabel(selectedMonth)} dönemi için ilk bütçeni
              oluşturabilirsin.
            </Text>

            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => setModalVisible(true)}
            >
              <Ionicons name="add" size={19} color={COLORS.white} />
              <Text style={styles.emptyButtonText}>Bütçe oluştur</Text>
            </TouchableOpacity>
          </View>
        ) : (
          budgets.map((budget) => {
            const spent =
              expenses.find(
                (item) => item.category === budget.category
              )?.total ?? 0;

            const percentage =
              budget.amount > 0
                ? (spent / budget.amount) * 100
                : 0;

            const progress = Math.min(percentage, 100);
            const progressColor = getProgressColor(percentage);
            const left = budget.amount - spent;

            return (
              <View key={budget.id} style={styles.budgetCard}>
                <View style={styles.budgetTop}>
                  <View style={styles.categoryIcon}>
                    <Ionicons
                      name="wallet-outline"
                      size={21}
                      color={COLORS.gold}
                    />
                  </View>

                  <View style={styles.categoryInfo}>
                    <Text style={styles.categoryName}>
                      {budget.category}
                    </Text>
                    <Text style={styles.categorySpent}>
                      {formatMoney(spent)} harcandı
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDelete(budget)}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={19}
                      color={COLORS.muted}
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${progress}%`,
                        backgroundColor: progressColor,
                      },
                    ]}
                  />
                </View>

                <View style={styles.budgetBottom}>
                  <View>
                    <Text style={styles.budgetBottomLabel}>
                      Bütçe limiti
                    </Text>
                    <Text style={styles.budgetLimit}>
                      {formatMoney(budget.amount)}
                    </Text>
                  </View>

                  <View style={styles.budgetRight}>
                    <Text
                      style={[
                        styles.percentage,
                        { color: progressColor },
                      ]}
                    >
                      %{Math.round(percentage)}
                    </Text>
                    <Text style={styles.remainingLabel}>
                      {left >= 0 ? 'Kalan' : 'Aşılan'}
                    </Text>
                    <Text
                      style={[
                        styles.remainingValue,
                        left < 0 && { color: COLORS.red },
                      ]}
                    >
                      {formatMoney(Math.abs(left))}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Yeni bütçe</Text>
                <Text style={styles.modalSubtitle}>
                  {getMonthLabel(selectedMonth)}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setModalVisible(false)}
                style={styles.modalClose}
              >
                <Ionicons name="close" size={22} color={COLORS.navy} />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Kategori seç</Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryList}
            >
              {CATEGORIES.map((category) => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.categoryChip,
                    selectedCategory === category &&
                      styles.categoryChipActive,
                  ]}
                  onPress={() => setSelectedCategory(category)}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      selectedCategory === category &&
                        styles.categoryChipTextActive,
                    ]}
                  >
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.inputLabel}>Aylık bütçe tutarı</Text>

            <View style={styles.amountInputContainer}>
              <TextInput
                style={styles.amountInput}
                value={amount}
                onChangeText={(value) => {
                  const cleaned = value.replace(/[^\d,]/g, '');
                  const parts = cleaned.split(',');
                  const integerPart = parts[0].replace(
                    /\B(?=(\d{3})+(?!\d))/g,
                    '.'
                  );
                  const decimalPart = (parts[1] ?? '').slice(0, 2);

                  setAmount(
                    parts.length > 1
                      ? `${integerPart},${decimalPart}`
                      : integerPart
                  );
                }}
                keyboardType="decimal-pad"
                placeholder="Örn. 10.000"
                placeholderTextColor={COLORS.muted}
              />
              <Text style={styles.currency}>₺</Text>
            </View>

            <TouchableOpacity
              style={[
                styles.saveButton,
                saving && { opacity: 0.6 },
              ]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.saveButtonText}>Bütçeyi kaydet</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    minHeight: 70,
    paddingHorizontal: 22,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.navy,
  },
  addButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 35,
  },
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
    minHeight: 55,
  },
  monthArrow: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthCenter: {
    flex: 1,
    alignItems: 'center',
  },
  monthTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.navy,
    textTransform: 'capitalize',
  },
  currentMonthText: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 4,
  },
  summaryCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 24,
    padding: 22,
    marginBottom: 29,
  },
  summaryLabel: {
    color: '#C6CCDA',
    fontSize: 13,
    fontWeight: '600',
  },
  summaryAmount: {
    color: COLORS.white,
    fontSize: 30,
    fontWeight: '900',
    marginTop: 7,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#34415A',
    marginVertical: 19,
  },
  summaryStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryStat: {
    flex: 1,
  },
  statLabel: {
    color: '#AAB3C4',
    fontSize: 12,
    marginBottom: 7,
  },
  spentAmount: {
    color: '#F0C878',
    fontSize: 16,
    fontWeight: '800',
  },
  remainingAmount: {
    color: '#75D3AE',
    fontSize: 16,
    fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '900',
    color: COLORS.navy,
  },
  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 5,
  },
  budgetCount: {
    color: COLORS.gold,
    fontSize: 12,
    fontWeight: '800',
  },
  loader: {
    marginTop: 35,
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 25,
    alignItems: 'center',
    marginTop: 5,
  },
  emptyIcon: {
    width: 65,
    height: 65,
    borderRadius: 22,
    backgroundColor: '#F7F1E7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  emptyTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.navy,
    borderRadius: 13,
    paddingHorizontal: 18,
    paddingVertical: 12,
    marginTop: 19,
  },
  emptyButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  budgetCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 17,
    marginBottom: 13,
  },
  budgetTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 17,
  },
  categoryIcon: {
    width: 45,
    height: 45,
    borderRadius: 15,
    backgroundColor: '#F7F1E7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryInfo: {
    flex: 1,
    marginLeft: 12,
  },
  categoryName: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: '800',
  },
  categorySpent: {
    color: COLORS.muted,
    fontSize: 12,
    marginTop: 4,
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 8,
    borderRadius: 10,
    backgroundColor: '#EDF0F4',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 10,
  },
  budgetBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 14,
  },
  budgetBottomLabel: {
    color: COLORS.muted,
    fontSize: 11,
  },
  budgetLimit: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 5,
  },
  budgetRight: {
    alignItems: 'flex-end',
  },
  percentage: {
    fontSize: 15,
    fontWeight: '900',
  },
  remainingLabel: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },
  remainingValue: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 20, 38, 0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 27,
    borderTopRightRadius: 27,
    paddingHorizontal: 23,
    paddingTop: 24,
    paddingBottom: 35,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    color: COLORS.navy,
    fontSize: 21,
    fontWeight: '900',
  },
  modalSubtitle: {
    color: COLORS.gold,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 5,
    textTransform: 'capitalize',
  },
  modalClose: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputLabel: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 11,
  },
  categoryList: {
    gap: 8,
    paddingBottom: 22,
  },
  categoryChip: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 13,
    backgroundColor: COLORS.background,
  },
  categoryChipActive: {
    backgroundColor: COLORS.navy,
  },
  categoryChipText: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  categoryChipTextActive: {
    color: COLORS.white,
  },
  amountInputContainer: {
    height: 55,
    borderWidth: 1,
    borderColor: '#E5E8EE',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginBottom: 22,
  },
  amountInput: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 18,
    fontWeight: '800',
  },
  currency: {
    color: COLORS.gold,
    fontSize: 19,
    fontWeight: '900',
  },
  saveButton: {
    height: 54,
    backgroundColor: COLORS.navy,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
});

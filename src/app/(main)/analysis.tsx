import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
    getTransactions,
    type Transaction,
} from '@/database/database';

type Period = 'thisMonth' | 'lastMonth' | 'all';

type MonthlySummary = {
  month: string;
  label: string;
  income: number;
  expense: number;
};

const COLORS = {
  navy: '#101C35',
  gold: '#C6A15B',
  background: '#F3F5F8',
  muted: '#8993A5',
  white: '#FFFFFF',
  green: '#239B72',
  red: '#D95757',
  border: '#E9EDF2',
  orange: '#E99A45',
};

const formatMoney = (amount: number) => {
  return `${amount.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ₺`;
};

const getMonthKey = (date: string) => {
  if (!date) return '';

  const isoMatch = date.match(/^(\d{4})-(\d{2})/);

  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}`;
  }

  const trMatch = date.match(/^(\d{2})\.(\d{2})\.(\d{4})/);

  if (trMatch) {
    return `${trMatch[3]}-${trMatch[2]}`;
  }

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return '';
  }

  return `${parsed.getFullYear()}-${String(
    parsed.getMonth() + 1
  ).padStart(2, '0')}`;
};

const getMonthDate = (monthKey: string) => {
  const [year, month] = monthKey.split('-').map(Number);
  return new Date(year, month - 1, 1);
};

const getMonthLabel = (monthKey: string) => {
  const date = getMonthDate(monthKey);

  return date.toLocaleDateString('tr-TR', {
    month: 'short',
  });
};

const getCurrentMonthKey = () => {
  const now = new Date();

  return `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, '0')}`;
};

const getPreviousMonthKey = (monthKey: string) => {
  const date = getMonthDate(monthKey);
  date.setMonth(date.getMonth() - 1);

  return `${date.getFullYear()}-${String(
    date.getMonth() + 1
  ).padStart(2, '0')}`;
};

const getPercentageChange = (current: number, previous: number) => {
  if (previous === 0) {
    return current === 0 ? 0 : 100;
  }

  return ((current - previous) / previous) * 100;
};

export default function AnalysisScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [period, setPeriod] = useState<Period>('thisMonth');
  const [loading, setLoading] = useState(true);

  const currentMonth = getCurrentMonthKey();

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadTransactions = async () => {
        try {
          setLoading(true);

          const data = await getTransactions();

          if (active) {
            setTransactions(data);
          }
        } catch (error) {
          console.error('Analiz verileri yüklenemedi:', error);
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      };

      loadTransactions();

      return () => {
        active = false;
      };
    }, [])
  );

  const selectedMonth =
    period === 'lastMonth'
      ? getPreviousMonthKey(currentMonth)
      : currentMonth;

  const filteredTransactions = useMemo(() => {
    if (period === 'all') {
      return transactions;
    }

    return transactions.filter(
      (transaction) =>
        getMonthKey(transaction.date) === selectedMonth
    );
  }, [transactions, period, selectedMonth]);

  const summary = useMemo(() => {
    const income = filteredTransactions
      .filter((item) => item.type === 'income')
      .reduce((total, item) => total + item.amount, 0);

    const expense = filteredTransactions
      .filter((item) => item.type === 'expense')
      .reduce((total, item) => total + item.amount, 0);

    return {
      income,
      expense,
      balance: income - expense,
    };
  }, [filteredTransactions]);

  const categoryExpenses = useMemo(() => {
    const categories: Record<string, number> = {};

    filteredTransactions
      .filter((item) => item.type === 'expense')
      .forEach((item) => {
        categories[item.category] =
          (categories[item.category] || 0) + item.amount;
      });

    return Object.entries(categories)
      .map(([category, total]) => ({
        category,
        total,
        percentage:
          summary.expense > 0
            ? (total / summary.expense) * 100
            : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [filteredTransactions, summary.expense]);

  const monthlySummaries = useMemo(() => {
    const months: MonthlySummary[] = [];

    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setDate(1);
      date.setMonth(date.getMonth() - i);

      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, '0')}`;

      const monthTransactions = transactions.filter(
        (item) => getMonthKey(item.date) === monthKey
      );

      const income = monthTransactions
        .filter((item) => item.type === 'income')
        .reduce((total, item) => total + item.amount, 0);

      const expense = monthTransactions
        .filter((item) => item.type === 'expense')
        .reduce((total, item) => total + item.amount, 0);

      months.push({
        month: monthKey,
        label: getMonthLabel(monthKey),
        income,
        expense,
      });
    }

    return months;
  }, [transactions]);

  const comparison = useMemo(() => {
    const comparisonMonth =
      period === 'all'
        ? getPreviousMonthKey(currentMonth)
        : getPreviousMonthKey(selectedMonth);

    const currentMonthTransactions = transactions.filter(
      (item) => getMonthKey(item.date) === selectedMonth
    );

    const previousMonthTransactions = transactions.filter(
      (item) => getMonthKey(item.date) === comparisonMonth
    );

    const currentIncome = currentMonthTransactions
      .filter((item) => item.type === 'income')
      .reduce((total, item) => total + item.amount, 0);

    const previousIncome = previousMonthTransactions
      .filter((item) => item.type === 'income')
      .reduce((total, item) => total + item.amount, 0);

    const currentExpense = currentMonthTransactions
      .filter((item) => item.type === 'expense')
      .reduce((total, item) => total + item.amount, 0);

    const previousExpense = previousMonthTransactions
      .filter((item) => item.type === 'expense')
      .reduce((total, item) => total + item.amount, 0);

    return {
      incomeChange: getPercentageChange(
        currentIncome,
        previousIncome
      ),
      expenseChange: getPercentageChange(
        currentExpense,
        previousExpense
      ),
      comparisonMonth,
    };
  }, [transactions, period, currentMonth, selectedMonth]);

  const chartMax = Math.max(
    ...monthlySummaries.map((item) =>
      Math.max(item.income, item.expense)
    ),
    1
  );

  const periodTitle =
    period === 'thisMonth'
      ? 'Bu Ay'
      : period === 'lastMonth'
        ? 'Geçen Ay'
        : 'Tüm Zamanlar';

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar barStyle="dark-content" />

        <ActivityIndicator size="large" color={COLORS.gold} />
        <Text style={styles.loadingText}>Analiz hazırlanıyor...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.headerSubtitle}>FİNANSAL DURUMUN</Text>
            <Text style={styles.headerTitle}>Analiz</Text>
          </View>

          <View style={styles.headerIcon}>
            <Ionicons
              name="analytics-outline"
              size={25}
              color={COLORS.gold}
            />
          </View>
        </View>

        <View style={styles.periodSelector}>
          {([
            ['thisMonth', 'Bu Ay'],
            ['lastMonth', 'Geçen Ay'],
            ['all', 'Tümü'],
          ] as [Period, string][]).map(([value, label]) => (
            <TouchableOpacity
              key={value}
              activeOpacity={0.8}
              style={[
                styles.periodButton,
                period === value && styles.periodButtonActive,
              ]}
              onPress={() => setPeriod(value)}
            >
              <Text
                style={[
                  styles.periodText,
                  period === value && styles.periodTextActive,
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View>
              <Text style={styles.summaryLabel}>
                {periodTitle} Net Bakiyen
              </Text>
              <Text style={styles.summaryAmount}>
                {formatMoney(summary.balance)}
              </Text>
            </View>

            <View style={styles.summaryIcon}>
              <Ionicons
                name="wallet-outline"
                size={25}
                color={COLORS.gold}
              />
            </View>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryDetails}>
            <View style={styles.summaryDetail}>
              <View style={styles.detailIconIncome}>
                <Ionicons
                  name="arrow-down"
                  size={15}
                  color={COLORS.green}
                />
              </View>
              <View>
                <Text style={styles.detailLabel}>Toplam Gelir</Text>
                <Text style={styles.detailIncome}>
                  {formatMoney(summary.income)}
                </Text>
              </View>
            </View>

            <View style={styles.summaryDetail}>
              <View style={styles.detailIconExpense}>
                <Ionicons
                  name="arrow-up"
                  size={15}
                  color={COLORS.red}
                />
              </View>
              <View>
                <Text style={styles.detailLabel}>Toplam Gider</Text>
                <Text style={styles.detailExpense}>
                  {formatMoney(summary.expense)}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                Gelir - Gider Analizi
              </Text>
              <Text style={styles.sectionSubtitle}>
                Son 6 aylık finansal hareketlerin
              </Text>
            </View>

            <Ionicons
              name="bar-chart-outline"
              size={22}
              color={COLORS.gold}
            />
          </View>

          <View style={styles.chartCard}>
            <View style={styles.chartLegend}>
              <View style={styles.legendItem}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: COLORS.green },
                  ]}
                />
                <Text style={styles.legendText}>Gelir</Text>
              </View>

              <View style={styles.legendItem}>
                <View
                  style={[
                    styles.legendDot,
                    { backgroundColor: COLORS.red },
                  ]}
                />
                <Text style={styles.legendText}>Gider</Text>
              </View>
            </View>

            <View style={styles.chart}>
              {monthlySummaries.map((item) => (
                <View key={item.month} style={styles.chartColumn}>
                  <View style={styles.chartBars}>
                    <View style={styles.barWrapper}>
                      <View
                        style={[
                          styles.chartBar,
                          styles.incomeBar,
                          {
                            height: Math.max(
                              (item.income / chartMax) * 125,
                              item.income > 0 ? 4 : 0
                            ),
                          },
                        ]}
                      />
                    </View>

                    <View style={styles.barWrapper}>
                      <View
                        style={[
                          styles.chartBar,
                          styles.expenseBar,
                          {
                            height: Math.max(
                              (item.expense / chartMax) * 125,
                              item.expense > 0 ? 4 : 0
                            ),
                          },
                        ]}
                      />
                    </View>
                  </View>

                  <Text style={styles.chartMonth}>
                    {item.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                Harcama Dağılımı
              </Text>
              <Text style={styles.sectionSubtitle}>
                Kategorilere göre giderlerin
              </Text>
            </View>

            <Ionicons
              name="pie-chart-outline"
              size={22}
              color={COLORS.gold}
            />
          </View>

          <View style={styles.categoryCard}>
            {categoryExpenses.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons
                  name="receipt-outline"
                  size={32}
                  color={COLORS.muted}
                />
                <Text style={styles.emptyTitle}>
                  Henüz gider kaydı yok
                </Text>
                <Text style={styles.emptySubtitle}>
                  Harcamaların burada kategorilere göre gösterilecek.
                </Text>
              </View>
            ) : (
              <>
                <View style={styles.categoryTotal}>
                  <Text style={styles.categoryTotalLabel}>
                    Toplam Harcama
                  </Text>
                  <Text style={styles.categoryTotalAmount}>
                    {formatMoney(summary.expense)}
                  </Text>
                </View>

                {categoryExpenses.map((item, index) => (
                  <View key={item.category} style={styles.categoryItem}>
                    <View style={styles.categoryTop}>
                      <View style={styles.categoryNameContainer}>
                        <View
                          style={[
                            styles.categoryNumber,
                            {
                              backgroundColor:
                                index % 2 === 0
                                  ? '#F7F0E3'
                                  : '#EEF1F6',
                            },
                          ]}
                        >
                          <Text style={styles.categoryNumberText}>
                            {index + 1}
                          </Text>
                        </View>

                        <Text style={styles.categoryName}>
                          {item.category}
                        </Text>
                      </View>

                      <View style={styles.categoryAmountContainer}>
                        <Text style={styles.categoryAmount}>
                          {formatMoney(item.total)}
                        </Text>
                        <Text style={styles.categoryPercentage}>
                          %{item.percentage.toFixed(1)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.progressBackground}>
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${Math.min(
                              item.percentage,
                              100
                            )}%`,
                          },
                          index % 2 === 0
                            ? styles.progressGold
                            : styles.progressNavy,
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>
                Aylık Değişim
              </Text>
              <Text style={styles.sectionSubtitle}>
                Önceki aya göre finansal değişim
              </Text>
            </View>

            <Ionicons
              name="trending-up-outline"
              size={22}
              color={COLORS.gold}
            />
          </View>

          <View style={styles.comparisonCard}>
            <View style={styles.comparisonRow}>
              <View style={styles.comparisonLeft}>
                <View style={styles.comparisonIncomeIcon}>
                  <Ionicons
                    name="arrow-down"
                    size={17}
                    color={COLORS.green}
                  />
                </View>

                <View>
                  <Text style={styles.comparisonTitle}>
                    Gelir Değişimi
                  </Text>
                  <Text style={styles.comparisonDescription}>
                    Önceki aya kıyasla
                  </Text>
                </View>
              </View>

              <Text
                style={[
                  styles.comparisonValue,
                  {
                    color:
                      comparison.incomeChange >= 0
                        ? COLORS.green
                        : COLORS.red,
                  },
                ]}
              >
                {comparison.incomeChange > 0 ? '+' : ''}
                %{comparison.incomeChange.toFixed(1)}
              </Text>
            </View>

            <View style={styles.comparisonDivider} />

            <View style={styles.comparisonRow}>
              <View style={styles.comparisonLeft}>
                <View style={styles.comparisonExpenseIcon}>
                  <Ionicons
                    name="arrow-up"
                    size={17}
                    color={COLORS.red}
                  />
                </View>

                <View>
                  <Text style={styles.comparisonTitle}>
                    Gider Değişimi
                  </Text>
                  <Text style={styles.comparisonDescription}>
                    Önceki aya kıyasla
                  </Text>
                </View>
              </View>

              <Text
                style={[
                  styles.comparisonValue,
                  {
                    color:
                      comparison.expenseChange <= 0
                        ? COLORS.green
                        : COLORS.red,
                  },
                ]}
              >
                {comparison.expenseChange > 0 ? '+' : ''}
                %{comparison.expenseChange.toFixed(1)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <Ionicons
            name="shield-checkmark-outline"
            size={15}
            color={COLORS.muted}
          />
          <Text style={styles.footerText}>
            Analizler kayıtlı finansal işlemlerine göre hesaplanır.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: COLORS.muted,
    fontSize: 13,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 35,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  headerSubtitle: {
    color: COLORS.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 5,
  },
  headerTitle: {
    color: COLORS.navy,
    fontSize: 27,
    fontWeight: '800',
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: '#E9EDF2',
    padding: 4,
    borderRadius: 13,
    marginBottom: 18,
  },
  periodButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 10,
  },
  periodButtonActive: {
    backgroundColor: COLORS.navy,
  },
  periodText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.muted,
  },
  periodTextActive: {
    color: COLORS.white,
  },
  summaryCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 20,
    padding: 20,
    marginBottom: 27,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    color: '#B8C0CF',
    fontSize: 12,
    marginBottom: 9,
  },
  summaryAmount: {
    color: COLORS.white,
    fontSize: 27,
    fontWeight: '800',
  },
  summaryIcon: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: '#26344C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#344158',
    marginVertical: 20,
  },
  summaryDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  detailIconIncome: {
    width: 31,
    height: 31,
    borderRadius: 10,
    backgroundColor: '#1E493F',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 9,
  },
  detailIconExpense: {
    width: 31,
    height: 31,
    borderRadius: 10,
    backgroundColor: '#51343A',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 9,
  },
  detailLabel: {
    color: '#B8C0CF',
    fontSize: 10,
    marginBottom: 5,
  },
  detailIncome: {
    color: '#65D6A9',
    fontSize: 13,
    fontWeight: '800',
  },
  detailExpense: {
    color: '#F18A8A',
    fontSize: 13,
    fontWeight: '800',
  },
  section: {
    marginBottom: 27,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },
  chartCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 17,
  },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 17,
    gap: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  legendText: {
    color: COLORS.muted,
    fontSize: 11,
  },
  chart: {
    height: 165,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  chartColumn: {
    flex: 1,
    alignItems: 'center',
  },
  chartBars: {
    height: 135,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 4,
  },
  barWrapper: {
    height: 130,
    justifyContent: 'flex-end',
  },
  chartBar: {
    width: 10,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  incomeBar: {
    backgroundColor: COLORS.green,
  },
  expenseBar: {
    backgroundColor: COLORS.red,
  },
  chartMonth: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 10,
    textTransform: 'capitalize',
  },
  categoryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 17,
  },
  categoryTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
    marginBottom: 17,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  categoryTotalLabel: {
    color: COLORS.muted,
    fontSize: 12,
    fontWeight: '600',
  },
  categoryTotalAmount: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: '800',
  },
  categoryItem: {
    marginBottom: 19,
  },
  categoryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  categoryNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  categoryNumber: {
    width: 27,
    height: 27,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 9,
  },
  categoryNumberText: {
    color: COLORS.navy,
    fontSize: 11,
    fontWeight: '800',
  },
  categoryName: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '700',
    flexShrink: 1,
  },
  categoryAmountContainer: {
    alignItems: 'flex-end',
    marginLeft: 8,
  },
  categoryAmount: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '800',
  },
  categoryPercentage: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 3,
  },
  progressBackground: {
    height: 7,
    backgroundColor: '#EEF1F5',
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 10,
  },
  progressGold: {
    backgroundColor: COLORS.gold,
  },
  progressNavy: {
    backgroundColor: COLORS.navy,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 25,
  },
  emptyTitle: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 12,
  },
  emptySubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 17,
  },
  comparisonCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    paddingHorizontal: 17,
  },
  comparisonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 17,
  },
  comparisonLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  comparisonIncomeIcon: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: '#E8F5EF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11,
  },
  comparisonExpenseIcon: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: '#FBECEC',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 11,
  },
  comparisonTitle: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '800',
  },
  comparisonDescription: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },
  comparisonValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  comparisonDivider: {
    height: 1,
    backgroundColor: COLORS.border,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
    gap: 7,
  },
  footerText: {
    color: COLORS.muted,
    fontSize: 10,
  },
});
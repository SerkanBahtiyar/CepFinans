
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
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
const GREEN = '#16865B';
const RED = '#D65353';

export default function TransactionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);

  const loadTransaction = useCallback(async () => {
    try {
      setLoading(true);
      const transactions = await getTransactions();
      const selected = transactions.find((item) => item.id === id);
      setTransaction(selected ?? null);
    } catch (error) {
      console.error('İşlem detayı yüklenemedi:', error);
      Alert.alert('Hata', 'İşlem bilgileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTransaction();
  }, [loadTransaction]);

  const handleEdit = () => {
    if (!transaction) return;

    router.push({
      pathname: '/(main)/edit-transaction',
      params: { id: transaction.id },
    });
  };

  const handleDelete = () => {
    if (!transaction) return;

    Alert.alert(
      'İşlemi sil',
      'Bu işlemi kalıcı olarak silmek istediğine emin misin?',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTransaction(transaction.id);
              router.replace('/(main)/transactions');
            } catch (error) {
              console.error('İşlem silinemedi:', error);
              Alert.alert('Hata', 'İşlem silinirken bir sorun oluştu.');
            }
          },
        },
      ]
    );
  };

  const formatAmount = (amount: number) =>
    new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      maximumFractionDigits: 2,
    }).format(amount);

  const formatDate = (date: string) => {
    if (!date) return 'Belirtilmedi';

    const datePart = date.split('T')[0];
    const parts = datePart.split('-');

    if (
      parts.length === 3 &&
      parts[0].length === 4 &&
      parts[1].length === 2 &&
      parts[2].length === 2
    ) {
      return `${parts[2]}.${parts[1]}.${parts[0]}`;
    }

    return date;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator size="large" color={GOLD} />
        <Text style={styles.loadingText}>İşlem bilgileri yükleniyor...</Text>
      </SafeAreaView>
    );
  }

  if (!transaction) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar barStyle="dark-content" />
        <Ionicons name="document-text-outline" size={48} color={MUTED} />
        <Text style={styles.emptyTitle}>İşlem bulunamadı</Text>
        <Text style={styles.emptyDescription}>
          Bu işlem silinmiş veya mevcut olmayabilir.
        </Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.replace('/(main)/transactions')}
        >
          <Text style={styles.backButtonText}>İşlemlere Dön</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const isIncome = transaction.type === 'income';

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={NAVY} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>İşlem Detayı</Text>

        <View style={styles.headerButton} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.amountCard}>
          <View
            style={[
              styles.typeIcon,
              { backgroundColor: isIncome ? '#E7F5EE' : '#FCECEC' },
            ]}
          >
            <Ionicons
              name={isIncome ? 'arrow-down' : 'arrow-up'}
              size={25}
              color={isIncome ? GREEN : RED}
            />
          </View>

          <Text style={styles.typeLabel}>
            {isIncome ? 'Gelir İşlemi' : 'Gider İşlemi'}
          </Text>

          <Text
            style={[
              styles.amount,
              { color: isIncome ? GREEN : RED },
            ]}
          >
            {isIncome ? '+' : '-'}
            {formatAmount(transaction.amount)}
          </Text>

          <Text style={styles.transactionTitle}>{transaction.title}</Text>
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.sectionTitle}>İşlem Bilgileri</Text>

          <DetailRow
            icon="pricetag-outline"
            label="Kategori"
            value={transaction.category}
          />

          <View style={styles.separator} />

          <DetailRow
            icon="calendar-outline"
            label="Tarih"
            value={formatDate(transaction.date)}
          />

          <View style={styles.separator} />

          <DetailRow
            icon="swap-horizontal-outline"
            label="İşlem Türü"
            value={isIncome ? 'Gelir' : 'Gider'}
          />

          <View style={styles.separator} />

          <DetailRow
            icon="document-text-outline"
            label="Açıklama"
            value={transaction.note?.trim() || 'Açıklama eklenmemiş'}
          />
        </View>

        <View style={styles.actionContainer}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={handleEdit}
          >
            <Ionicons name="create-outline" size={20} color="#FFFFFF" />
            <Text style={styles.editButtonText}>İşlemi Düzenle</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={handleDelete}
          >
            <Ionicons name="trash-outline" size={20} color={RED} />
            <Text style={styles.deleteButtonText}>İşlemi Sil</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailRow({
  icon,
  label,
  value,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string;
}) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailIcon}>
        <Ionicons name={icon} size={19} color={GOLD} />
      </View>

      <View style={styles.detailTextContainer}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 14,
    color: MUTED,
    fontSize: 14,
  },
  emptyTitle: {
    marginTop: 18,
    color: NAVY,
    fontSize: 20,
    fontWeight: '700',
  },
  emptyDescription: {
    marginTop: 8,
    color: MUTED,
    fontSize: 14,
    textAlign: 'center',
  },
  backButton: {
    marginTop: 22,
    backgroundColor: NAVY,
    paddingHorizontal: 24,
    paddingVertical: 13,
    borderRadius: 12,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  header: {
    minHeight: 62,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: NAVY,
    fontSize: 18,
    fontWeight: '800',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  amountCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 26,
    alignItems: 'center',
    marginBottom: 18,
  },
  typeIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  typeLabel: {
    color: MUTED,
    fontSize: 14,
    fontWeight: '600',
  },
  amount: {
    fontSize: 30,
    fontWeight: '800',
    marginTop: 10,
  },
  transactionTitle: {
    color: NAVY,
    fontSize: 17,
    fontWeight: '700',
    marginTop: 10,
    textAlign: 'center',
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 20,
  },
  sectionTitle: {
    color: NAVY,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
  },
  detailIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#F8F4EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  detailTextContainer: {
    flex: 1,
  },
  detailLabel: {
    color: MUTED,
    fontSize: 12,
    marginBottom: 4,
  },
  detailValue: {
    color: NAVY,
    fontSize: 15,
    fontWeight: '700',
  },
  separator: {
    height: 1,
    backgroundColor: '#EEF0F4',
  },
  actionContainer: {
    marginTop: 20,
    gap: 12,
  },
  editButton: {
    minHeight: 54,
    backgroundColor: NAVY,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  editButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  deleteButton: {
    minHeight: 54,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F1DADA',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  deleteButtonText: {
    color: RED,
    fontSize: 15,
    fontWeight: '700',
  },
});

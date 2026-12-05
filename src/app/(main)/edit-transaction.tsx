import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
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
    getTransactions,
    updateTransaction,
    type Transaction,
    type TransactionType,
} from '@/database/database';

const NAVY = '#101C35';
const GOLD = '#C6A15B';
const BG = '#F3F5F8';
const MUTED = '#8993A5';
const GREEN = '#269B70';
const RED = '#D45D5D';

const INCOME_CATEGORIES = [
  'Maaş',
  'Ek İş',
  'Freelance',
  'Yatırım Getirisi',
  'Kira Geliri',
  'Faiz Geliri',
  'Hediye',
  'Diğer Gelir',
];

const EXPENSE_CATEGORIES = [
  'Yemek',
  'Ulaşım',
  'Alışveriş',
  'Faturalar',
  'Sağlık',
  'Eğlence',
  'Eğitim',
  'Kira',
  'Market',
  'Diğer Gider',
];

export default function EditTransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [transaction, setTransaction] = useState<Transaction | null>(null);

  const [type, setType] = useState<TransactionType>('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Yemek');
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');

  const categories =
    type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  useEffect(() => {
    loadTransaction();
  }, [id]);

  const loadTransaction = async () => {
    try {
      const transactions = await getTransactions();
      const found = transactions.find((item) => item.id === id);

      if (!found) {
        Alert.alert('Kayıt bulunamadı', 'Düzenlenecek işlem bulunamadı.', [
          { text: 'Tamam', onPress: () => router.back() },
        ]);
        return;
      }

      setTransaction(found);
      setType(found.type);
      setTitle(found.title);
      setAmount(String(found.amount));
      setCategory(found.category);
      setDate(found.date.substring(0, 10));
      setNote(found.note ?? '');
    } catch (error) {
      console.error('İşlem yüklenemedi:', error);
      Alert.alert('Hata', 'İşlem bilgileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  const handleTypeChange = (newType: TransactionType) => {
    if (newType === type) return;

    setType(newType);
    setCategory(
      newType === 'income'
        ? INCOME_CATEGORIES[0]
        : EXPENSE_CATEGORIES[0]
    );
  };

  const handleSave = async () => {
    const cleanTitle = title.trim();
    const numericAmount = Number(
      amount.replace(/\./g, '').replace(',', '.')
    );

    if (!cleanTitle) {
      Alert.alert('Eksik bilgi', 'Lütfen işlem başlığını gir.');
      return;
    }

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      Alert.alert('Geçersiz tutar', 'Lütfen geçerli bir tutar gir.');
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      Alert.alert('Geçersiz tarih', 'Tarihi YYYY-AA-GG biçiminde gir.');
      return;
    }

    const [year, month, day] = date.split('-').map(Number);
    const parsedDate = new Date(year, month - 1, day);

    if (
      parsedDate.getFullYear() !== year ||
      parsedDate.getMonth() !== month - 1 ||
      parsedDate.getDate() !== day
    ) {
      Alert.alert('Geçersiz tarih', 'Lütfen gerçek bir tarih gir.');
      return;
    }

    if (!transaction) return;

    setSaving(true);

    try {
      await updateTransaction({
        ...transaction,
        type,
        title: cleanTitle,
        amount: numericAmount,
        category,
        date,
        note: note.trim(),
      });

      Alert.alert('Başarılı', 'İşlem bilgileri güncellendi.', [
        {
          text: 'Tamam',
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      console.error('İşlem güncellenemedi:', error);
      Alert.alert('Hata', 'İşlem güncellenirken bir sorun oluştu.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={GOLD} />
          <Text style={styles.loadingText}>İşlem yükleniyor...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!transaction) {
    return (
      <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>İşlem bulunamadı.</Text>
          <TouchableOpacity style={styles.cancelButton} onPress={() => router.back()}>
            <Text style={styles.cancelButtonText}>Geri dön</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={23} color={NAVY} />
            </TouchableOpacity>

            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>İşlemi düzenle</Text>
              <Text style={styles.headerSubtitle}>
                Kayıt bilgilerini güncelle
              </Text>
            </View>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.label}>İşlem türü</Text>

            <View style={styles.typeRow}>
              <TouchableOpacity
                style={[
                  styles.typeButton,
                  type === 'income' && styles.incomeSelected,
                ]}
                onPress={() => handleTypeChange('income')}
              >
                <Ionicons
                  name="arrow-down-circle-outline"
                  size={20}
                  color={type === 'income' ? '#FFFFFF' : GREEN}
                />
                <Text
                  style={[
                    styles.typeText,
                    type === 'income' && styles.selectedTypeText,
                  ]}
                >
                  Gelir
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.typeButton,
                  type === 'expense' && styles.expenseSelected,
                ]}
                onPress={() => handleTypeChange('expense')}
              >
                <Ionicons
                  name="arrow-up-circle-outline"
                  size={20}
                  color={type === 'expense' ? '#FFFFFF' : RED}
                />
                <Text
                  style={[
                    styles.typeText,
                    type === 'expense' && styles.selectedTypeText,
                  ]}
                >
                  Gider
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.label}>İşlem başlığı</Text>
            <TextInput
              style={styles.input}
              placeholder="Örn. Market alışverişi"
              placeholderTextColor={MUTED}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={styles.label}>Tutar (₺)</Text>
            <TextInput
              style={styles.input}
              placeholder="0,00"
              placeholderTextColor={MUTED}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
            />

            <Text style={styles.label}>Kategori</Text>
            <View style={styles.categoryContainer}>
              {categories.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[
                    styles.categoryButton,
                    category === item && styles.categorySelected,
                  ]}
                  onPress={() => setCategory(item)}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      category === item && styles.categorySelectedText,
                    ]}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Tarih</Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-AA-GG"
              placeholderTextColor={MUTED}
              value={date}
              onChangeText={setDate}
              maxLength={10}
            />

            <Text style={styles.label}>Not (isteğe bağlı)</Text>
            <TextInput
              style={[styles.input, styles.noteInput]}
              placeholder="İşlem hakkında not ekle..."
              placeholderTextColor={MUTED}
              value={note}
              onChangeText={setNote}
              multiline
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={[styles.saveButton, saving && styles.disabledButton]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle-outline" size={21} color="#FFFFFF" />
                  <Text style={styles.saveButtonText}>Değişiklikleri kaydet</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => router.back()}
              disabled={saving}
            >
              <Text style={styles.cancelButtonText}>Vazgeç</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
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
    marginBottom: 22,
  },
  backButton: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    color: NAVY,
    fontSize: 23,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: MUTED,
    fontSize: 12,
    marginTop: 3,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
  },
  label: {
    color: NAVY,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 9,
    marginTop: 17,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  typeButton: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: BG,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  incomeSelected: {
    backgroundColor: GREEN,
  },
  expenseSelected: {
    backgroundColor: RED,
  },
  typeText: {
    color: NAVY,
    fontSize: 13,
    fontWeight: '800',
  },
  selectedTypeText: {
    color: '#FFFFFF',
  },
  input: {
    height: 50,
    borderRadius: 12,
    backgroundColor: BG,
    paddingHorizontal: 14,
    color: NAVY,
    fontSize: 14,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryButton: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: BG,
    borderWidth: 1,
    borderColor: '#E7EAF0',
  },
  categorySelected: {
    backgroundColor: '#F5EEDF',
    borderColor: GOLD,
  },
  categoryText: {
    color: NAVY,
    fontSize: 11,
    fontWeight: '600',
  },
  categorySelectedText: {
    fontWeight: '800',
  },
  noteInput: {
    height: 95,
    paddingTop: 13,
  },
  saveButton: {
    height: 53,
    borderRadius: 14,
    backgroundColor: NAVY,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 25,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  cancelButton: {
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  cancelButtonText: {
    color: MUTED,
    fontSize: 13,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: MUTED,
    fontSize: 13,
  },
});
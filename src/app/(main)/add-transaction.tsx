import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  addTransaction,
  type TransactionType,
} from '@/database/database';

const NAVY = '#101C35';
const GOLD = '#C6A15B';
const BG = '#F3F5F8';
const MUTED = '#8993A5';

const incomeCategories = [
  'Maaş',
  'Ek İş',
  'Freelance',
  'Yatırım Getirisi',
  'Kira Geliri',
  'Faiz Geliri',
  'Hediye',
  'Diğer Gelir',
];

const expenseCategories = [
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

const months = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

const weekdays = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

function formatDate(date: Date) {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();

  return `${day}.${month}.${year}`;
}

function formatAmountInput(value: string) {
  const cleaned = value.replace(/[^\d,]/g, '');
  const commaIndex = cleaned.indexOf(',');

  let integerPart =
    commaIndex === -1 ? cleaned : cleaned.slice(0, commaIndex);

  const decimalPart =
    commaIndex === -1
      ? ''
      : cleaned.slice(commaIndex + 1).replace(/,/g, '').slice(0, 2);

  integerPart = integerPart.replace(/^0+(?=\d)/, '');

  const formattedInteger = integerPart.replace(
    /\B(?=(\d{3})+(?!\d))/g,
    '.'
  );

  if (commaIndex !== -1) {
    return `${formattedInteger},${decimalPart}`;
  }

  return formattedInteger;
}

export default function AddTransactionScreen() {
  const { type: initialType } = useLocalSearchParams<{
    type?: string;
  }>();

  const [type, setType] = useState<TransactionType>(
    initialType === 'income' ? 'income' : 'expense'
  );

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(
    initialType === 'income' ? incomeCategories[0] : expenseCategories[0]
  );
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [visibleMonth, setVisibleMonth] = useState(new Date());

  const categories =
    type === 'income' ? incomeCategories : expenseCategories;

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);

    setCategory(
      newType === 'income'
        ? incomeCategories[0]
        : expenseCategories[0]
    );
  };

  const firstDay = new Date(
    visibleMonth.getFullYear(),
    visibleMonth.getMonth(),
    1
  ).getDay();

  const daysInMonth = new Date(
    visibleMonth.getFullYear(),
    visibleMonth.getMonth() + 1,
    0
  ).getDate();

  const leadingBlanks = (firstDay + 6) % 7;

  const calendarDays: (number | null)[] = [
    ...Array(leadingBlanks).fill(null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  const changeMonth = (direction: number) => {
    setVisibleMonth(
      new Date(
        visibleMonth.getFullYear(),
        visibleMonth.getMonth() + direction,
        1
      )
    );
  };

  const selectDate = (day: number) => {
    setSelectedDate(
      new Date(
        visibleMonth.getFullYear(),
        visibleMonth.getMonth(),
        day,
        12
      )
    );
    setCalendarVisible(false);
  };

  const handleSave = async () => {
    const parsedAmount = Number(
      amount.replace(/\./g, '').replace(',', '.')
    );

    if (!title.trim()) {
      Alert.alert('Eksik bilgi', 'İşlem başlığını gir.');
      return;
    }

    if (
      !amount.trim() ||
      !Number.isFinite(parsedAmount) ||
      parsedAmount <= 0
    ) {
      Alert.alert('Geçersiz tutar', 'Geçerli bir tutar gir.');
      return;
    }

    try {
      setSaving(true);

      await addTransaction({
        id: Date.now().toString(),
        type,
        title: title.trim(),
        amount: parsedAmount,
        category,
        note: note.trim(),
        date: new Date(
          selectedDate.getFullYear(),
          selectedDate.getMonth(),
          selectedDate.getDate(),
          12
        ).toISOString(),
      });

      Alert.alert(
        'Başarılı',
        type === 'income'
          ? 'Gelir kaydı oluşturuldu.'
          : 'Gider kaydı oluşturuldu.',
        [{ text: 'Tamam', onPress: () => router.back() }]
      );
    } catch (error) {
      console.error('İşlem kaydetme hatası:', error);
      Alert.alert('Hata', 'İşlem kaydedilemedi. Tekrar dene.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView
      style={styles.container}
      edges={['top', 'left', 'right']}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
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
              <Ionicons name="arrow-back" size={22} color={NAVY} />
            </TouchableOpacity>

            <Text style={styles.headerTitle}>Yeni İşlem</Text>

            <View style={styles.headerSpacer} />
          </View>

          <Text style={styles.heading}>İşlem bilgileri</Text>
          <Text style={styles.subtitle}>
            Gelir veya gider kaydını oluştur.
          </Text>

          <View style={styles.typeContainer}>
            <TouchableOpacity
              style={[
                styles.typeButton,
                type === 'income' && styles.activeType,
              ]}
              onPress={() => handleTypeChange('income')}
            >
              <Ionicons
                name="arrow-down-circle-outline"
                size={21}
                color={type === 'income' ? '#FFFFFF' : '#269B70'}
              />
              <Text
                style={[
                  styles.typeText,
                  type === 'income' && styles.activeTypeText,
                ]}
              >
                Gelir
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.typeButton,
                type === 'expense' && styles.activeType,
              ]}
              onPress={() => handleTypeChange('expense')}
            >
              <Ionicons
                name="arrow-up-circle-outline"
                size={21}
                color={type === 'expense' ? '#FFFFFF' : '#D45D5D'}
              />
              <Text
                style={[
                  styles.typeText,
                  type === 'expense' && styles.activeTypeText,
                ]}
              >
                Gider
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.label}>İşlem başlığı</Text>
          <TextInput
            style={styles.input}
            placeholder="Örn. Maaş, Market alışverişi"
            placeholderTextColor={MUTED}
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.label}>Tutar (₺)</Text>
          <View style={styles.amountContainer}>
            <TextInput
              style={styles.amountInput}
              placeholder="0,00"
              placeholderTextColor={MUTED}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={(value) =>
                setAmount(formatAmountInput(value))
              }
            />
            <Text style={styles.currencySymbol}>₺</Text>
          </View>

          <Text style={styles.amountHint}>
            Örnek: 222.222,50
          </Text>

          <Text style={styles.label}>İşlem tarihi</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => {
              setVisibleMonth(
                new Date(
                  selectedDate.getFullYear(),
                  selectedDate.getMonth(),
                  1
                )
              );
              setCalendarVisible(true);
            }}
          >
            <View style={styles.dateIcon}>
              <Ionicons name="calendar-outline" size={21} color={GOLD} />
            </View>
            <View style={styles.dateTextContainer}>
              <Text style={styles.dateLabel}>Seçilen tarih</Text>
              <Text style={styles.dateValue}>
                {formatDate(selectedDate)}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={20} color={MUTED} />
          </TouchableOpacity>

          <Text style={styles.label}>Kategori</Text>
          <View style={styles.categories}>
            {categories.map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.categoryButton,
                  category === item && styles.activeCategory,
                ]}
                onPress={() => setCategory(item)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    category === item && styles.activeCategoryText,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Not (İsteğe bağlı)</Text>
          <TextInput
            style={[styles.input, styles.noteInput]}
            placeholder="İşlem hakkında not ekle..."
            placeholderTextColor={MUTED}
            value={note}
            onChangeText={setNote}
            multiline
          />

          <TouchableOpacity
            style={[styles.saveButton, saving && styles.disabledButton]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.saveButtonText}>
              {saving ? 'Kaydediliyor...' : 'İşlemi Kaydet'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        visible={calendarVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCalendarVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.calendarCard}>
            <View style={styles.calendarHeader}>
              <Text style={styles.calendarTitle}>Tarih seç</Text>
              <TouchableOpacity
                onPress={() => setCalendarVisible(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={22} color={NAVY} />
              </TouchableOpacity>
            </View>

            <View style={styles.monthHeader}>
              <TouchableOpacity
                style={styles.monthArrow}
                onPress={() => changeMonth(-1)}
              >
                <Ionicons name="chevron-back" size={22} color={NAVY} />
              </TouchableOpacity>

              <Text style={styles.monthTitle}>
                {months[visibleMonth.getMonth()]} {visibleMonth.getFullYear()}
              </Text>

              <TouchableOpacity
                style={styles.monthArrow}
                onPress={() => changeMonth(1)}
              >
                <Ionicons name="chevron-forward" size={22} color={NAVY} />
              </TouchableOpacity>
            </View>

            <View style={styles.calendarGrid}>
              {weekdays.map((day) => (
                <View key={day} style={styles.calendarCell}>
                  <Text style={styles.weekdayText}>{day}</Text>
                </View>
              ))}

              {calendarDays.map((day, index) => {
                if (day === null) {
                  return (
                    <View
                      key={`blank-${index}`}
                      style={styles.calendarCell}
                    />
                  );
                }

                const isSelected =
                  selectedDate.getDate() === day &&
                  selectedDate.getMonth() === visibleMonth.getMonth() &&
                  selectedDate.getFullYear() === visibleMonth.getFullYear();

                const today = new Date();

                const isToday =
                  today.getDate() === day &&
                  today.getMonth() === visibleMonth.getMonth() &&
                  today.getFullYear() === visibleMonth.getFullYear();

                return (
                  <TouchableOpacity
                    key={`day-${day}`}
                    style={[
                      styles.calendarCell,
                      styles.dayButton,
                      isSelected && styles.selectedDay,
                      isToday && !isSelected && styles.todayDay,
                    ]}
                    onPress={() => selectDate(day)}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        isSelected && styles.selectedDayText,
                        isToday && !isSelected && styles.todayText,
                      ]}
                    >
                      {day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={styles.todayButton}
              onPress={() => {
                setSelectedDate(new Date());
                setVisibleMonth(new Date());
                setCalendarVisible(false);
              }}
            >
              <Text style={styles.todayButtonText}>Bugünü seç</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  content: {
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 30,
    minHeight: 52,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: NAVY,
  },
  headerSpacer: {
    width: 42,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: NAVY,
  },
  subtitle: {
    color: MUTED,
    fontSize: 14,
    marginTop: 7,
    marginBottom: 25,
  },
  typeContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 25,
  },
  typeButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    padding: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  activeType: {
    backgroundColor: NAVY,
  },
  typeText: {
    color: NAVY,
    fontWeight: '700',
  },
  activeTypeText: {
    color: '#FFFFFF',
  },
  label: {
    color: NAVY,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 9,
    marginTop: 17,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 15,
    fontSize: 15,
    color: NAVY,
  },
  amountContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
  },
  amountInput: {
    flex: 1,
    paddingVertical: 18,
    fontSize: 25,
    fontWeight: '800',
    color: NAVY,
  },
  currencySymbol: {
    fontSize: 22,
    fontWeight: '800',
    color: GOLD,
    marginLeft: 8,
  },
  amountHint: {
    color: MUTED,
    fontSize: 11,
    marginTop: 6,
    textAlign: 'right',
  },
  dateButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: '#F8F4EC',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 13,
  },
  dateTextContainer: {
    flex: 1,
  },
  dateLabel: {
    color: MUTED,
    fontSize: 12,
    marginBottom: 4,
  },
  dateValue: {
    color: NAVY,
    fontSize: 16,
    fontWeight: '800',
  },
  categories: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  categoryButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  activeCategory: {
    backgroundColor: NAVY,
  },
  categoryText: {
    color: NAVY,
    fontSize: 12,
    fontWeight: '600',
  },
  activeCategoryText: {
    color: '#FFFFFF',
  },
  noteInput: {
    height: 90,
    textAlignVertical: 'top',
  },
  saveButton: {
    backgroundColor: NAVY,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    marginTop: 30,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(16, 28, 53, 0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },
  calendarCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  calendarTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: NAVY,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  monthArrow: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: NAVY,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarCell: {
    width: '14.2857%',
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayText: {
    color: MUTED,
    fontSize: 12,
    fontWeight: '700',
  },
  dayButton: {
    borderRadius: 13,
  },
  selectedDay: {
    backgroundColor: NAVY,
  },
  todayDay: {
    borderWidth: 1,
    borderColor: GOLD,
  },
  dayText: {
    color: NAVY,
    fontSize: 14,
    fontWeight: '600',
  },
  selectedDayText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  todayText: {
    color: NAVY,
    fontWeight: '800',
  },
  todayButton: {
    marginTop: 18,
    backgroundColor: '#F8F4EC',
    padding: 14,
    borderRadius: 13,
    alignItems: 'center',
  },
  todayButtonText: {
    color: NAVY,
    fontSize: 14,
    fontWeight: '800',
  },
});
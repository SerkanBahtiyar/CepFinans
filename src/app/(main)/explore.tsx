import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import {
  useCallback,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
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

const COLORS = {
  navy: '#101C35',
  gold: '#C6A15B',
  background: '#F3F5F8',
  muted: '#8993A5',
  white: '#FFFFFF',
  green: '#239B75',
  red: '#D9534F',
  border: '#E8EBF0',
  lightGold: '#FBF5E9',
};

type ChatMessage = {
  id: string;
  question: string;
  answer: string;
};

const QUESTION_CATEGORIES = [
  {
    title: 'Genel',
    icon: 'sparkles' as const,
    questions: [
      'Finansal durumum nasıl?',
      'Net bakiyem ne kadar?',
      'Genel olarak durumumu değerlendir.',
    ],
  },
  {
    title: 'Gelir',
    icon: 'trending-up' as const,
    questions: [
      'Toplam gelirim ne kadar?',
      'Gelir durumum nasıl?',
      'Gelirimi nasıl artırabilirim?',
    ],
  },
  {
    title: 'Gider',
    icon: 'trending-down' as const,
    questions: [
      'Toplam giderim ne kadar?',
      'En çok nereye harcıyorum?',
      'Harcamalarımı nasıl azaltabilirim?',
    ],
  },
  {
    title: 'Bütçe',
    icon: 'wallet-outline' as const,
    questions: [
      'Harcamalarımı nasıl kontrol edebilirim?',
      'Hangi kategoride daha dikkatli olmalıyım?',
      'Bütçemi nasıl planlamalıyım?',
    ],
  },
  {
    title: 'Tasarruf',
    icon: 'leaf-outline' as const,
    questions: [
      'Nasıl tasarruf edebilirim?',
      'Nasıl para biriktirebilirim?',
      'Birikim yapmak için ne önerirsin?',
    ],
  },
];

const formatMoney = (amount: number) =>
  `${amount.toLocaleString('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ₺`;

export default function ExploreScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('Genel');

  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getTransactions();
      setTransactions(data);
    } catch (error) {
      console.log('Finans AI veri yükleme hatası:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const income = transactions
    .filter((item) => item.type === 'income')
    .reduce((total, item) => total + item.amount, 0);

  const expense = transactions
    .filter((item) => item.type === 'expense')
    .reduce((total, item) => total + item.amount, 0);

  const balance = income - expense;

  const expensesByCategory = transactions
    .filter((item) => item.type === 'expense')
    .reduce<Record<string, number>>((result, item) => {
      result[item.category] = (result[item.category] || 0) + item.amount;
      return result;
    }, {});

  const topCategory = Object.entries(expensesByCategory).sort(
    (a, b) => b[1] - a[1]
  )[0];

  const generateAnswer = (text: string) => {
    const normalized = text.toLocaleLowerCase('tr-TR');
    let response = '';

    if (
      normalized.includes('en çok nereye') ||
      normalized.includes('en cok nereye') ||
      normalized.includes('hangi kategori') ||
      normalized.includes('en fazla hangi')
    ) {
      if (topCategory) {
        const percentage =
          expense > 0
            ? ((topCategory[1] / expense) * 100).toFixed(1)
            : '0';

        response = `Kayıtlı harcamalarını incelediğimde en çok harcama yaptığın kategori ${topCategory[0]}. Bu kategoride toplam ${formatMoney(topCategory[1])} harcaman bulunuyor. Bu tutar toplam giderlerinin %${percentage}'ini oluşturuyor. Toplam giderin ise ${formatMoney(expense)}.`;
      } else {
        response =
          'Henüz gider kaydın bulunmuyor. Harcamalarını ekledikçe en çok hangi kategoriye harcadığını analiz edebilirim.';
      }
    } else if (
      normalized.includes('azalt') ||
      normalized.includes('düşür')
    ) {
      response = `Toplam giderlerin ${formatMoney(expense)}. ${
        topCategory
          ? `En yüksek harcama kategorin ${topCategory[0]} ve bu kategoride ${formatMoney(topCategory[1])} harcaman var. Öncelikle bu kategoride gereksiz harcamaları azaltmayı deneyebilirsin.`
          : 'Henüz gider kaydın bulunmuyor.'
      }`;
    } else if (
      normalized.includes('tasarruf') ||
      normalized.includes('biriktir') ||
      normalized.includes('birikim')
    ) {
      response = `Mevcut gelirlerin ${formatMoney(income)}, giderlerin ${formatMoney(expense)}. ${
        balance > 0
          ? `Gelirlerinden ${formatMoney(balance)} fazla paran kalmış. Bu tutarın bir bölümünü düzenli birikime ayırabilirsin. Öncelikle kendine ulaşılabilir bir aylık birikim hedefi belirlemeni öneririm.`
          : 'Giderlerin gelirlerine eşit veya daha yüksek. Öncelikle harcamalarını inceleyerek azaltabileceğin kategorileri belirlemelisin.'
      }`;
    } else if (
      normalized.includes('bütçe') ||
      normalized.includes('kontrol') ||
      normalized.includes('planla') ||
      normalized.includes('dikkatli')
    ) {
      response = `Toplam gelirlerin ${formatMoney(income)}, toplam giderlerin ${formatMoney(expense)}. ${
        topCategory
          ? `Öncelikle ${topCategory[0]} kategorisindeki ${formatMoney(topCategory[1])} harcamana dikkat etmeni öneririm.`
          : 'Henüz yeterli harcama verin bulunmuyor. İşlemlerini kaydettikçe daha anlamlı bir bütçe değerlendirmesi yapabiliriz.'
      } Harcamalarını kategorilere ayırarak aylık limitler belirlemek iyi bir başlangıç olacaktır.`;
    } else if (
      normalized.includes('artır') ||
      normalized.includes('arttir')
    ) {
      response = `Şu an kayıtlı gelirlerin ${formatMoney(income)}. Gelirini artırmak için mevcut becerilerine uygun ek işler, serbest çalışma fırsatları veya mesleki gelişim seçeneklerini değerlendirebilirsin. Gelir artışını gider artışına dönüştürmemeye de dikkat etmelisin.`;
    } else if (
      normalized.includes('gelir') ||
      normalized.includes('kazanç')
    ) {
      response = `Kayıtlı toplam gelirlerin ${formatMoney(income)}. Giderlerin ise ${formatMoney(expense)}. Gelir-gider dengesini düzenli takip etmeni öneririm.`;
    } else if (
      normalized.includes('gider') ||
      normalized.includes('harcama')
    ) {
      response = `Kayıtlı toplam harcamaların ${formatMoney(expense)}. ${
        topCategory
          ? `En yüksek harcama kategorin ${topCategory[0]}. Bu kategoride toplam ${formatMoney(topCategory[1])} harcama yapmışsın.`
          : 'Henüz harcama kategorisi verin bulunmuyor.'
      }`;
    } else if (
      normalized.includes('bakiye') ||
      normalized.includes('durum') ||
      normalized.includes('genel')
    ) {
      response = `Kayıtlı gelir ve giderlerine göre net bakiyen ${formatMoney(balance)}. ${
        balance >= 0
          ? 'Gelirlerin giderlerinden yüksek görünüyor. Bu dengeyi korumaya çalışabilirsin.'
          : 'Giderlerin gelirlerini aşmış. Harcamalarını kontrol etmen faydalı olabilir.'
      }`;
    } else {
      response = `Kayıtlı finansal verilerini incelediğimde toplam gelirin ${formatMoney(income)}, toplam giderin ${formatMoney(expense)} ve net bakiyen ${formatMoney(balance)}. Gelir, gider, bütçe veya tasarruf konularında sana yardımcı olabilirim.`;
    }

    return response;
  };

  const handleAsk = (text: string) => {
    const trimmedText = text.trim();

    if (!trimmedText) {
      return;
    }

    const response = generateAnswer(trimmedText);

    const newMessage: ChatMessage = {
      id: `${Date.now()}-${messages.length}`,
      question: trimmedText,
      answer: response,
    };

    setMessages((previous) => [...previous, newMessage]);
  };

  const selectedQuestions =
    QUESTION_CATEGORIES.find(
      (item) => item.title === selectedCategory
    )?.questions || [];

  const suggestedQuestions = [
    topCategory
      ? `${topCategory[0]} harcamalarımı nasıl azaltabilirim?`
      : 'Nasıl tasarruf edebilirim?',
    balance < 0
      ? 'Giderlerimi nasıl kontrol edebilirim?'
      : 'Nasıl para biriktirebilirim?',
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.headerWrapper}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.logoContainer}>
              <Ionicons name="sparkles" size={23} color={COLORS.gold} />
            </View>

            <View style={styles.headerText}>
              <Text style={styles.headerTitle}>CepFinans AI</Text>
              <Text style={styles.headerSubtitle}>
                Finansal asistanın
              </Text>
            </View>

            <View style={styles.onlineBadge}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineText}>Hazır</Text>
            </View>
          </View>

          <Text style={styles.welcomeTitle}>Merhaba! 👋</Text>
          <Text style={styles.welcomeText}>
            Finansal sorularına birlikte cevap bulalım.
          </Text>
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => {
          if (messages.length > 0) {
            scrollViewRef.current?.scrollToEnd({ animated: true });
          }
        }}
      >
        <View style={styles.summaryCard}>
          <View style={styles.cardTitleRow}>
            <View style={styles.cardIcon}>
              <Ionicons
                name="analytics-outline"
                size={20}
                color={COLORS.gold}
              />
            </View>
            <Text style={styles.cardTitle}>Finansal Özetin</Text>
          </View>

          {loading ? (
            <ActivityIndicator color={COLORS.gold} />
          ) : (
            <>
              <View style={styles.balanceContainer}>
                <Text style={styles.balanceLabel}>Net Bakiye</Text>
                <Text style={styles.balanceValue}>
                  {formatMoney(balance)}
                </Text>
              </View>

              <View style={styles.summaryDivider} />

              <View style={styles.summaryRow}>
                <View style={styles.summaryItem}>
                  <Ionicons
                    name="arrow-down-circle"
                    size={20}
                    color={COLORS.green}
                  />
                  <Text style={styles.summaryLabel}>Gelir</Text>
                  <Text style={styles.incomeValue}>
                    {formatMoney(income)}
                  </Text>
                </View>

                <View style={styles.summaryItem}>
                  <Ionicons
                    name="arrow-up-circle"
                    size={20}
                    color={COLORS.red}
                  />
                  <Text style={styles.summaryLabel}>Gider</Text>
                  <Text style={styles.expenseValue}>
                    {formatMoney(expense)}
                  </Text>
                </View>
              </View>
            </>
          )}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Sana Özel Öneriler</Text>
          <Ionicons name="bulb-outline" size={19} color={COLORS.gold} />
        </View>

        <View style={styles.suggestionsContainer}>
          {suggestedQuestions.map((item, index) => (
            <TouchableOpacity
              key={`${item}-${index}`}
              style={styles.suggestionCard}
              onPress={() => handleAsk(item)}
              activeOpacity={0.75}
            >
              <View style={styles.suggestionIcon}>
                <Ionicons
                  name={index === 0 ? 'trending-up-outline' : 'wallet-outline'}
                  size={20}
                  color={COLORS.gold}
                />
              </View>

              <View style={styles.suggestionContent}>
                <Text style={styles.suggestionLabel}>
                  {index === 0 ? 'Harcama önerisi' : 'Finansal öneri'}
                </Text>
                <Text style={styles.suggestionText}>{item}</Text>
              </View>

              <Ionicons
                name="chevron-forward"
                size={18}
                color={COLORS.muted}
              />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Bana Bir Şey Sor</Text>
          <Text style={styles.sectionCaption}>Konu seç</Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryTabs}
        >
          {QUESTION_CATEGORIES.map((category) => {
            const isSelected = selectedCategory === category.title;

            return (
              <TouchableOpacity
                key={category.title}
                style={[
                  styles.categoryTab,
                  isSelected && styles.categoryTabActive,
                ]}
                onPress={() => setSelectedCategory(category.title)}
                activeOpacity={0.75}
              >
                <Ionicons
                  name={category.icon}
                  size={16}
                  color={isSelected ? COLORS.white : COLORS.navy}
                />
                <Text
                  style={[
                    styles.categoryTabText,
                    isSelected && styles.categoryTabTextActive,
                  ]}
                >
                  {category.title}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.questionsContainer}>
          {selectedQuestions.map((item) => (
            <TouchableOpacity
              key={item}
              style={styles.questionButton}
              onPress={() => handleAsk(item)}
              activeOpacity={0.75}
            >
              <View style={styles.questionIcon}>
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={17}
                  color={COLORS.gold}
                />
              </View>

              <Text style={styles.questionText}>{item}</Text>

              <Ionicons
                name="arrow-forward"
                size={17}
                color={COLORS.muted}
              />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.chatSectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Finans AI Sohbeti</Text>
            <Text style={styles.chatSubtitle}>
              Seçtiğin soruların yanıtlarını burada görebilirsin.
            </Text>
          </View>

          {messages.length > 0 && (
            <TouchableOpacity
              onPress={() => setMessages([])}
              activeOpacity={0.7}
              style={styles.clearButton}
            >
              <Ionicons
                name="trash-outline"
                size={15}
                color={COLORS.red}
              />
              <Text style={styles.clearButtonText}>Temizle</Text>
            </TouchableOpacity>
          )}
        </View>

        {messages.length === 0 ? (
          <View style={styles.emptyChat}>
            <View style={styles.emptyChatIcon}>
              <Ionicons
                name="chatbubbles-outline"
                size={29}
                color={COLORS.gold}
              />
            </View>
            <Text style={styles.emptyChatTitle}>
              Sohbet henüz başlamadı
            </Text>
            <Text style={styles.emptyChatText}>
              Yukarıdaki hazır sorulardan birini seç. Yanıtın burada
              görüntülenecek.
            </Text>
          </View>
        ) : (
          <View style={styles.messagesContainer}>
            {messages.map((message) => (
              <View key={message.id} style={styles.messageGroup}>
                <View style={styles.userMessage}>
                  <Text style={styles.userMessageText}>
                    {message.question}
                  </Text>
                </View>

                <View style={styles.aiMessage}>
                  <View style={styles.aiMessageHeader}>
                    <View style={styles.aiMessageIcon}>
                      <Ionicons
                        name="sparkles"
                        size={15}
                        color={COLORS.gold}
                      />
                    </View>
                    <Text style={styles.aiMessageTitle}>
                      CepFinans AI
                    </Text>
                  </View>

                  <Text style={styles.aiMessageText}>
                    {message.answer}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerWrapper: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 5,
  },
  header: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: 23,
    borderRadius: 24,
    elevation: 4,
    shadowColor: COLORS.navy,
    shadowOpacity: 0.13,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
  },
  logoContainer: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#26344E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    marginLeft: 12,
    flex: 1,
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: '#AEB8C9',
    fontSize: 12,
    marginTop: 3,
  },
  onlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#263F42',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 6,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#51C69A',
  },
  onlineText: {
    color: '#8FE0BC',
    fontSize: 11,
    fontWeight: '700',
  },
  welcomeTitle: {
    color: COLORS.white,
    fontSize: 25,
    fontWeight: '800',
    marginTop: 22,
  },
  welcomeText: {
    color: '#B9C3D2',
    fontSize: 13,
    marginTop: 7,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: 18,
    paddingTop: 13,
    paddingBottom: 35,
  },
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 19,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cardIcon: {
    width: 35,
    height: 35,
    borderRadius: 11,
    backgroundColor: COLORS.lightGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: '800',
  },
  balanceContainer: {
    marginTop: 21,
  },
  balanceLabel: {
    color: COLORS.muted,
    fontSize: 12,
  },
  balanceValue: {
    color: COLORS.navy,
    fontSize: 27,
    fontWeight: '800',
    marginTop: 5,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 18,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 20,
  },
  summaryItem: {
    flex: 1,
    gap: 5,
  },
  summaryLabel: {
    color: COLORS.muted,
    fontSize: 12,
  },
  incomeValue: {
    color: COLORS.green,
    fontSize: 15,
    fontWeight: '800',
  },
  expenseValue: {
    color: COLORS.red,
    fontSize: 15,
    fontWeight: '800',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 25,
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 16,
    fontWeight: '800',
  },
  sectionCaption: {
    color: COLORS.muted,
    fontSize: 11,
  },
  suggestionsContainer: {
    gap: 10,
  },
  suggestionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  suggestionIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: COLORS.lightGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionContent: {
    flex: 1,
    gap: 4,
  },
  suggestionLabel: {
    color: COLORS.muted,
    fontSize: 10,
    fontWeight: '600',
  },
  suggestionText: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '700',
  },
  categoryTabs: {
    gap: 9,
    paddingBottom: 4,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryTabActive: {
    backgroundColor: COLORS.navy,
    borderColor: COLORS.navy,
  },
  categoryTabText: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '700',
  },
  categoryTabTextActive: {
    color: COLORS.white,
  },
  questionsContainer: {
    gap: 9,
    marginTop: 12,
  },
  questionButton: {
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  questionIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: COLORS.lightGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questionText: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '600',
  },
  chatSectionHeader: {
    marginTop: 28,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chatSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
    marginTop: 5,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    padding: 8,
  },
  clearButtonText: {
    color: COLORS.red,
    fontSize: 11,
    fontWeight: '700',
  },
  emptyChat: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyChatIcon: {
    width: 58,
    height: 58,
    borderRadius: 19,
    backgroundColor: COLORS.lightGold,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 13,
  },
  emptyChatTitle: {
    color: COLORS.navy,
    fontSize: 14,
    fontWeight: '800',
  },
  emptyChatText: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 7,
  },
  messagesContainer: {
    gap: 18,
  },
  messageGroup: {
    gap: 10,
  },
  userMessage: {
    alignSelf: 'flex-end',
    maxWidth: '88%',
    backgroundColor: COLORS.navy,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 17,
    borderBottomRightRadius: 5,
  },
  userMessageText: {
    color: COLORS.white,
    fontSize: 12,
    lineHeight: 19,
  },
  aiMessage: {
    alignSelf: 'flex-start',
    width: '100%',
    backgroundColor: COLORS.white,
    padding: 15,
    borderRadius: 17,
    borderTopLeftRadius: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  aiMessageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  aiMessageIcon: {
    width: 27,
    height: 27,
    borderRadius: 9,
    backgroundColor: COLORS.lightGold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiMessageTitle: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '800',
  },
  aiMessageText: {
    color: '#596579',
    fontSize: 12,
    lineHeight: 20,
  },
});
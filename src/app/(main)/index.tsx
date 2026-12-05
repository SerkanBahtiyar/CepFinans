import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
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
  getUnreadNotificationCount,
  syncBudgetNotifications,
  type Transaction,
} from '@/database/database';

import { supabase } from '@/lib/supabase';

const NAVY = '#101C35';
const GOLD = '#C6A15B';
const BG = '#F3F5F8';

const formatMoney = (amount: number) =>
  new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
  }).format(amount);

const menuItems = [
  { label: 'Ana Sayfa', icon: 'home-outline' as const, route: 'home' },
  { label: 'İşlemler', icon: 'receipt-outline' as const, route: 'transactions' },
  { label: 'Yeni İşlem Ekle', icon: 'add-circle-outline' as const, route: 'add' },
  { label: 'Analiz', icon: 'stats-chart-outline' as const, route: 'analysis' },
  { label: 'Bütçelerim', icon: 'wallet-outline' as const, route: 'budget' },
  { label: 'Finans AI', icon: 'sparkles-outline' as const, route: 'ai' },
];

export default function HomeScreen() {
  const [menuVisible, setMenuVisible] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [notificationCount, setNotificationCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [userName, setUserName] = useState('Kullanıcı');

  useFocusEffect(
    useCallback(() => {
      let active = true;

      const loadHomeData = async () => {
        try {
          const now = new Date();
          const currentMonth = `${now.getFullYear()}-${String(
            now.getMonth() + 1
          ).padStart(2, '0')}`;

          const [transactionData] = await Promise.all([
            getTransactions(),
            syncBudgetNotifications(currentMonth),
          ]);

          const count = await getUnreadNotificationCount();

          const {
            data: { session },
          } = await supabase.auth.getSession();

          const fullName = session?.user.user_metadata?.full_name;

          const displayName =
            typeof fullName === 'string' && fullName.trim()
              ? fullName.trim()
              : session?.user.email?.split('@')[0] || 'Kullanıcı';

          if (active) {
            setTransactions(transactionData);
            setNotificationCount(count);
            setUserName(displayName);
          }
        } catch (error) {
          console.error('Ana sayfa verileri yüklenemedi:', error);
        } finally {
          if (active) setLoading(false);
        }
      };

      loadHomeData();

      return () => {
        active = false;
      };
    }, [])
  );

  const totalIncome = transactions
    .filter((item) => item.type === 'income')
    .reduce((total, item) => total + item.amount, 0);

  const totalExpense = transactions
    .filter((item) => item.type === 'expense')
    .reduce((total, item) => total + item.amount, 0);

  const balance = totalIncome - totalExpense;

  const openTransaction = (type: 'income' | 'expense') => {
    router.push({
      pathname: '/(main)/add-transaction',
      params: { type },
    });
  };

  const handleMenuNavigation = (route: string) => {
    setMenuVisible(false);

    if (route === 'home') {
      router.replace('/(main)');
    } else if (route === 'transactions') {
      router.push('/(main)/transactions');
    } else if (route === 'add') {
      router.push('/(main)/add-transaction');
    } else if (route === 'analysis') {
      router.push('/(main)/analysis');
    } else if (route === 'budget') {
      router.push('/(main)/budgets');
    } else if (route === 'ai') {
      router.push('/(main)/explore');
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Çıkış Yap',
      'Hesabından çıkış yapmak istediğine emin misin?',
      [
        {
          text: 'Vazgeç',
          style: 'cancel',
        },
        {
          text: 'Çıkış Yap',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoggingOut(true);

              const { error } = await supabase.auth.signOut({
                scope: 'local',
              });

              if (error) {
                throw error;
              }

              setMenuVisible(false);
            } catch (error) {
              console.error('Çıkış yapılamadı:', error);

              Alert.alert(
                'Çıkış yapılamadı',
                'Oturum kapatılırken bir hata oluştu. Lütfen tekrar dene.'
              );
            } finally {
              setLoggingOut(false);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        statusBarTranslucent={false}
        onRequestClose={() => setMenuVisible(false)}
      >
        <View style={styles.modalContainer}>
          <Pressable
            style={styles.overlay}
            onPress={() => setMenuVisible(false)}
          />

          <View style={styles.drawer}>
            <View style={styles.drawerHeader}>
              <View style={styles.brandRow}>
                <View style={styles.brandIcon}>
                  <Ionicons name="wallet" size={25} color={GOLD} />
                </View>
                <View>
                  <Text style={styles.brandName}>CepFinans</Text>
                  <Text style={styles.brandSubtitle}>
                    AKILLI FİNANS YÖNETİMİ
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setMenuVisible(false)}
              >
                <Ionicons name="close" size={23} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.profileCard}>
              <View style={styles.avatar}>
                <Ionicons name="person-outline" size={25} color={GOLD} />
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>{userName}</Text>
                <Text style={styles.profileSubtitle}>
                  Finansal kontrol paneli
                </Text>
              </View>
              <Ionicons name="shield-checkmark" size={20} color={GOLD} />
            </View>

            <Text style={styles.menuSectionTitle}>MENÜ</Text>

            <View style={styles.menuList}>
              {menuItems.map((item, index) => (
                <TouchableOpacity
                  key={item.route}
                  style={[
                    styles.menuItem,
                    item.route === 'home' && styles.activeMenuItem,
                    index === 3 && styles.menuItemSeparated,
                  ]}
                  onPress={() => handleMenuNavigation(item.route)}
                  activeOpacity={0.75}
                >
                  <View
                    style={[
                      styles.menuItemIcon,
                      item.route === 'home' && styles.activeMenuIcon,
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={21}
                      color={item.route === 'home' ? GOLD : '#B9C2D2'}
                    />
                  </View>

                  <Text
                    style={[
                      styles.menuItemText,
                      item.route === 'home' && styles.activeMenuText,
                    ]}
                  >
                    {item.label}
                  </Text>

                  {item.route === 'home' && (
                    <View style={styles.activeIndicator} />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.drawerFooter}>
              <TouchableOpacity
                style={styles.logoutButton}
                onPress={handleLogout}
                disabled={loggingOut}
                activeOpacity={0.75}
              >
                <Ionicons
                  name="log-out-outline"
                  size={21}
                  color="#E17B7B"
                />
                <Text style={styles.logoutText}>
                  {loggingOut ? 'Çıkış yapılıyor...' : 'Çıkış Yap'}
                </Text>
              </TouchableOpacity>

              <View style={styles.footerLine} />

              <View style={styles.footerBrand}>
                <Ionicons
                  name="lock-closed-outline"
                  size={14}
                  color={GOLD}
                />
                
              </View>
            
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => setMenuVisible(true)}
            activeOpacity={0.7}
          >
            <Ionicons name="menu-outline" size={27} color={NAVY} />
          </TouchableOpacity>

          <Text style={styles.logo}>
  Cep<Text style={styles.logoGold}>Finans</Text>
</Text>

          <TouchableOpacity
            style={styles.headerButton}
            onPress={() => router.push('/(main)/notifications')}
            activeOpacity={0.7}
          >
            <Ionicons name="notifications-outline" size={24} color={NAVY} />

            {notificationCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {notificationCount > 99 ? '99+' : notificationCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.welcome}>
          <Text style={styles.muted}>KİŞİSEL FİNANS YÖNETİMİ</Text>
          <Text style={styles.heading}>Hoş geldin, {userName}!</Text>
          <Text style={styles.description}>
            Finansal durumunu yönet.
          </Text>
        </View>

        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>TOPLAM BAKİYE</Text>
          <Text style={styles.balance}>{formatMoney(balance)}</Text>

          <View style={styles.cardFooter}>
            <Ionicons name="trending-up" size={18} color={GOLD} />
            <Text style={styles.cardFooterText}>
              Gelir ve giderlerinin güncel durumu
            </Text>
          </View>
        </View>

        <View style={styles.stats}>
          <View style={styles.statCard}>
            <Ionicons
              name="arrow-down-circle-outline"
              size={27}
              color="#269B70"
            />
            <Text style={styles.statLabel}>Toplam Gelir</Text>
            <Text style={styles.incomeValue}>
              {formatMoney(totalIncome)}
            </Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons
              name="arrow-up-circle-outline"
              size={27}
              color="#D45D5D"
            />
            <Text style={styles.statLabel}>Toplam Gider</Text>
            <Text style={styles.expenseValue}>
              {formatMoney(totalExpense)}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Hızlı İşlemler</Text>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => openTransaction('income')}
          >
            <Ionicons name="add-circle-outline" size={30} color={GOLD} />
            <Text style={styles.actionText}>Gelir Ekle</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => openTransaction('expense')}
          >
            <Ionicons name="remove-circle-outline" size={30} color={GOLD} />
            <Text style={styles.actionText}>Gider Ekle</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.aiCard}
          onPress={() => router.push('/(main)/explore')}
        >
          <View style={styles.aiIcon}>
            <Ionicons name="sparkles" size={25} color={GOLD} />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.aiTitle}>CepFinans AI</Text>
            <Text style={styles.aiDescription}>
              Finansal durumunu yapay zekâ ile analiz et.
            </Text>
          </View>

          <Ionicons name="chevron-forward" size={22} color={GOLD} />
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Son İşlemler</Text>

        {loading ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyDescription}>
              İşlemler yükleniyor...
            </Text>
          </View>
        ) : transactions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="receipt-outline" size={35} color="#8993A5" />
            <Text style={styles.emptyTitle}>
              Henüz işlem bulunmuyor
            </Text>
            <Text style={styles.emptyDescription}>
              İlk gelir veya gider kaydını oluşturarak başlayabilirsin.
            </Text>
          </View>
        ) : (
          <View style={styles.transactionList}>
            {transactions.slice(0, 5).map((item) => (
              <View key={item.id} style={styles.transactionItem}>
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
                    size={21}
                    color={item.type === 'income' ? '#269B70' : '#D45D5D'}
                  />
                </View>

                <View style={styles.transactionInfo}>
                  <Text style={styles.transactionTitle}>
                    {item.title}
                  </Text>
                  <Text style={styles.transactionCategory}>
                    {item.category} ·{' '}
                    {new Date(item.date).toLocaleDateString('tr-TR')}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.transactionAmount,
                    item.type === 'income'
                      ? styles.incomeValue
                      : styles.expenseValue,
                  ]}
                >
                  {item.type === 'income' ? '+' : '-'}
                  {formatMoney(item.amount)}
                </Text>
              </View>
            ))}
          </View>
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
  header: {
    minHeight: 75,
    paddingTop: 8,
    paddingBottom: 8,
    paddingHorizontal: 22,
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
  notificationBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    minWidth: 19,
    height: 19,
    paddingHorizontal: 4,
    borderRadius: 10,
    backgroundColor: '#D45D5D',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  logo: {
    fontSize: 27,
  fontWeight: '800',
  letterSpacing: 0.8,
  color: '#101C35',
  },
  modalContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(5, 12, 27, 0.62)',
  },
  drawer: {
    width: '84%',
    maxWidth: 340,
    height: '100%',
    backgroundColor: NAVY,
    paddingTop: 15,
    paddingHorizontal: 21,
    paddingBottom: 28,
    borderTopRightRadius: 25,
    borderBottomRightRadius: 25,
    justifyContent: 'flex-start',
  },
  drawerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
    marginBottom: 25,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: '#26344D',
    borderWidth: 1,
    borderColor: '#45516A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    color: '#FFFFFF',
    fontSize: 21,
    fontWeight: '800',
  },
  brandSubtitle: {
    color: GOLD,
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 1.3,
    marginTop: 4,
  },
  closeButton: {
    width: 37,
    height: 37,
    borderRadius: 12,
    backgroundColor: '#26344D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C2B45',
    borderRadius: 17,
    padding: 14,
    borderWidth: 1,
    borderColor: '#34435D',
    marginBottom: 32,
    gap: 12,
  },
  avatar: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#34435D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  profileSubtitle: {
    color: '#AAB5C7',
    fontSize: 10,
    marginTop: 5,
  },
  menuSectionTitle: {
    color: '#8D9AB0',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.8,
    marginBottom: 12,
    marginLeft: 5,
  },
  menuList: {
    gap: 7,
  },
  menuItem: {
    minHeight: 53,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    borderRadius: 13,
    gap: 13,
  },
  activeMenuItem: {
    backgroundColor: '#26344D',
    borderWidth: 1,
    borderColor: '#45516A',
  },
  menuItemSeparated: {
    marginTop: 0,
  },
  menuItemIcon: {
    width: 35,
    height: 35,
    borderRadius: 11,
    backgroundColor: '#1C2B45',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeMenuIcon: {
    backgroundColor: '#3A3C40',
  },
  menuItemText: {
    color: '#D1D8E3',
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  activeMenuText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  activeIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: GOLD,
  },
  drawerFooter: {
    marginTop: 'auto',
  },
  logoutButton: {
    minHeight: 49,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#2B2632',
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#59404A',
    marginBottom: 20,
  },
  logoutText: {
    color: '#E17B7B',
    fontSize: 13,
    fontWeight: '800',
  },
  footerLine: {
    height: 1,
    backgroundColor: '#34435D',
    marginBottom: 18,
  },
  footerBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  footerText: {
    color: '#C4CADA',
    fontSize: 11,
  },
  versionText: {
    color: '#77859D',
    fontSize: 9,
    textAlign: 'center',
    marginTop: 13,
    letterSpacing: 1.5,
  },
  welcome: {
    paddingHorizontal: 22,
    paddingVertical: 20,
  },
  muted: {
    color: GOLD,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  heading: {
    color: NAVY,
    fontSize: 28,
    fontWeight: '800',
    marginTop: 8,
  },
  description: {
    color: '#8993A5',
    marginTop: 5,
    fontSize: 14,
  },
  balanceCard: {
    marginHorizontal: 20,
    backgroundColor: NAVY,
    borderRadius: 20,
    padding: 24,
    marginBottom: 18,
  },
  balanceLabel: {
    color: '#C4CADA',
    fontSize: 12,
    letterSpacing: 1.5,
  },
  balance: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    marginTop: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    gap: 8,
  },
  cardFooterText: {
    color: '#D5D9E1',
    fontSize: 12,
  },
  stats: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 17,
    gap: 8,
  },
  statLabel: {
    color: '#8993A5',
    fontSize: 12,
  },
  incomeValue: {
    color: '#269B70',
    fontSize: 15,
    fontWeight: '800',
  },
  expenseValue: {
    color: '#D45D5D',
    fontSize: 15,
    fontWeight: '800',
  },
  sectionTitle: {
    color: NAVY,
    fontSize: 18,
    fontWeight: '800',
    marginHorizontal: 22,
    marginTop: 26,
    marginBottom: 14,
  },
  actions: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 12,
  },
  actionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    padding: 18,
    alignItems: 'center',
    gap: 10,
  },
  actionText: {
    color: NAVY,
    fontSize: 14,
    fontWeight: '700',
  },
  aiCard: {
    marginHorizontal: 20,
    marginTop: 22,
    backgroundColor: NAVY,
    borderRadius: 17,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  aiIcon: {
    width: 45,
    height: 45,
    borderRadius: 13,
    backgroundColor: '#26344D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  aiDescription: {
    color: '#C4CADA',
    fontSize: 11,
    marginTop: 5,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 30,
    borderRadius: 16,
    padding: 25,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    color: NAVY,
    fontWeight: '700',
    fontSize: 15,
  },
  emptyDescription: {
    color: '#8993A5',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
  },
  transactionList: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 30,
    borderRadius: 16,
    paddingHorizontal: 15,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: BG,
    gap: 12,
  },
  transactionIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  incomeIcon: {
    backgroundColor: '#E8F6F0',
  },
  expenseIcon: {
    backgroundColor: '#FCEEEE',
  },
  transactionInfo: {
    flex: 1,
  },
  transactionTitle: {
    color: NAVY,
    fontSize: 14,
    fontWeight: '700',
  },
  transactionCategory: {
    color: '#8993A5',
    fontSize: 11,
    marginTop: 5,
  },
  transactionAmount: {
    fontSize: 13,
    fontWeight: '800',
  },
  logoGold: {
  color: '#C6A15B',
  fontWeight: '800',
},
});
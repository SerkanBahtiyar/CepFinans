import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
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
    getBudgetNotifications,
    markBudgetNotificationsRead,
    syncBudgetNotifications,
    type BudgetNotification,
} from '@/database/database';

const NAVY = '#101C35';
const GOLD = '#C6A15B';
const BG = '#F3F5F8';

const formatDate = (date: string) => {
  if (!date) return '';

  // SQLite CURRENT_TIMESTAMP değerini UTC olarak yorumla.
  const utcDate = new Date(
    date.includes('T')
      ? date.endsWith('Z')
        ? date
        : `${date}Z`
      : `${date.replace(' ', 'T')}Z`
  );

  if (Number.isNaN(utcDate.getTime())) {
    return date;
  }

  return utcDate.toLocaleString('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  });
};

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<BudgetNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);

      const now = new Date();
      const month = `${now.getFullYear()}-${String(
        now.getMonth() + 1
      ).padStart(2, '0')}`;

      await syncBudgetNotifications(month);

      const data = await getBudgetNotifications();
      setNotifications(data);

      await markBudgetNotificationsRead();

      setNotifications(
        data.map((item) => ({
          ...item,
          is_read: 1,
        }))
      );
    } catch (error) {
      console.error('Bildirimler yüklenemedi:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications])
  );

  const getNotificationStyle = (threshold: number) => {
    if (threshold >= 100) {
      return {
        background: '#FCEEEE',
        color: '#D45D5D',
        icon: 'alert-circle-outline' as const,
        title: 'Bütçe aşıldı',
      };
    }

    if (threshold >= 90) {
      return {
        background: '#FFF2E5',
        color: '#D98B36',
        icon: 'warning-outline' as const,
        title: 'Kritik seviye',
      };
    }

    return {
      background: '#FFF8E8',
      color: GOLD,
      icon: 'notifications-outline' as const,
      title: 'Bütçe uyarısı',
    };
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={23} color={NAVY} />
        </TouchableOpacity>

        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>Bildirimler</Text>
          <Text style={styles.headerSubtitle}>
            Bütçe durumunu buradan takip et
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Ionicons name="notifications" size={22} color={GOLD} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.summaryCard}>
          <View style={styles.summaryIcon}>
            <Ionicons name="shield-checkmark-outline" size={25} color={GOLD} />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.summaryTitle}>Finansal bildirimlerin</Text>
            <Text style={styles.summaryDescription}>
              Bütçe limitlerine ulaştığında burada bilgilendirilirsin.
            </Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Tüm Bildirimler</Text>
          <Text style={styles.notificationCount}>
            {notifications.length} bildirim
          </Text>
        </View>

        {loading ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator size="large" color={GOLD} />
            <Text style={styles.emptyDescription}>
              Bildirimler yükleniyor...
            </Text>
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <Ionicons
                name="notifications-off-outline"
                size={35}
                color="#8993A5"
              />
            </View>
            <Text style={styles.emptyTitle}>Henüz bildirim yok</Text>
            <Text style={styles.emptyDescription}>
              Bütçe limitlerine ulaştığında bildirimlerin burada görünecek.
            </Text>
          </View>
        ) : (
          notifications.map((item) => {
            const appearance = getNotificationStyle(item.threshold);

            return (
              <View key={item.id} style={styles.notificationCard}>
                <View
                  style={[
                    styles.notificationIcon,
                    { backgroundColor: appearance.background },
                  ]}
                >
                  <Ionicons
                    name={appearance.icon}
                    size={23}
                    color={appearance.color}
                  />
                </View>

                <View style={styles.notificationInfo}>
                  <View style={styles.notificationTitleRow}>
                    <Text style={styles.notificationTitle}>
                      {appearance.title}
                    </Text>
                    <Text style={styles.threshold}>
                      %{item.threshold}
                    </Text>
                  </View>

                  <Text style={styles.message}>{item.message}</Text>

                  <Text style={styles.date}>
                    {formatDate(item.created_at)}
                  </Text>
                </View>
              </View>
            );
          })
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
    minHeight: 76,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  backButton: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    color: NAVY,
    fontSize: 21,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: '#8993A5',
    fontSize: 11,
    marginTop: 4,
  },
  headerIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: NAVY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 20,
    paddingBottom: 35,
  },
  summaryCard: {
    backgroundColor: NAVY,
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  summaryIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#26344D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  summaryDescription: {
    color: '#C4CADA',
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 27,
    marginBottom: 14,
  },
  sectionTitle: {
    color: NAVY,
    fontSize: 17,
    fontWeight: '800',
  },
  notificationCount: {
    color: '#8993A5',
    fontSize: 12,
  },
  notificationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 13,
  },
  notificationIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationInfo: {
    flex: 1,
  },
  notificationTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  notificationTitle: {
    color: NAVY,
    fontSize: 13,
    fontWeight: '800',
  },
  threshold: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '800',
  },
  message: {
    color: '#596579',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7,
  },
  date: {
    color: '#8993A5',
    fontSize: 10,
    marginTop: 9,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 17,
    padding: 30,
    alignItems: 'center',
    gap: 12,
  },
  emptyIcon: {
    width: 65,
    height: 65,
    borderRadius: 22,
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    color: NAVY,
    fontSize: 15,
    fontWeight: '800',
  },
  emptyDescription: {
    color: '#8993A5',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 19,
  },
});
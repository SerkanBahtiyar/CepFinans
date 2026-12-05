import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
} from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';

import { initDatabase } from '@/database/database';
import { AuthProvider, useAuth } from '@/lib/auth-context';

function RootNavigator() {
  const colorScheme = useColorScheme();
  const { session, loading } = useAuth();

  const [databaseReady, setDatabaseReady] = useState(false);
  const [databaseError, setDatabaseError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    initDatabase()
      .then(() => {
        if (mounted) {
          setDatabaseReady(true);
        }
      })
      .catch((error) => {
        console.error('Veritabanı başlatma hatası:', error);

        if (mounted) {
          setDatabaseError(
            error instanceof Error
              ? error.message
              : 'Bilinmeyen veritabanı hatası'
          );
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  if (databaseError) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorTitle}>
          Veritabanı başlatılamadı
        </Text>

        <Text style={styles.errorText}>
          {databaseError}
        </Text>
      </View>
    );
  }

  if (loading || !databaseReady) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#C6A15B" />

        <Text style={styles.loadingTitle}>
          CepFinans
        </Text>

        <Text style={styles.loadingText}>
          Oturum: {loading ? 'Yükleniyor' : 'Hazır'}
        </Text>

        <Text style={styles.loadingText}>
          Veritabanı: {databaseReady ? 'Hazır' : 'Yükleniyor'}
        </Text>
      </View>
    );
  }

  return (
    <ThemeProvider
      value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}
    >
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="reset-password" />

        <Stack.Protected guard={!session}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>

        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(main)" />
        </Stack.Protected>
      </Stack>

      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F5F8',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#101C35',
    marginTop: 20,
    marginBottom: 16,
  },
  loadingText: {
    fontSize: 15,
    color: '#8993A5',
    marginTop: 8,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#101C35',
    marginBottom: 12,
  },
  errorText: {
    fontSize: 14,
    color: '#D64545',
    textAlign: 'center',
  },
});
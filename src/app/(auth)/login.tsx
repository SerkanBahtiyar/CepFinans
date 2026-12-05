import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const NAVY = '#101C35';
const GOLD = '#C6A15B';
const MUTED = '#8993A5';
const WHITE = '#FFFFFF';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Eksik bilgi', 'E-posta ve şifre alanlarını doldur.');
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        Alert.alert('Giriş başarısız', error.message);
        return;
      }
    } catch {
      Alert.alert(
        'Bağlantı hatası',
        'Sunucuya bağlanırken bir sorun oluştu. İnternet bağlantını kontrol et.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.logoContainer}>
            <View style={styles.logo}>
              <Ionicons name="wallet-outline" size={34} color={GOLD} />
            </View>
            <Text style={styles.brand}>CepFinans</Text>
            <Text style={styles.subtitle}>
              Finansal hayatın kontrol altında.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.heading}>Hoş geldin</Text>
            <Text style={styles.description}>
              Hesabına giriş yaparak devam et.
            </Text>

            <Text style={styles.label}>E-posta adresi</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="mail-outline" size={20} color={MUTED} />
              <TextInput
                style={styles.input}
                placeholder="ornek@mail.com"
                placeholderTextColor={MUTED}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
                returnKeyType="next"
              />
            </View>

            <Text style={styles.label}>Şifre</Text>
            <View style={styles.inputContainer}>
              <Ionicons name="lock-closed-outline" size={20} color={MUTED} />
              <TextInput
                style={styles.input}
                placeholder="Şifren"
                placeholderTextColor={MUTED}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                editable={!isLoading}
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
              <Pressable
                onPress={() => setShowPassword(!showPassword)}
                disabled={isLoading}
                hitSlop={10}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={MUTED}
                />
              </Pressable>
            </View>

            <Link
              href="/(auth)/forgot-password"
              style={styles.forgot}
            >
              Şifremi unuttum
            </Link>

            <Pressable
              style={[styles.loginButton, isLoading && styles.disabledButton]}
              onPress={handleLogin}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={NAVY} />
              ) : (
                <>
                  <Text style={styles.loginButtonText}>Giriş Yap</Text>
                  <Ionicons name="arrow-forward" size={19} color={NAVY} />
                </>
              )}
            </Pressable>

            <View style={styles.registerRow}>
              <Text style={styles.registerText}>
                Henüz hesabın yok mu?
              </Text>
              <Link
                href="/(auth)/register"
                style={styles.registerLink}
              >
                Kayıt Ol
              </Link>
            </View>
          </View>

          <Text style={styles.footer}>
            CepFinans · Kişisel finans yönetimi
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NAVY,
  },
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 26,
    paddingVertical: 30,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 42,
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: '#1D2B46',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#34435B',
  },
  brand: {
    fontSize: 29,
    fontWeight: '800',
    color: WHITE,
    letterSpacing: 0.5,
  },
  subtitle: {
    color: MUTED,
    fontSize: 13,
    marginTop: 7,
  },
  form: {
    backgroundColor: '#192640',
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: '#2B3A53',
  },
  heading: {
    color: WHITE,
    fontSize: 25,
    fontWeight: '700',
  },
  description: {
    color: MUTED,
    fontSize: 13,
    marginTop: 7,
    marginBottom: 27,
  },
  label: {
    color: '#DCE2EC',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 9,
    marginTop: 15,
  },
  inputContainer: {
    height: 54,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: '#34435B',
    backgroundColor: '#111E35',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 11,
  },
  input: {
    flex: 1,
    color: WHITE,
    fontSize: 14,
    height: '100%',
  },
  forgot: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '600',
    alignSelf: 'flex-end',
    marginTop: 15,
  },
  loginButton: {
    height: 54,
    backgroundColor: GOLD,
    borderRadius: 13,
    marginTop: 27,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  disabledButton: {
    opacity: 0.7,
  },
  loginButtonText: {
    color: NAVY,
    fontSize: 15,
    fontWeight: '800',
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    gap: 6,
  },
  registerText: {
    color: MUTED,
    fontSize: 12,
  },
  registerLink: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    color: '#657187',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 28,
  },
});
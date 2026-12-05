import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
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

// Expo Go için gerçek yönlendirme adresini oluşturur.
const getEmailRedirectUrl = () => {
  const hostUri = Constants.expoConfig?.hostUri;

  if (!hostUri) {
    throw new Error('Expo Go sunucu adresi alınamadı.');
  }

  return `exp://${hostUri}/--/login`;
};

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);

  const handleRegister = async () => {
    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      Alert.alert('Eksik bilgi', 'Lütfen tüm alanları doldur.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Geçersiz şifre', 'Şifren en az 6 karakter olmalı.');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Şifreler eşleşmiyor', 'Girdiğin şifreleri kontrol et.');
      return;
    }

    setIsLoading(true);

    try {
      const emailRedirectTo = getEmailRedirectUrl();

      console.log('Kayıt yönlendirme adresi:', emailRedirectTo);

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo,
          data: {
            full_name: name.trim(),
          },
        },
      });

      if (error) {
        Alert.alert('Kayıt başarısız', error.message);
        return;
      }

      if (data.session) {
        Alert.alert(
          'Kayıt başarılı',
          'Hesabın oluşturuldu. CepFinans uygulamasına hoş geldin.'
        );
      } else {
        Alert.alert(
          'E-posta doğrulaması gerekli',
          'Hesabın oluşturuldu. E-posta adresine gönderilen doğrulama bağlantısına tıklayarak hesabını etkinleştirebilirsin.'
        );
      }
    } catch (error) {
      console.log('Kayıt hatası:', error);

      Alert.alert(
        'Bağlantı hatası',
        'Kayıt sırasında bir sorun oluştu. İnternet bağlantını kontrol et.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendEmail = async () => {
    if (!email.trim()) {
      Alert.alert(
        'E-posta gerekli',
        'Lütfen önce e-posta adresini gir.'
      );
      return;
    }

    setIsResending(true);

    try {
      const emailRedirectTo = getEmailRedirectUrl();

      console.log('Tekrar gönderim yönlendirme adresi:', emailRedirectTo);

      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim(),
        options: {
          emailRedirectTo,
        },
      });

      if (error) {
        Alert.alert('Gönderilemedi', error.message);
        return;
      }

      Alert.alert(
        'E-posta gönderildi',
        'Yeni doğrulama bağlantısını e-posta kutunu kontrol ederek açabilirsin.'
      );
    } catch (error) {
      console.log('E-posta gönderme hatası:', error);

      Alert.alert(
        'Bağlantı hatası',
        'E-posta gönderilirken bir sorun oluştu.'
      );
    } finally {
      setIsResending(false);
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
              <Ionicons name="wallet-outline" size={32} color={GOLD} />
            </View>

            <Text style={styles.brand}>CepFinans</Text>

            <Text style={styles.subtitle}>
              Finansal yolculuğuna başla.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.heading}>Hesap Oluştur</Text>

            <Text style={styles.description}>
              Kişisel finanslarını tek yerden yönet.
            </Text>

            <Text style={styles.label}>Ad Soyad</Text>

            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={20} color={MUTED} />

              <TextInput
                style={styles.input}
                placeholder="Adın ve soyadın"
                placeholderTextColor={MUTED}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                editable={!isLoading && !isResending}
                returnKeyType="next"
              />
            </View>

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
                editable={!isLoading && !isResending}
                returnKeyType="next"
              />
            </View>

            <Text style={styles.label}>Şifre</Text>

            <View style={styles.inputContainer}>
              <Ionicons
                name="lock-closed-outline"
                size={20}
                color={MUTED}
              />

              <TextInput
                style={styles.input}
                placeholder="En az 6 karakter"
                placeholderTextColor={MUTED}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                editable={!isLoading && !isResending}
                returnKeyType="next"
              />

              <Pressable
                onPress={() => setShowPassword(!showPassword)}
                disabled={isLoading || isResending}
                hitSlop={10}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={MUTED}
                />
              </Pressable>
            </View>

            <Text style={styles.label}>Şifre Tekrar</Text>

            <View style={styles.inputContainer}>
              <Ionicons
                name="shield-checkmark-outline"
                size={20}
                color={MUTED}
              />

              <TextInput
                style={styles.input}
                placeholder="Şifreni tekrar gir"
                placeholderTextColor={MUTED}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                editable={!isLoading && !isResending}
                returnKeyType="done"
                onSubmitEditing={handleRegister}
              />
            </View>

            <Pressable
              style={[
                styles.registerButton,
                isLoading && styles.disabledButton,
              ]}
              onPress={handleRegister}
              disabled={isLoading || isResending}
            >
              {isLoading ? (
                <ActivityIndicator color={NAVY} />
              ) : (
                <>
                  <Text style={styles.registerButtonText}>
                    Hesap Oluştur
                  </Text>

                  <Ionicons
                    name="arrow-forward"
                    size={19}
                    color={NAVY}
                  />
                </>
              )}
            </Pressable>

            <Pressable
              style={styles.resendButton}
              onPress={handleResendEmail}
              disabled={isLoading || isResending}
            >
              {isResending ? (
                <ActivityIndicator color={GOLD} />
              ) : (
                <Text style={styles.resendText}>
                  Doğrulama E-postasını Tekrar Gönder
                </Text>
              )}
            </Pressable>

            <View style={styles.loginRow}>
              <Text style={styles.loginText}>
                Zaten hesabın var mı?
              </Text>

              <Link href="/(auth)/login" style={styles.loginLink}>
                Giriş Yap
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
    paddingVertical: 35,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  logo: {
    width: 65,
    height: 65,
    borderRadius: 22,
    backgroundColor: '#1D2B46',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#34435B',
  },
  brand: {
    fontSize: 27,
    fontWeight: '800',
    color: WHITE,
  },
  subtitle: {
    color: MUTED,
    fontSize: 13,
    marginTop: 6,
  },
  form: {
    backgroundColor: '#192640',
    borderRadius: 24,
    padding: 23,
    borderWidth: 1,
    borderColor: '#2B3A53',
  },
  heading: {
    color: WHITE,
    fontSize: 24,
    fontWeight: '700',
  },
  description: {
    color: MUTED,
    fontSize: 13,
    marginTop: 7,
    marginBottom: 18,
  },
  label: {
    color: '#DCE2EC',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 13,
  },
  inputContainer: {
    height: 52,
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
  registerButton: {
    height: 54,
    backgroundColor: GOLD,
    borderRadius: 13,
    marginTop: 25,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  disabledButton: {
    opacity: 0.7,
  },
  registerButtonText: {
    color: NAVY,
    fontSize: 15,
    fontWeight: '800',
  },
  resendButton: {
    alignItems: 'center',
    paddingVertical: 15,
    marginTop: 5,
  },
  resendText: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
    gap: 6,
  },
  loginText: {
    color: MUTED,
    fontSize: 12,
  },
  loginLink: {
    color: GOLD,
    fontSize: 12,
    fontWeight: '700',
  },
  footer: {
    color: '#657187',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 25,
  },
});
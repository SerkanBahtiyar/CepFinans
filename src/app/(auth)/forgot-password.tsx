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
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

const NAVY = '#101C35';
const GOLD = '#C6A15B';
const MUTED = '#8993A5';
const WHITE = '#FFFFFF';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleReset = async () => {
    if (!email.trim()) {
      Alert.alert('Eksik bilgi', 'E-posta adresini gir.');
      return;
    }

    setIsLoading(true);

    try {
      const hostUri = Constants.expoConfig?.hostUri;

if (!hostUri) {
  throw new Error('Expo Go sunucu adresi alınamadı.');
}

const redirectTo = `exp://${hostUri}/--/reset-password`;

console.log('Şifre sıfırlama yönlendirme adresi:', redirectTo);
      console.log('Şifre sıfırlama yönlendirme adresi:', redirectTo);

      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo,
        }
      );

      if (error) {
        Alert.alert('İşlem başarısız', error.message);
        return;
      }

      Alert.alert(
        'E-posta gönderildi',
        'Şifre yenileme bağlantısı için e-posta kutunu kontrol et.'
      );
    } catch {
      Alert.alert(
        'Bağlantı hatası',
        'İşlem sırasında bir sorun oluştu. İnternet bağlantını kontrol et.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="lock-open-outline" size={38} color={GOLD} />
        </View>

        <Text style={styles.heading}>Şifreni mi unuttun?</Text>
        <Text style={styles.description}>
          Hesabına bağlı e-posta adresini gir. Şifreni yenilemen için sana
          bir bağlantı göndereceğiz.
        </Text>

        <View style={styles.form}>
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
            />
          </View>

          <Pressable
            style={[styles.button, isLoading && styles.disabledButton]}
            onPress={handleReset}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={NAVY} />
            ) : (
              <Text style={styles.buttonText}>
                Sıfırlama Bağlantısı Gönder
              </Text>
            )}
          </Pressable>
        </View>

        <Link href="/(auth)/login" style={styles.backLink}>
          <Ionicons name="arrow-back" size={16} color={GOLD} />
          <Text style={styles.backText}>Giriş ekranına dön</Text>
        </Link>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: NAVY,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 26,
  },
  iconContainer: {
    width: 76,
    height: 76,
    borderRadius: 25,
    backgroundColor: '#1D2B46',
    borderWidth: 1,
    borderColor: '#34435B',
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 25,
  },
  heading: {
    color: WHITE,
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
  },
  description: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 30,
  },
  form: {
    backgroundColor: '#192640',
    borderRadius: 22,
    padding: 23,
    borderWidth: 1,
    borderColor: '#2B3A53',
  },
  label: {
    color: '#DCE2EC',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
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
  button: {
    height: 54,
    backgroundColor: GOLD,
    borderRadius: 13,
    marginTop: 23,
    justifyContent: 'center',
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.7,
  },
  buttonText: {
    color: NAVY,
    fontSize: 14,
    fontWeight: '800',
  },
  backLink: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 28,
  },
  backText: {
    color: GOLD,
    fontSize: 13,
    fontWeight: '600',
  },
});

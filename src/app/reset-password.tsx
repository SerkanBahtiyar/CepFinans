
import { supabase } from '@/lib/supabase';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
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

export default function ResetPasswordScreen() {
  const router = useRouter();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleUpdatePassword = async () => {
    if (!password || !confirmPassword) {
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
      const { error } = await supabase.auth.updateUser({
        password,
      });

      if (error) {
        Alert.alert('İşlem başarısız', error.message);
        return;
      }

      Alert.alert(
        'Şifre güncellendi',
        'Yeni şifrenle giriş yapabilirsin.',
        [
          {
            text: 'Giriş ekranına dön',
            onPress: async () => {
              await supabase.auth.signOut();
              router.replace('/(auth)/login');
            },
          },
        ]
      );
    } catch {
      Alert.alert(
        'Bağlantı hatası',
        'Şifre güncellenirken bir sorun oluştu. Tekrar dene.'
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
          <Ionicons name="key-outline" size={38} color={GOLD} />
        </View>

        <Text style={styles.heading}>Yeni şifre belirle</Text>

        <Text style={styles.description}>
          Hesabın için yeni bir şifre oluştur. Şifren en az 6 karakter
          uzunluğunda olmalı.
        </Text>

        <View style={styles.form}>
          <Text style={styles.label}>Yeni şifre</Text>

          <View style={styles.inputContainer}>
            <Ionicons name="lock-closed-outline" size={20} color={MUTED} />
            <TextInput
              style={styles.input}
              placeholder="Yeni şifren"
              placeholderTextColor={MUTED}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              editable={!isLoading}
            />
            <Pressable onPress={() => setShowPassword(!showPassword)}>
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={21}
                color={MUTED}
              />
            </Pressable>
          </View>

          <Text style={[styles.label, styles.secondLabel]}>
            Yeni şifre tekrar
          </Text>

          <View style={styles.inputContainer}>
            <Ionicons name="lock-closed-outline" size={20} color={MUTED} />
            <TextInput
              style={styles.input}
              placeholder="Yeni şifreni tekrar gir"
              placeholderTextColor={MUTED}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              editable={!isLoading}
            />
          </View>

          <Pressable
            style={[styles.button, isLoading && styles.disabledButton]}
            onPress={handleUpdatePassword}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color={NAVY} />
            ) : (
              <Text style={styles.buttonText}>Şifremi Güncelle</Text>
            )}
          </Pressable>
        </View>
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
  secondLabel: {
    marginTop: 20,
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
    marginTop: 25,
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
});

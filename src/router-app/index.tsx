import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

export default function HomeScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState('');

  function handleLogin() {
    if (!email.trim() || !password) {
      setMessage('Enter your email and password to continue.');
      return;
    }

    setMessage('The login service is not connected yet.');
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedView style={styles.card}>
          <ThemedView style={styles.accentStripe} />
          <ThemedView style={styles.form}>
            <ThemedView style={styles.iconBadge}>
              <ThemedText style={styles.iconText}>-&gt;</ThemedText>
            </ThemedView>
            <ThemedText style={styles.title}>Welcome Back</ThemedText>
            <ThemedText style={styles.subtitle}>Sign in to explore events</ThemedText>
            {message ? <ThemedText style={styles.message}>{message}</ThemedText> : null}

            <ThemedText style={styles.label}>Email Address <ThemedText style={styles.required}>*</ThemedText></ThemedText>
            <TextInput
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              onChangeText={setEmail}
              placeholder="you@example.com"
              placeholderTextColor="#94A3B8"
              style={styles.input}
              value={email}
            />

            <ThemedText style={styles.label}>Password <ThemedText style={styles.required}>*</ThemedText></ThemedText>
            <ThemedView style={styles.passwordWrap}>
              <TextInput
                autoCapitalize="none"
                autoComplete="password"
                onChangeText={setPassword}
                placeholder="Enter password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPassword}
                style={[styles.input, styles.passwordInput]}
                value={password}
              />
              <Pressable
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                onPress={() => setShowPassword((visible) => !visible)}
                style={styles.eyeButton}>
                <ThemedText style={styles.eyeText}>{showPassword ? 'Hide' : 'Show'}</ThemedText>
              </Pressable>
            </ThemedView>

            <ThemedView style={styles.optionsRow}>
              <ThemedView style={styles.remember}>
                <Switch
                  onValueChange={setRememberMe}
                  thumbColor="#FFFFFF"
                  trackColor={{ false: '#CBD5E1', true: '#EC4899' }}
                  value={rememberMe}
                />
                <ThemedText style={styles.mutedText}>Remember me</ThemedText>
              </ThemedView>
              <Pressable onPress={() => setMessage('Password recovery is not connected yet.')}>
                <ThemedText style={styles.link}>Forgot password?</ThemedText>
              </Pressable>
            </ThemedView>

            <Pressable onPress={handleLogin} style={styles.button}>
              <ThemedText style={styles.buttonText}>Sign In</ThemedText>
            </Pressable>
            <ThemedText style={styles.switchLink}>
              No account yet?{' '}
              <ThemedText style={styles.link} onPress={() => setMessage('Registration is not connected yet.')}>
                Create one now
              </ThemedText>
            </ThemedText>
          </ThemedView>
        </ThemedView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  safeArea: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.three,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    backgroundColor: '#FFFEFC',
    borderRadius: 24,
    overflow: 'hidden',
    boxShadow: '0px 18px 28px rgba(15, 23, 42, 0.35)',
    elevation: 12,
  },
  accentStripe: {
    height: 5,
    backgroundColor: '#EC4899',
  },
  form: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.five,
  },
  iconBadge: {
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: '#8B5CF6',
    borderRadius: 20,
    height: 72,
    justifyContent: 'center',
    marginBottom: Spacing.three,
    width: 72,
  },
  iconText: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '800',
  },
  title: {
    color: '#17202A',
    fontSize: 26,
    fontWeight: '800',
    marginBottom: Spacing.one,
    textAlign: 'center',
  },
  subtitle: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: Spacing.four,
    textAlign: 'center',
  },
  message: {
    backgroundColor: '#FEF2F2',
    borderLeftColor: '#EF4444',
    borderLeftWidth: 4,
    color: '#991B1B',
    fontSize: 13,
    marginBottom: Spacing.three,
    padding: Spacing.two,
  },
  label: {
    color: '#17202A',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: Spacing.one,
  },
  required: {
    color: '#EC4899',
  },
  input: {
    backgroundColor: '#F9FAFB',
    borderColor: '#E2E8F0',
    borderRadius: 10,
    borderWidth: 2,
    color: '#17202A',
    fontSize: 14,
    marginBottom: Spacing.three,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  passwordWrap: {
    position: 'relative',
  },
  passwordInput: {
    paddingRight: 58,
  },
  eyeButton: {
    bottom: 18,
    padding: Spacing.one,
    position: 'absolute',
    right: Spacing.one,
  },
  eyeText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '700',
  },
  optionsRow: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Spacing.three,
    marginTop: -Spacing.one,
  },
  remember: {
    alignItems: 'center',
    backgroundColor: 'transparent',
    flexDirection: 'row',
  },
  mutedText: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
    marginLeft: Spacing.one,
  },
  link: {
    color: '#EC4899',
    fontSize: 13,
    fontWeight: '700',
  },
  button: {
    alignItems: 'center',
    backgroundColor: '#EC4899',
    borderRadius: 8,
    paddingVertical: 13,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  switchLink: {
    color: '#64748B',
    fontSize: 13.5,
    marginTop: Spacing.three,
    textAlign: 'center',
  },
});

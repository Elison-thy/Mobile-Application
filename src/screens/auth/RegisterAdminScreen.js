import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppIcon from "../../components/common/AppIcon";
import FadePressable from "../../components/common/FadePressable";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../theme";
import { isValidEmail } from "../../utils/validators";

export default function RegisterAdminScreen({ navigation }) {
  const { register } = useAuth();
  const [adminName, setAdminName] = useState("");
  const [email, setEmail] = useState("");
  const [registrationKey, setRegistrationKey] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleRegister = async () => {
    setMessage("");
    if (!adminName.trim()) {
      setMessage("Enter the Super Admin name.");
      return;
    }
    const normalizedEmail = email.trim();
    if (!normalizedEmail || !registrationKey || !password) {
      setMessage("Complete all fields, including the admin setup key.");
      return;
    }
    if (!isValidEmail(normalizedEmail)) {
      setMessage("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setMessage("Use a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setMessage("Passwords do not match. Enter the same password twice.");
      return;
    }

    setLoading(true);
    try {
      await register("admin", {
        adminName: adminName.trim(),
        email: normalizedEmail.toLowerCase(),
        registrationKey,
        password,
      });
    } catch (error) {
      setMessage(
        error.response?.data?.error ||
          error.message ||
          "Could not create the admin account.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={["#0f172a", "#0f766e", "#1d4ed8"]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboard}
        >
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.card}>
              <View style={styles.iconWrap}>
                <AppIcon name="shield" size={42} color={colors.primary} />
              </View>
              <Text style={styles.title}>Register Super Admin</Text>
              <Text style={styles.subtitle}>
                Create the system owner account for the platform.
              </Text>
              {message ? (
                <Text accessibilityRole="alert" style={styles.message}>
                  {message}
                </Text>
              ) : null}

              <TextInput
                style={styles.input}
                value={adminName}
                onChangeText={setAdminName}
                placeholder="Full admin name"
                placeholderTextColor={colors.textLight}
              />
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                placeholderTextColor={colors.textLight}
              />
              <TextInput
                style={styles.input}
                value={registrationKey}
                onChangeText={setRegistrationKey}
                placeholder="Admin setup key"
                secureTextEntry
                autoCapitalize="none"
                placeholderTextColor={colors.textLight}
              />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                secureTextEntry
                placeholderTextColor={colors.textLight}
              />
              <TextInput
                style={styles.input}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Confirm password"
                secureTextEntry
                placeholderTextColor={colors.textLight}
              />

              <FadePressable
                style={[styles.button, { opacity: loading ? 0.7 : 1 }]}
                onPress={handleRegister}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.buttonText}>Create admin account</Text>
                )}
              </FadePressable>

              <FadePressable onPress={() => navigation.goBack()}>
                <Text style={styles.back}>← Back to welcome</Text>
              </FadePressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safeArea: { flex: 1 },
  keyboard: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "center", padding: 20 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 24,
    boxShadow: "0px 10px 20px rgba(15, 23, 42, 0.15)",
    elevation: 10,
  },
  iconWrap: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: "rgba(53, 91, 69, 0.12)",
    borderRadius: 18,
    height: 72,
    justifyContent: "center",
    marginBottom: 8,
    width: 72,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 20,
    marginTop: 6,
    textAlign: "center",
  },
  message: {
    backgroundColor: "#fef2f2",
    borderColor: "#fecaca",
    borderRadius: 10,
    borderWidth: 1,
    color: "#b91c1c",
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 14,
    padding: 11,
  },
  input: {
    backgroundColor: colors.borderLight,
    borderColor: colors.border,
    borderRadius: 11,
    borderWidth: 1,
    color: colors.text,
    fontSize: 15,
    marginBottom: 12,
    padding: 13,
  },
  button: {
    alignItems: "center",
    backgroundColor: "#0f766e",
    borderRadius: 12,
    marginTop: 8,
    padding: 16,
  },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: "700" },
  back: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 18,
    textAlign: "center",
  },
});

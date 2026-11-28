import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import FadePressable from "../../components/common/FadePressable";
import { useAuth } from "../../context/AuthContext";
import { colors } from "../../theme";

export default function LoginScreen({ navigation, route }) {
  const role = route.params?.role || "participant";
  const { login, logout } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password, role);
    } catch (e) {
      Alert.alert("Login Failed", e.message);
    } finally {
      setLoading(false);
    }
  };

  const accent =
    role === "admin" ? "#0f766e" : role === "organizer" ? "#6366f1" : "#ec4899";

  return (
    <LinearGradient
      colors={["#6366f1", "#8b5cf6", "#ec4899"]}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.container}
        >
          <View style={styles.card}>
            <Text style={styles.emoji}>
              {role === "admin" ? "🛡️" : role === "organizer" ? "🎯" : "🎟️"}
            </Text>
            <Text style={styles.title}>
              {role === "admin"
                ? "Super Admin Login"
                : role === "organizer"
                  ? "Organizer Login"
                  : "Participant Login"}
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor="#94a3b8"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#94a3b8"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <FadePressable
              style={[
                styles.btn,
                { backgroundColor: accent, opacity: loading ? 0.6 : 1 },
              ]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.btnText}>Sign In</Text>
              )}
            </FadePressable>

            <FadePressable
              onPress={() =>
                navigation.navigate(
                  role === "admin"
                    ? "RegisterAdmin"
                    : role === "organizer"
                      ? "RegisterOrganizer"
                      : "RegisterParticipant",
                )
              }
            >
              <Text style={[styles.link, { color: accent }]}>
                {role === "admin"
                  ? "Need an admin account? Register Super Admin"
                  : `No account? Register as ${role}`}
              </Text>
            </FadePressable>

            {role !== "admin" ? (
              <FadePressable onPress={() => navigation.setParams({ role: "admin" })}>
                <Text style={[styles.link, styles.adminLink]}>
                  Sign in as Super Admin
                </Text>
              </FadePressable>
            ) : null}

            <FadePressable onPress={() => navigation.goBack()}>
              <Text style={styles.back}>← Change role</Text>
            </FadePressable>

            <FadePressable onPress={logout}>
              <Text style={styles.logout}>Log out / Clear saved session</Text>
            </FadePressable>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 24,
    padding: 32,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 10 },
      },
      android: { elevation: 10 },
      web: { boxShadow: "0px 10px 20px rgba(0, 0, 0, 0.15)" },
    }),
  },
  emoji: { fontSize: 44, textAlign: "center", marginBottom: 12 },
  title: {
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 24,
    color: colors.text,
  },
  input: {
    backgroundColor: "#f1f5f9",
    padding: 14,
    borderRadius: 12,
    fontSize: 15,
    marginBottom: 12,
    color: colors.text,
  },
  btn: { padding: 16, borderRadius: 12, alignItems: "center", marginTop: 8 },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  link: { textAlign: "center", marginTop: 16, fontWeight: "600" },
  adminLink: { color: "#0f766e" },
  back: {
    textAlign: "center",
    marginTop: 12,
    color: colors.textMuted,
    fontSize: 13,
  },
  logout: {
    textAlign: "center",
    marginTop: 18,
    color: colors.danger,
    fontSize: 13,
    fontWeight: "700",
  },
});

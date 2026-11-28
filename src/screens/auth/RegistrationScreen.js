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
import { isValidEmail, isValidPhone } from "../../utils/validators";

export default function RegistrationScreen({ navigation, role }) {
  const { register } = useAuth();
  const isOrganizer = role === "organizer";
  const accent = isOrganizer ? colors.primary : colors.accent;
  const [organizerName, setOrganizerName] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleRegister = async () => {
    setMessage("");
    if (
      isOrganizer
        ? !organizerName.trim()
        : !firstName.trim() || !lastName.trim()
    ) {
      setMessage(
        isOrganizer
          ? "Enter your organizer name."
          : "Enter your first and last name.",
      );
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedContact = contactNumber.trim();
    if (!normalizedContact || !normalizedEmail || !password) {
      setMessage("Complete all required fields.");
      return;
    }
    if (!isValidEmail(normalizedEmail)) {
      setMessage("Enter a valid email address, such as you@example.com.");
      return;
    }
    if (!isValidPhone(normalizedContact)) {
      setMessage("Enter a 10-digit contact number starting with 07.");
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
      await register(role, {
        organizerName: organizerName.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        contactNumber: normalizedContact,
        email: normalizedEmail,
        password,
      });
    } catch (error) {
      setMessage(
        error.response?.data?.error ||
          error.message ||
          "Could not create your account.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={
        isOrganizer
          ? ["#0f172a", "#6366f1", "#8b5cf6"]
          : ["#0f172a", "#ec4899", "#8b5cf6"]
      }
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
              <View
                style={[styles.iconWrap, { backgroundColor: accent + "20" }]}
              >
                <AppIcon
                  name={isOrganizer ? "target" : "ticket"}
                  size={42}
                  color={accent}
                />
              </View>
              <Text style={styles.title}>
                {isOrganizer
                  ? "Create organizer account"
                  : "Create participant account"}
              </Text>
              <Text style={styles.subtitle}>
                Your details will be saved to your EventHub account.
              </Text>
              {message ? (
                <Text accessibilityRole="alert" style={styles.message}>
                  {message}
                </Text>
              ) : null}

              {isOrganizer ? (
                <Field
                  label="Organizer name"
                  value={organizerName}
                  onChangeText={setOrganizerName}
                  placeholder="Event team or organization"
                />
              ) : (
                <View style={styles.row}>
                  <Field
                    label="First name"
                    value={firstName}
                    onChangeText={setFirstName}
                    placeholder="First name"
                    style={styles.half}
                  />
                  <Field
                    label="Last name"
                    value={lastName}
                    onChangeText={setLastName}
                    placeholder="Last name"
                    style={styles.half}
                  />
                </View>
              )}
              <Field
                label="Contact number"
                value={contactNumber}
                onChangeText={(value) =>
                  setContactNumber(value.replace(/\D/g, "").slice(0, 10))
                }
                placeholder="e.g. 0781092108"
                keyboardType="phone-pad"
                maxLength={10}
              />
              <Text style={styles.fieldHint}>
                Enter exactly 10 digits, starting with 07.
              </Text>
              <Field
                label="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Field
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="At least 8 characters"
                secureTextEntry
              />
              <Field
                label="Confirm password"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Re-enter your password"
                secureTextEntry
              />

              <FadePressable
                style={[
                  styles.button,
                  { backgroundColor: accent, opacity: loading ? 0.65 : 1 },
                ]}
                onPress={handleRegister}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={colors.white} />
                ) : (
                  <Text style={styles.buttonText}>Create account</Text>
                )}
              </FadePressable>
              <FadePressable
                onPress={() => navigation.replace("Login", { role })}
              >
                <Text style={[styles.link, { color: accent }]}>
                  Already have an account? Sign in
                </Text>
              </FadePressable>
              <FadePressable onPress={() => navigation.goBack()}>
                <Text style={styles.back}>Change role</Text>
              </FadePressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

function Field({ label, style, ...props }) {
  return (
    <View style={[styles.field, style]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        placeholderTextColor={colors.textLight}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safeArea: { flex: 1 },
  keyboard: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "center", padding: 20 },
  card: {
    backgroundColor: colors.white,
    borderRadius: 24,
    padding: 24,
    ...Platform.select({
      ios: {
        shadowColor: colors.black,
        shadowOpacity: 0.15,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 10 },
      },
      android: { elevation: 10 },
      web: { boxShadow: "0px 10px 20px rgba(0, 0, 0, 0.15)" },
    }),
  },
  iconWrap: {
    alignItems: "center",
    alignSelf: "center",
    borderRadius: 18,
    height: 72,
    justifyContent: "center",
    marginBottom: 12,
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
  row: { flexDirection: "row", gap: 10 },
  half: { flex: 1 },
  field: { marginBottom: 13 },
  fieldHint: {
    color: colors.textMuted,
    fontSize: 11,
    marginBottom: 4,
    marginTop: -7,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 6,
  },
  input: {
    backgroundColor: colors.borderLight,
    borderColor: colors.border,
    borderRadius: 11,
    borderWidth: 1,
    color: colors.text,
    fontSize: 15,
    padding: 13,
  },
  button: { alignItems: "center", borderRadius: 12, marginTop: 4, padding: 16 },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: "700" },
  link: { fontSize: 13, fontWeight: "700", marginTop: 16, textAlign: "center" },
  back: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 12,
    textAlign: "center",
  },
});

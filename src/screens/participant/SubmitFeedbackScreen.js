import {
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../../theme";

export default function SubmitFeedbackScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topNav}>
          <Text style={styles.brand}>EventHub</Text>
          <Text style={styles.heading}>Submit feedback</Text>
        </View>

        <Text style={styles.subtitle}>Share how the event went</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Your rating</Text>
          <Text style={styles.stars}>★★★★★</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Comments</Text>
          <TextInput
            multiline
            placeholder="Tell us what went well and what could improve next time"
            placeholderTextColor={colors.textLight}
            style={styles.input}
          />
        </View>

        <Pressable
          style={styles.primaryButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.primaryButtonText}>Send feedback</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40 },
  topNav: {
    backgroundColor: "#1e1b4b",
    borderRadius: 18,
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  brand: { color: colors.white, fontSize: 18, fontWeight: "900" },
  heading: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "700",
    marginTop: 4,
  },
  subtitle: { color: colors.textMuted, fontSize: 12, marginBottom: 18 },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
    padding: 16,
  },
  cardTitle: { color: colors.text, fontSize: 15, fontWeight: "900" },
  stars: { color: "#F59E0B", fontSize: 26, letterSpacing: 3, marginTop: 10 },
  input: {
    backgroundColor: "#F8FAFC",
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    color: colors.text,
    minHeight: 120,
    marginTop: 10,
    padding: 12,
    textAlignVertical: "top",
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 12,
    marginTop: 12,
    padding: 15,
  },
  primaryButtonText: { color: colors.white, fontSize: 12, fontWeight: "900" },
});

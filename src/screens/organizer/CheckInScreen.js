import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../../theme";

export default function CheckInScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topNav}>
          <Text style={styles.brand}>EventHub</Text>
          <Text style={styles.heading}>Check-in</Text>
        </View>

        <Text style={styles.subtitle}>Fast entrance flow for your guests</Text>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>GUESTS CHECKED IN</Text>
          <Text style={styles.summaryValue}>184 / 280</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Scanner ready</Text>
          <Text style={styles.cardText}>
            Use the quick scan workflow to verify tickets, confirm arrivals, and
            keep the line moving.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Last check-in</Text>
          <Text style={styles.cardText}>
            Alicia Santos · 6:42 PM · VIP Entry
          </Text>
        </View>

        <Pressable
          style={styles.primaryButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.primaryButtonText}>Back to dashboard</Text>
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
  summaryCard: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    marginBottom: 18,
    padding: 18,
  },
  summaryLabel: { color: "#E0E7FF", fontSize: 10, fontWeight: "900" },
  summaryValue: {
    color: colors.white,
    fontSize: 28,
    fontWeight: "900",
    marginTop: 8,
  },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
    padding: 16,
  },
  cardTitle: { color: colors.text, fontSize: 15, fontWeight: "900" },
  cardText: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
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

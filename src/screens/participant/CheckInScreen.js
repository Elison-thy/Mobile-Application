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

        <Text style={styles.subtitle}>At the venue</Text>

        <View style={styles.hero}>
          <Text style={styles.heroLabel}>ENTRY STATUS</Text>
          <Text style={styles.heroTitle}>Ready to check in</Text>
          <Text style={styles.heroMeta}>Ticket verified · QR code active</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Guest details</Text>
          <Text style={styles.cardText}>Name: Maria Santos</Text>
          <Text style={styles.cardText}>Ticket: EH-2026-4189</Text>
          <Text style={styles.cardText}>Gate: North Entrance</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Arrival note</Text>
          <Text style={styles.cardText}>
            Show your QR code and passport or valid ID at the front desk
            whenever requested.
          </Text>
        </View>

        <Pressable
          style={styles.primaryButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.primaryButtonText}>Back</Text>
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
  hero: {
    backgroundColor: colors.primary,
    borderRadius: 18,
    marginBottom: 16,
    padding: 18,
  },
  heroLabel: { color: "#E0E7FF", fontSize: 10, fontWeight: "900" },
  heroTitle: {
    color: colors.white,
    fontSize: 24,
    fontWeight: "900",
    marginTop: 10,
  },
  heroMeta: { color: "#E0E7FF", fontSize: 12, marginTop: 8 },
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

import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../../theme";

export default function EventDetailsScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topNav}>
          <Text style={styles.brand}>EventHub</Text>
          <Text style={styles.heading}>Event details</Text>
        </View>

        <Text style={styles.subtitle}>Overview of the active event</Text>

        <View style={styles.heroCard}>
          <Text style={styles.heroLabel}>UPCOMING EVENT</Text>
          <Text style={styles.heroTitle}>City Night Festival</Text>
          <Text style={styles.heroMeta}>
            October 24 · 6:00 PM · Green Valley Grounds
          </Text>
        </View>

        <View style={styles.infoGrid}>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Audience</Text>
            <Text style={styles.cardValue}>1,250</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Tickets sold</Text>
            <Text style={styles.cardValue}>864</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Capacity</Text>
            <Text style={styles.cardValue}>1,500</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.cardLabel}>Status</Text>
            <Text style={styles.cardValue}>Confirmed</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Event summary</Text>
          <Text style={styles.bodyText}>
            An evening celebration featuring live music, local food stalls, and
            guided community activities.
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
  heroCard: {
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
  infoGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 18,
  },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    width: "48%",
  },
  cardLabel: { color: colors.textMuted, fontSize: 10, fontWeight: "800" },
  cardValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "900",
    marginTop: 7,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "900",
    marginBottom: 8,
  },
  bodyText: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 12,
    marginTop: 16,
    padding: 15,
  },
  primaryButtonText: { color: colors.white, fontSize: 12, fontWeight: "900" },
});

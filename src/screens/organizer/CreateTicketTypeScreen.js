import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../../theme";
import { formatCurrency } from "../../utils/format";

export default function CreateTicketTypeScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topNav}>
          <Text style={styles.brand}>EventHub</Text>
          <Text style={styles.heading}>Ticket setup</Text>
        </View>

        <Text style={styles.subtitle}>Create event-ready ticket types</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>VIP Pass</Text>
          <Text style={styles.value}>{formatCurrency(1500)}</Text>
          <Text style={styles.meta}>
            Included: priority entry, lounge access, merch pack
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>General Admission</Text>
          <Text style={styles.value}>{formatCurrency(399)}</Text>
          <Text style={styles.meta}>
            Included: standard venue access and event checklist
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Bundle Pass</Text>
          <Text style={styles.value}>{formatCurrency(2000)}</Text>
          <Text style={styles.meta}>
            Included: VIP entry + food voucher + reserved seats
          </Text>
        </View>

        <Pressable
          style={styles.primaryButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.primaryButtonText}>Back to events</Text>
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
  subtitle: { color: colors.textMuted, fontSize: 12, marginBottom: 16 },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
    padding: 16,
  },
  cardTitle: { color: colors.text, fontSize: 15, fontWeight: "900" },
  value: {
    color: colors.primary,
    fontSize: 24,
    fontWeight: "900",
    marginTop: 8,
  },
  meta: { color: colors.textMuted, fontSize: 11, marginTop: 6 },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 12,
    marginTop: 16,
    padding: 15,
  },
  primaryButtonText: { color: colors.white, fontSize: 12, fontWeight: "900" },
});

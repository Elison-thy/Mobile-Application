import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../../theme";

export default function MyEventsScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topNav}>
          <Text style={styles.brand}>EventHub</Text>
          <Text style={styles.heading}>My events</Text>
        </View>

        <Text style={styles.subtitle}>Your saved and upcoming plans</Text>

        <View style={styles.card}>
          <View style={styles.dateWrap}>
            <Text style={styles.day}>24</Text>
            <Text style={styles.month}>OCT</Text>
          </View>
          <View style={styles.copy}>
            <Text style={styles.eventTitle}>City Night Festival</Text>
            <Text style={styles.meta}>6:00 PM · Green Valley Grounds</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.dateWrap}>
            <Text style={styles.day}>08</Text>
            <Text style={styles.month}>NOV</Text>
          </View>
          <View style={styles.copy}>
            <Text style={styles.eventTitle}>Creative Expo 2026</Text>
            <Text style={styles.meta}>2:00 PM · Horizon Center</Text>
          </View>
          <Text style={styles.arrow}>›</Text>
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
  card: {
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    marginBottom: 12,
    padding: 14,
  },
  dateWrap: {
    alignItems: "center",
    backgroundColor: "#EEF2FF",
    borderRadius: 12,
    marginRight: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    width: 56,
  },
  day: { color: colors.primary, fontSize: 18, fontWeight: "900" },
  month: { color: colors.primary, fontSize: 9, fontWeight: "800" },
  copy: { flex: 1 },
  eventTitle: { color: colors.text, fontSize: 15, fontWeight: "900" },
  meta: { color: colors.textMuted, fontSize: 11, marginTop: 6 },
  arrow: { color: colors.primary, fontSize: 24, fontWeight: "700" },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 12,
    marginTop: 12,
    padding: 15,
  },
  primaryButtonText: { color: colors.white, fontSize: 12, fontWeight: "900" },
});

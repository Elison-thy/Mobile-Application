import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppIcon from "../../components/common/AppIcon";
import { colors } from "../../theme";

export default function ComingSoonScreen({
  title,
  icon = "sparkles",
  description = "This area is in final polish and will be ready for the next release.",
  kicker = "Coming soon",
}) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={styles.badgeWrap}>
            <AppIcon name={icon} size={36} color={colors.primary} />
          </View>
          <Text style={styles.kicker}>{kicker}</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
        </View>

        <View style={styles.grid}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Ready for launch</Text>
            <Text style={styles.cardText}>
              The features are aligned with the rest of the EventHub experience,
              with a cleaner interface and smoother first-time flow.
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Next step</Text>
            <Text style={styles.cardText}>
              This screen is being finalized to match the EventHub app’s
              polished organizer and customer experience.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    paddingBottom: 36,
  },
  hero: {
    backgroundColor: "#ffffff",
    borderColor: colors.border,
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    boxShadow: "0px 10px 18px rgba(15, 23, 42, 0.08)",
    elevation: 4,
  },
  badgeWrap: {
    alignItems: "center",
    backgroundColor: "#eef2ff",
    borderRadius: 18,
    height: 86,
    justifyContent: "center",
    marginBottom: 18,
    width: 86,
  },
  kicker: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.2,
    marginBottom: 8,
    textTransform: "uppercase",
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "900",
    marginBottom: 10,
  },
  description: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 22,
  },
  grid: {
    gap: 14,
    marginTop: 18,
  },
  card: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 8,
  },
  cardText: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 20,
  },
});

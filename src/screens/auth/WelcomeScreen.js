import { LinearGradient } from "expo-linear-gradient";
import {
    Image,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppIcon from "../../components/common/AppIcon";
import FadePressable from "../../components/common/FadePressable";

export default function WelcomeScreen({ navigation }) {
  return (
    <LinearGradient
      colors={["#6366f1", "#8b5cf6", "#ec4899"]}
      style={{ flex: 1 }}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.container}>
          <Image
            source={require("../../../assets/images/eventhub-app-icon.png")}
            style={styles.logo}
            accessibilityLabel="EventHub app icon"
          />
          <Text style={styles.title}>EventHub</Text>
          <Text style={styles.subtitle}>
            Manage and discover events beautifully
          </Text>

          <View style={styles.roles}>
            <FadePressable
              style={styles.card}
              onPress={() =>
                navigation.navigate("Login", { role: "organizer" })
              }
            >
              <AppIcon
                name="target"
                size={32}
                color="#fff"
                style={styles.cardIcon}
              />
              <Text style={styles.cardTitle}>I'm an Organizer</Text>
              <Text style={styles.cardDesc}>
                Create events and sell tickets
              </Text>
            </FadePressable>

            <FadePressable
              style={styles.card}
              onPress={() =>
                navigation.navigate("Login", { role: "participant" })
              }
            >
              <AppIcon
                name="ticket"
                size={32}
                color="#fff"
                style={styles.cardIcon}
              />
              <Text style={styles.cardTitle}>I'm a Participant</Text>
              <Text style={styles.cardDesc}>Browse events and buy tickets</Text>
            </FadePressable>
          </View>

          <View style={styles.registerRow}>
            <FadePressable
              onPress={() => navigation.navigate("RegisterOrganizer")}
            >
              <Text style={styles.registerLink}>Register as Organizer</Text>
            </FadePressable>
            <Text style={styles.dot}>•</Text>
            <FadePressable
              onPress={() => navigation.navigate("RegisterParticipant")}
            >
              <Text style={styles.registerLink}>Register as Participant</Text>
            </FadePressable>
          </View>

          <View style={styles.adminSection}>
            <FadePressable
              onPress={() => navigation.navigate("Login", { role: "admin" })}
            >
              <View style={styles.adminAction}>
                <AppIcon name="lock" size={16} color="rgba(255,255,255,0.82)" />
                <Text style={styles.adminLink}>Super Admin sign in</Text>
              </View>
            </FadePressable>
            <FadePressable
              onPress={() => navigation.navigate("RegisterAdmin")}
            >
              <View style={styles.adminAction}>
                <AppIcon name="shield" size={16} color="#dbeafe" />
                <Text style={styles.adminRegister}>Register Super Admin</Text>
              </View>
            </FadePressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    alignItems: "center",
  },
  logo: { width: 88, height: 88, borderRadius: 20, marginBottom: 12 },
  title: {
    fontSize: 40,
    fontWeight: "900",
    color: "#fff",
    letterSpacing: -1.5,
  },
  subtitle: {
    fontSize: 15,
    color: "rgba(255,255,255,0.85)",
    marginBottom: 40,
    textAlign: "center",
  },
  roles: { width: "100%", gap: 14 },
  card: {
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 20,
    padding: 22,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.25)",
  },
  cardIcon: { marginBottom: 10 },
  cardTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#fff",
    marginBottom: 4,
  },
  cardDesc: { fontSize: 13, color: "rgba(255,255,255,0.8)" },
  registerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 28,
    gap: 10,
  },
  registerLink: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 13,
    textDecorationLine: "underline",
  },
  dot: { color: "rgba(255,255,255,0.6)" },
  adminSection: { marginTop: 28, alignItems: "center" },
  adminAction: { flexDirection: "row", alignItems: "center", gap: 6 },
  adminLink: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 12,
    fontWeight: "700",
    paddingVertical: 10,
  },
  adminRegister: {
    color: "#dbeafe",
    fontSize: 12,
    fontWeight: "800",
    marginTop: 4,
    padding: 10,
    textDecorationLine: "underline",
  },
});

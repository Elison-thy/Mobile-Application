import { LinearGradient } from "expo-linear-gradient";
import { ActivityIndicator, StyleSheet, Text } from "react-native";
import AppIcon from "../components/common/AppIcon";

export default function SplashScreen() {
  return (
    <LinearGradient
      colors={["#6366f1", "#8b5cf6", "#ec4899"]}
      style={styles.container}
    >
      <AppIcon name="ticket" size={72} color="#fff" style={styles.logo} />
      <Text style={styles.title}>EventHub</Text>
      <Text style={styles.subtitle}>Event Management System</Text>
      <ActivityIndicator color="#fff" size="large" style={{ marginTop: 40 }} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center" },
  logo: { marginBottom: 12 },
  title: { fontSize: 36, fontWeight: "900", color: "#fff", letterSpacing: -1 },
  subtitle: { fontSize: 14, color: "rgba(255,255,255,0.85)", marginTop: 6 },
});

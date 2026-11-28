import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import CountdownTimer from "../../components/events/CountdownTimer";
import { colors } from "../../theme";
import { formatCurrency, formatDate, formatTime } from "../../utils/format";

export default function TicketDetailsScreen({ navigation, route }) {
  const ticket = route.params?.ticket;

  if (!ticket) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>Ticket unavailable</Text>
          <Text style={styles.subtitle}>
            Return to My Tickets and select a ticket to view its details.
          </Text>
          <Pressable onPress={() => navigation.goBack()} style={styles.button}>
            <Text style={styles.buttonText}>Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Ticket details</Text>
        <Text style={styles.subtitle}>Your booking summary</Text>

        <View style={styles.hero}>
          <Text style={styles.heroLabel}>BOOKING REFERENCE</Text>
          <Text selectable style={styles.heroTitle}>
            {ticket.code}
          </Text>
          <Text style={styles.heroMeta}>{ticket.event_title}</Text>
          <Text style={styles.heroMeta}>
            {formatDate(ticket.event_date)} · {formatTime(ticket.start_time)}
          </Text>
          <CountdownTimer
            eventDate={ticket.event_date}
            startTime={ticket.start_time}
            light
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Admission</Text>
          <InfoRow label="Ticket type" value={ticket.ticket_name || "Ticket"} />
          <InfoRow label="Quantity" value={String(ticket.quantity || 1)} />
          <InfoRow label="Location" value={ticket.location || "Not available"} />
          <InfoRow label="Status" value={ticket.status || "confirmed"} />
          <InfoRow
            label="Amount paid"
            value={formatCurrency(ticket.total_price)}
          />
        </View>

        <Text style={styles.notice}>
          Keep your booking reference private and present it at the entrance.
        </Text>
        <Pressable
          style={styles.button}
          onPress={() => navigation.navigate("PrintTicket", { ticket })}
        >
          <Text style={styles.buttonText}>Print or save ticket</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ label, value }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40 },
  back: { color: colors.primary, fontWeight: "800", marginBottom: 15 },
  title: { color: colors.text, fontSize: 26, fontWeight: "900" },
  subtitle: { color: colors.textMuted, fontSize: 12, marginBottom: 18, marginTop: 5 },
  hero: { backgroundColor: colors.primary, borderRadius: 18, marginBottom: 16, padding: 18 },
  heroLabel: { color: "#e0e7ff", fontSize: 10, fontWeight: "900" },
  heroTitle: { color: colors.white, fontFamily: "monospace", fontSize: 25, fontWeight: "900", marginTop: 9 },
  heroMeta: { color: "#e0e7ff", fontSize: 12, marginTop: 7 },
  card: { backgroundColor: colors.white, borderColor: colors.border, borderRadius: 14, borderWidth: 1, marginBottom: 12, padding: 16 },
  cardTitle: { color: colors.text, fontSize: 15, fontWeight: "900", marginBottom: 8 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", gap: 10, paddingVertical: 7 },
  infoLabel: { color: colors.textMuted, fontSize: 12 },
  infoValue: { color: colors.text, flexShrink: 1, fontSize: 12, fontWeight: "700", textAlign: "right" },
  notice: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginBottom: 7 },
  button: { alignItems: "center", backgroundColor: colors.primary, borderRadius: 12, marginTop: 12, padding: 15 },
  buttonText: { color: colors.white, fontSize: 12, fontWeight: "900" },
});

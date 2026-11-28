import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import AppIcon from "../../components/common/AppIcon";
import { colors } from "../../theme";
import {
  formatCurrency,
  formatDate,
  formatTime,
} from "../../utils/format";

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

function ticketHtml(ticket) {
  const date = formatDate(ticket.event_date);
  const time = formatTime(ticket.start_time);
  const amount = formatCurrency(ticket.total_price);
  return `<!doctype html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          * { box-sizing: border-box; }
          body { font-family: Arial, sans-serif; color: #0f172a; margin: 0; padding: 32px; }
          .ticket { max-width: 640px; margin: 0 auto; border: 1px solid #dbe3ef; border-radius: 20px; overflow: hidden; }
          .brand { background: #4f46e5; color: white; padding: 28px 30px; }
          .brand-name { font-size: 13px; font-weight: 700; letter-spacing: 1px; }
          h1 { margin: 22px 0 8px; font-size: 27px; }
          .event-date { color: #e0e7ff; font-size: 14px; }
          .body { padding: 28px 30px; }
          .label { color: #64748b; font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
          .code { margin: 8px 0 22px; color: #4f46e5; font-family: monospace; font-size: 23px; font-weight: 700; }
          .row { display: flex; justify-content: space-between; gap: 20px; border-top: 1px solid #e2e8f0; padding: 13px 0; font-size: 13px; }
          .row span:first-child { color: #64748b; }
          .footer { margin-top: 22px; color: #64748b; font-size: 11px; line-height: 1.6; }
        </style>
      </head>
      <body>
        <main class="ticket">
          <header class="brand">
            <div class="brand-name">EVENTHUB · ADMISSION TICKET</div>
            <h1>${escapeHtml(ticket.event_title || "Event")}</h1>
            <div class="event-date">${escapeHtml(date)} · ${escapeHtml(time)}</div>
          </header>
          <section class="body">
            <div class="label">Booking reference</div>
            <div class="code">${escapeHtml(ticket.code || "")}</div>
            <div class="row"><span>Ticket type</span><strong>${escapeHtml(ticket.ticket_name || "Ticket")}</strong></div>
            <div class="row"><span>Quantity</span><strong>${escapeHtml(ticket.quantity || 1)}</strong></div>
            <div class="row"><span>Location</span><strong>${escapeHtml(ticket.location || "See event details")}</strong></div>
            <div class="row"><span>Status</span><strong>${escapeHtml(ticket.status || "confirmed")}</strong></div>
            <div class="row"><span>Paid</span><strong>${escapeHtml(amount)}</strong></div>
            <p class="footer">Present this ticket and its booking reference at the event entrance. Keep this reference private; it is used to verify admission.</p>
          </section>
        </main>
      </body>
    </html>`;
}

export default function PrintTicketScreen({ navigation, route }) {
  const ticket = route.params?.ticket;
  const [printing, setPrinting] = useState(false);

  const printTicket = async () => {
    if (!ticket?.code) {
      Alert.alert("Ticket unavailable", "Return to My Tickets and select a ticket to print.");
      return;
    }

    setPrinting(true);
    try {
      const html = ticketHtml(ticket);
      if (Platform.OS === "web") {
        await Print.printAsync({ html });
        return;
      }

      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          dialogTitle: "Print or save your EventHub ticket",
          mimeType: "application/pdf",
          UTI: ".pdf",
        });
      } else {
        await Print.printAsync({ html });
      }
    } catch (error) {
      Alert.alert("Could not print ticket", error.message || "Please try again.");
    } finally {
      setPrinting(false);
    }
  };

  if (!ticket) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.content}>
          <Text style={styles.title}>Ticket unavailable</Text>
          <Text style={styles.subtitle}>
            Open a ticket from My Tickets to print it.
          </Text>
          <Pressable onPress={() => navigation.goBack()} style={styles.secondaryButton}>
            <Text style={styles.secondaryButtonText}>Back</Text>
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

        <View style={styles.ticketCard}>
          <View style={styles.ticketHeader}>
            <Text style={styles.brand}>EVENTHUB · ADMISSION</Text>
            <AppIcon name="ticket" size={22} color={colors.white} />
          </View>
          <View style={styles.ticketBody}>
            <Text style={styles.eventTitle}>{ticket.event_title || "Event"}</Text>
            <Text style={styles.eventMeta}>
              {formatDate(ticket.event_date)} · {formatTime(ticket.start_time)}
            </Text>
            <Text style={styles.eventMeta}>
              {ticket.location || "Location not available"}
            </Text>
            <View style={styles.divider} />
            <Text style={styles.label}>Booking reference</Text>
            <Text selectable style={styles.code}>
              {ticket.code}
            </Text>
            <InfoRow label="Ticket type" value={ticket.ticket_name || "Ticket"} />
            <InfoRow label="Quantity" value={String(ticket.quantity || 1)} />
            <InfoRow label="Status" value={ticket.status || "confirmed"} />
            <InfoRow
              label="Amount paid"
              value={formatCurrency(ticket.total_price)}
            />
          </View>
        </View>

        <Text style={styles.hint}>
          Present the printed ticket and booking reference at the entrance.
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={printing}
          onPress={printTicket}
          style={[styles.primaryButton, printing && styles.disabled]}
        >
          {printing ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <>
              <AppIcon name="printer" size={17} color={colors.white} />
              <Text style={styles.primaryButtonText}>Print or save as PDF</Text>
            </>
          )}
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
  back: { color: colors.primary, fontWeight: "800", marginBottom: 16 },
  title: { color: colors.text, fontSize: 24, fontWeight: "900" },
  subtitle: { color: colors.textMuted, fontSize: 13, marginTop: 7 },
  ticketCard: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 14,
    overflow: "hidden",
  },
  ticketHeader: {
    alignItems: "center",
    backgroundColor: colors.primaryDark,
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 19,
  },
  brand: { color: colors.white, fontSize: 11, fontWeight: "900", letterSpacing: 0.8 },
  ticketBody: { padding: 20 },
  eventTitle: { color: colors.text, fontSize: 21, fontWeight: "900" },
  eventMeta: { color: colors.textMuted, fontSize: 12, marginTop: 5 },
  divider: { borderTopColor: colors.border, borderTopWidth: 1, marginVertical: 18 },
  label: { color: colors.textMuted, fontSize: 10, fontWeight: "800", textTransform: "uppercase" },
  code: { color: colors.primaryDark, fontFamily: "monospace", fontSize: 22, fontWeight: "900", marginTop: 7, marginBottom: 14 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", gap: 10, paddingVertical: 7 },
  infoLabel: { color: colors.textMuted, fontSize: 12 },
  infoValue: { color: colors.text, flexShrink: 1, fontSize: 12, fontWeight: "700", textAlign: "right" },
  hint: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginBottom: 14 },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 12,
    flexDirection: "row",
    gap: 9,
    justifyContent: "center",
    minHeight: 50,
    padding: 14,
  },
  primaryButtonText: { color: colors.white, fontSize: 13, fontWeight: "900" },
  disabled: { opacity: 0.7 },
  secondaryButton: { backgroundColor: colors.primary, borderRadius: 10, marginTop: 18, padding: 13 },
  secondaryButtonText: { color: colors.white, fontWeight: "800", textAlign: "center" },
});

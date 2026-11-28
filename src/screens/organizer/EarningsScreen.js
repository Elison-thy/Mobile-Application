import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as analyticsApi from "../../api/analytics";
import { colors } from "../../theme";
import { formatCurrency } from "../../utils/format";
import { exportPdf, shareCsv, toCsv } from "../../utils/organizerExport";

function today() {
  return new Date().toISOString().slice(0, 10);
}
function monthStart() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;
}
function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
}

export default function EarningsScreen() {
  const [start, setStart] = useState(monthStart());
  const [end, setEnd] = useState(today());
  const [report, setReport] = useState({
    payments: [],
    total: 0,
    completedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await analyticsApi.organizerEarnings({ start, end });
      if (!result.ok) throw new Error(result.error);
      setReport(result.data);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [start, end]);

  useEffect(() => {
    load();
  }, [load]);

  const monthly = Object.values(
    report.payments
      .filter((payment) => payment.status === "completed")
      .reduce((groups, payment) => {
        const month = String(payment.paid_at || "").slice(0, 7);
        groups[month] ||= { month, revenue: 0 };
        groups[month].revenue += Number(payment.amount || 0);
        return groups;
      }, {}),
  );
  const maxRevenue = Math.max(1, ...monthly.map((item) => item.revenue));

  const exportCsv = async () => {
    try {
      await shareCsv(
        "EventHub earnings",
        toCsv(
          ["Date", "Event", "Participant", "Ticket", "Method", "Status", "Amount"],
          report.payments.map((payment) => [
            payment.paid_at,
            payment.event_name,
            payment.participant_name,
            payment.ticket_code,
            payment.method,
            payment.status,
            payment.amount,
          ]),
        ),
      );
    } catch (shareError) {
      Alert.alert("Export failed", shareError.message);
    }
  };

  const exportPdfReport = async () => {
    const rows = report.payments
      .map(
        (payment) =>
          `<tr><td>${escapeHtml(String(payment.paid_at || "").slice(0, 10))}</td><td>${escapeHtml(payment.event_name)}</td><td>${escapeHtml(payment.participant_name)}</td><td>${escapeHtml(payment.ticket_code)}</td><td>${escapeHtml(payment.status)}</td><td>${escapeHtml(formatCurrency(payment.amount))}</td></tr>`,
      )
      .join("");
    try {
      await exportPdf(
        "Organizer earnings",
        `<p>Period: ${escapeHtml(start)} to ${escapeHtml(end)}</p><p><strong>Completed revenue: ${escapeHtml(formatCurrency(report.total))}</strong></p><table><thead><tr><th>Date</th><th>Event</th><th>Participant</th><th>Ticket</th><th>Status</th><th>Amount</th></tr></thead><tbody>${rows}</tbody></table>`,
      );
    } catch (exportError) {
      Alert.alert("PDF export failed", exportError.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topNav}>
          <Text style={styles.brand}>EventHub</Text>
          <Text style={styles.heading}>Organizer earnings</Text>
        </View>
        <Text style={styles.subtitle}>Completed ticket payments by date range</Text>

        <View style={styles.filters}>
          <DateField label="From" value={start} onChangeText={setStart} />
          <DateField label="To" value={end} onChangeText={setEnd} />
          <Pressable onPress={load} style={styles.apply}>
            <Text style={styles.applyText}>Apply</Text>
          </Pressable>
        </View>

        <View style={styles.total}>
          <Text style={styles.totalLabel}>COMPLETED REVENUE</Text>
          <Text style={styles.totalValue}>
            {formatCurrency(report.total)}
          </Text>
          <Text style={styles.totalHint}>
            {report.completedCount || 0} completed payment(s)
          </Text>
        </View>

        <View style={styles.exportRow}>
          <Pressable onPress={exportCsv} style={styles.export}>
            <Text style={styles.exportText}>Export CSV</Text>
          </Pressable>
          <Pressable onPress={exportPdfReport} style={styles.export}>
            <Text style={styles.exportText}>Export PDF</Text>
          </Pressable>
        </View>

        <Text style={styles.sectionTitle}>Revenue by month</Text>
        {monthly.length ? (
          monthly.map((item) => (
            <View key={item.month} style={styles.barRow}>
              <Text style={styles.month}>{item.month}</Text>
              <View style={styles.track}>
                <View
                  style={[
                    styles.bar,
                    {
                      width: `${Math.max(3, (item.revenue / maxRevenue) * 100)}%`,
                    },
                  ]}
                />
              </View>
              <Text style={styles.amount}>{formatCurrency(item.revenue)}</Text>
            </View>
          ))
        ) : (
          <Text style={styles.empty}>No completed revenue in this period.</Text>
        )}

        <Text style={styles.sectionTitle}>Transactions</Text>
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : error ? (
          <Text style={styles.error}>{error}</Text>
        ) : report.payments.length ? (
          report.payments.map((payment) => (
            <View key={payment.id} style={styles.card}>
              <View style={styles.flex}>
                <Text style={styles.event}>{payment.event_name}</Text>
                <Text style={styles.muted}>
                  {payment.participant_name} · {payment.ticket_code}
                </Text>
                <Text style={styles.muted}>
                  {String(payment.paid_at || "").slice(0, 10)} · {payment.method} · {payment.status}
                </Text>
              </View>
              <Text style={styles.amount}>
                {formatCurrency(payment.amount)}
              </Text>
            </View>
          ))
        ) : (
          <Text style={styles.empty}>No transactions match this date range.</Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function DateField({ label, ...props }) {
  return (
    <View style={styles.dateField}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...props}
        placeholder="YYYY-MM-DD"
        autoCapitalize="none"
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 36 },
  topNav: {
    backgroundColor: "#1e1b4b",
    borderRadius: 18,
    marginBottom: 14,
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
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 5 },
  filters: {
    alignItems: "flex-end",
    flexDirection: "row",
    gap: 8,
    marginTop: 17,
  },
  dateField: { flex: 1 },
  label: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: "900",
    marginBottom: 5,
  },
  input: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.text,
    fontSize: 11,
    paddingHorizontal: 8,
    paddingVertical: 10,
  },
  apply: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  applyText: { color: colors.white, fontSize: 10, fontWeight: "900" },
  total: {
    backgroundColor: colors.primary,
    borderRadius: 14,
    marginTop: 14,
    padding: 18,
  },
  totalLabel: { color: "#dbeafe", fontSize: 9, fontWeight: "900" },
  totalValue: {
    color: colors.white,
    fontSize: 30,
    fontWeight: "900",
    marginTop: 6,
  },
  totalHint: { color: "#e5e7eb", fontSize: 10, marginTop: 4 },
  exportRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  export: {
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    padding: 10,
  },
  exportText: { color: colors.primary, fontSize: 10, fontWeight: "900" },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 10,
    marginTop: 20,
  },
  barRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    marginBottom: 9,
  },
  month: { color: colors.textMuted, fontSize: 9, width: 54 },
  track: {
    backgroundColor: "#e5e7eb",
    borderRadius: 5,
    flex: 1,
    height: 9,
    overflow: "hidden",
  },
  bar: { backgroundColor: colors.accent, borderRadius: 5, height: 9 },
  amount: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "900",
    textAlign: "right",
    width: 63,
  },
  card: {
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
    padding: 12,
  },
  flex: { flex: 1 },
  event: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 4,
  },
  muted: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  error: { color: colors.danger, marginTop: 8 },
  empty: { color: colors.textMuted, marginTop: 8 },
});

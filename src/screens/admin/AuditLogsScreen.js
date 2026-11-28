import React, { useCallback, useRef, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getAuditLogs } from "../../api/audit";
import { useAuth } from "../../context/AuthContext";
import adminColors from "../../theme/adminColors";

const colors = {
  ...adminColors,
  textMuted: adminColors.muted,
};

const pageSize = 40;

export default function AuditLogsScreen() {
  const { user, logout } = useAuth();
  const [logs, setLogs] = useState([]);
  const logsRef = useRef([]);
  const [total, setTotal] = useState(0);
  const [draft, setDraft] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(
    async (append = false) => {
      if (append) setLoadingMore(true);
      else if (logsRef.current.length) setRefreshing(true);
      else setLoading(true);
      try {
        const offset = append ? logsRef.current.length : 0;
        const result = await getAuditLogs({
          limit: pageSize,
          offset,
          q: query,
        });
        if (!result.ok)
          throw new Error(result.error || "Could not load activity");
        const nextLogs = append
          ? [...logsRef.current, ...(result.data.logs || [])]
          : result.data.logs || [];
        logsRef.current = nextLogs;
        setLogs(nextLogs);
        setTotal(result.data.total || 0);
        setError("");
      } catch (requestError) {
        setError(requestError.message || "Could not load activity");
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [query],
  );

  React.useEffect(() => {
    load();
  }, [load]);

  const applySearch = () => setQuery(draft.trim());
  const refreshControl = (
    <RefreshControl refreshing={refreshing} onRefresh={() => load(false)} />
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={refreshControl}
      >
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>EVENTHUB CONTROL</Text>
            <Text style={styles.title}>System activity</Text>
            <Text style={styles.subtitle}>
              Signed in as {user?.name || "Super Admin"}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={logout}
            style={styles.logout}
          >
            <Text style={styles.logoutText}>Sign out</Text>
          </Pressable>
        </View>

        <View style={styles.summary}>
          <Text style={styles.summaryLabel}>RECORDED ACTIVITIES</Text>
          <Text style={styles.summaryValue}>{total.toLocaleString()}</Text>
          <Text style={styles.summaryNote}>System-wide · newest first</Text>
        </View>

        <View style={styles.searchRow}>
          <TextInput
            accessibilityLabel="Search activity logs"
            onChangeText={setDraft}
            onSubmitEditing={applySearch}
            placeholder="Search actor or action"
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            style={styles.searchInput}
            value={draft}
          />
          <Pressable
            accessibilityRole="button"
            onPress={applySearch}
            style={styles.searchButton}
          >
            <Text style={styles.searchButtonText}>Search</Text>
          </Pressable>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : error ? (
          <Pressable onPress={() => load()} style={styles.error}>
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.errorHint}>Tap to retry</Text>
          </Pressable>
        ) : logs.length ? (
          logs.map((entry) => <AuditRow key={entry.id} entry={entry} />)
        ) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No activity found</Text>
            <Text style={styles.emptyCopy}>
              New account sign-ins and system changes will appear here.
            </Text>
          </View>
        )}

        {!loading && logs.length < total ? (
          <Pressable
            disabled={loadingMore}
            onPress={() => load(true)}
            style={styles.more}
          >
            {loadingMore ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.moreText}>Load older activity</Text>
            )}
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function AuditRow({ entry }) {
  const successful = Number(entry.status_code) < 400;
  return (
    <View style={styles.entry}>
      <View style={styles.entryTop}>
        <View style={styles.actor}>
          <Text style={styles.actorName}>
            {entry.actor_name || entry.actor_email || "Unauthenticated request"}
          </Text>
          <Text style={styles.actorMeta}>
            {entry.actor_role || "unknown"}
            {entry.actor_id ? ` · ID ${entry.actor_id}` : ""}
          </Text>
        </View>
        <Text
          style={[
            styles.status,
            successful ? styles.statusOk : styles.statusFailed,
          ]}
        >
          {entry.status_code}
        </Text>
      </View>
      <Text style={styles.action}>{entry.action}</Text>
      <Text style={styles.route}>{entry.route}</Text>
      <View style={styles.entryFoot}>
        <Text style={styles.timestamp}>
          {formatTimestamp(entry.created_at)}
        </Text>
        <Text style={styles.ip}>{entry.ip_address || "IP unavailable"}</Text>
      </View>
    </View>
  );
}

function formatTimestamp(value) {
  const date = new Date(String(value || "").replace(" ", "T"));
  return Number.isNaN(date.getTime())
    ? String(value || "")
    : date.toLocaleString();
}

const styles = StyleSheet.create({
  container: { backgroundColor: adminColors.background, flex: 1 },
  content: { padding: 18, paddingBottom: 34 },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  headerCopy: { flex: 1, minWidth: 0 },
  eyebrow: {
    color: adminColors.accent,
    fontSize: 10,
    fontWeight: "900",
    marginBottom: 5,
  },
  title: { color: adminColors.text, fontSize: 25, fontWeight: "900" },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 5 },
  logout: {
    borderColor: adminColors.border,
    borderRadius: 8,
    borderWidth: 1,
    marginLeft: 10,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  logoutText: {
    color: adminColors.primaryDeep,
    fontSize: 11,
    fontWeight: "800",
  },
  summary: {
    backgroundColor: adminColors.primaryDeep,
    borderRadius: 8,
    marginBottom: 14,
    padding: 18,
  },
  summaryLabel: { color: "#E7EFE8", fontSize: 10, fontWeight: "900" },
  summaryValue: {
    color: "#fff",
    fontSize: 30,
    fontWeight: "900",
    marginTop: 5,
  },
  summaryNote: { color: "#D4E2D6", fontSize: 11, marginTop: 2 },
  searchRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  searchInput: {
    backgroundColor: adminColors.surface,
    borderColor: adminColors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: adminColors.text,
    flex: 1,
    minWidth: 0,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  searchButton: {
    alignItems: "center",
    backgroundColor: adminColors.primary,
    borderRadius: 8,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  searchButtonText: { color: "#fff", fontSize: 12, fontWeight: "800" },
  loading: { marginTop: 30 },
  entry: {
    backgroundColor: adminColors.surface,
    borderColor: adminColors.border,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 8,
    padding: 13,
  },
  entryTop: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  actor: { flex: 1, minWidth: 0 },
  actorName: { color: adminColors.text, fontSize: 13, fontWeight: "900" },
  actorMeta: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 3,
    textTransform: "capitalize",
  },
  status: {
    borderRadius: 5,
    fontSize: 10,
    fontWeight: "900",
    overflow: "hidden",
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  statusOk: {
    backgroundColor: adminColors.successSoft,
    color: adminColors.success,
  },
  statusFailed: {
    backgroundColor: adminColors.dangerSoft,
    color: adminColors.danger,
  },
  action: {
    color: adminColors.text,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 11,
  },
  route: { color: colors.textMuted, fontSize: 10, marginTop: 4 },
  entryFoot: {
    borderTopColor: adminColors.surfaceMuted,
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    paddingTop: 8,
  },
  timestamp: { color: adminColors.muted, flex: 1, fontSize: 9 },
  ip: { color: adminColors.muted, fontSize: 9, marginLeft: 8 },
  empty: { alignItems: "center", paddingHorizontal: 22, paddingVertical: 36 },
  emptyTitle: { color: adminColors.text, fontSize: 15, fontWeight: "900" },
  emptyCopy: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
    textAlign: "center",
  },
  error: {
    backgroundColor: adminColors.dangerSoft,
    borderRadius: 8,
    padding: 12,
  },
  errorText: { color: colors.danger },
  errorHint: { color: colors.danger, fontSize: 10, marginTop: 5 },
  more: {
    alignItems: "center",
    backgroundColor: adminColors.primary,
    borderRadius: 8,
    marginTop: 8,
    minHeight: 42,
    justifyContent: "center",
  },
  moreText: { color: "#fff", fontSize: 12, fontWeight: "800" },
});

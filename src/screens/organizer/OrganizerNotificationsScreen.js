import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as notificationsApi from "../../api/notifications";
import AppIcon from "../../components/common/AppIcon";
import { colors } from "../../theme";

export default function OrganizerNotificationsScreen() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    try {
      const result = await notificationsApi.organizerList();
      if (!result.ok)
        throw new Error(result.error || "Could not load notifications");
      setNotifications(result.data.notifications || []);
      setError("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
          requestError.message ||
          "Could not load notifications",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id) => {
    try {
      await notificationsApi.organizerMarkRead(id);
      setNotifications((current) =>
        current.map((item) =>
          item.id === id ? { ...item, is_read: 1 } : item,
        ),
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
          requestError.message ||
          "Could not update notification",
      );
    }
  };

  const markAllRead = async () => {
    try {
      await notificationsApi.organizerMarkAllRead();
      setNotifications((current) =>
        current.map((item) => ({ ...item, is_read: 1 })),
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
          requestError.message ||
          "Could not update notifications",
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => load(true)}
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>EVENTHUB</Text>
            <Text style={styles.title}>Inbox</Text>
            <Text style={styles.subtitle}>
              Updates and announcements for organizers.
            </Text>
          </View>
          <Pressable onPress={markAllRead} style={styles.readAll}>
            <Text style={styles.readAllText}>Mark all read</Text>
          </Pressable>
        </View>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loader} />
        ) : null}
        {error ? (
          <Pressable onPress={() => load()} style={styles.error}>
            <Text style={styles.errorText}>{error}</Text>
            <Text style={styles.retry}>Tap to retry</Text>
          </Pressable>
        ) : null}
        {!loading && !error && notifications.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No announcements yet</Text>
            <Text style={styles.emptyText}>
              Messages sent to organizers will appear here.
            </Text>
          </View>
        ) : null}
        {notifications.map((item) => (
          <Pressable
            key={item.id}
            onPress={() => !item.is_read && markRead(item.id)}
            style={[styles.card, !item.is_read && styles.unread]}
          >
            <AppIcon
              name="bell"
              size={18}
              color={colors.primary}
              style={styles.icon}
            />
            <View style={styles.copy}>
              <Text style={styles.message}>{item.message}</Text>
              <Text style={styles.meta}>
                {item.event_title} · {formatDate(item.timestamp)}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function formatDate(value) {
  const date = new Date(String(value || "").replace(" ", "T"));
  return Number.isNaN(date.getTime())
    ? String(value || "")
    : date.toLocaleString();
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.background, flex: 1 },
  content: { padding: 18, paddingBottom: 30 },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  eyebrow: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: "900",
    marginBottom: 5,
  },
  title: { color: colors.text, fontSize: 25, fontWeight: "900" },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 5 },
  readAll: {
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    marginLeft: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  readAllText: { color: colors.primaryDark, fontSize: 10, fontWeight: "800" },
  loader: { marginTop: 24 },
  error: {
    backgroundColor: "#fff0ee",
    borderRadius: 8,
    marginBottom: 12,
    padding: 12,
  },
  errorText: { color: colors.danger, fontSize: 12 },
  retry: {
    color: colors.danger,
    fontSize: 10,
    fontWeight: "800",
    marginTop: 4,
  },
  empty: {
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 12,
    padding: 24,
  },
  emptyTitle: { color: colors.text, fontSize: 14, fontWeight: "900" },
  emptyText: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 6,
    textAlign: "center",
  },
  card: {
    alignItems: "flex-start",
    backgroundColor: colors.white,
    borderRadius: 11,
    flexDirection: "row",
    marginBottom: 8,
    padding: 13,
  },
  unread: {
    backgroundColor: "#eef0ff",
    borderColor: "#c7c9f6",
    borderWidth: 1,
  },
  icon: { marginRight: 11 },
  copy: { flex: 1, minWidth: 0 },
  message: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 6,
  },
  meta: { color: colors.textMuted, fontSize: 10 },
});

import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
    createAdminAccount,
    createAdminEvent,
    deleteAdminAccount,
    deleteAdminEvent,
    deleteAdminNotification,
    generateAdminRegistrationKey,
    listAdminAccounts,
    listAdminEvents,
    listAdminNotifications,
    listAdminRegistrationKeys,
    revokeAdminRegistrationKey,
    sendAdminNotification,
    updateAdminAccount,
    updateAdminEvent,
} from "../../api/admin";
import adminColors from "../../theme/adminColors";

const colors = {
  ...adminColors,
  textMuted: adminColors.muted,
  primaryDark: adminColors.primaryDeep,
  borderLight: adminColors.surfaceMuted,
  successDark: adminColors.success,
  dangerDark: adminColors.danger,
};
const ink = adminColors.text;
const teal = adminColors.primary;

export default function AdminToolsScreen({ navigation, route }) {
  const [section, setSection] = useState(route.params?.section || "accounts");
  const [role, setRole] = useState("participant");
  const [accounts, setAccounts] = useState([]);
  const [events, setEvents] = useState([]);
  const [recipientAccounts, setRecipientAccounts] = useState([]);
  const [keys, setKeys] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editAccount, setEditAccount] = useState(null);
  const [editEvent, setEditEvent] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [form, setForm] = useState({});
  const [eventForm, setEventForm] = useState({});
  const [registrationKey, setRegistrationKey] = useState("");
  const [targetRole, setTargetRole] = useState("all");
  const [targetId, setTargetId] = useState(null);
  const [message, setMessage] = useState("");

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await listAdminAccounts(role);
      if (!result.ok)
        throw new Error(result.error || "Could not load accounts");
      setAccounts(result.data || []);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
          requestError.message ||
          "Could not load accounts",
      );
    } finally {
      setLoading(false);
    }
  }, [role]);

  const loadKeys = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await listAdminRegistrationKeys();
      if (!result.ok)
        throw new Error(result.error || "Could not load registration keys");
      setKeys(result.data || []);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
          requestError.message ||
          "Could not load keys",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await listAdminNotifications();
      if (!result.ok)
        throw new Error(result.error || "Could not load notifications");
      setNotifications(result.data || []);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
          requestError.message ||
          "Could not load notifications",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await listAdminEvents();
      if (!result.ok) throw new Error(result.error || "Could not load events");
      setEvents(result.data || []);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
          requestError.message ||
          "Could not load events",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (section === "accounts") loadAccounts();
    if (section === "keys") loadKeys();
    if (section === "notifications") loadNotifications();
    if (section === "events") loadEvents();
  }, [section, loadAccounts, loadKeys, loadNotifications, loadEvents]);

  useEffect(() => {
    if (route.params?.section) setSection(route.params.section);
  }, [route.params?.section]);

  useEffect(() => {
    if (section !== "notifications" || targetRole === "all") {
      setRecipientAccounts([]);
      return;
    }
    listAdminAccounts(targetRole)
      .then((result) => {
        if (!result.ok)
          throw new Error(result.error || "Could not load recipients");
        setRecipientAccounts(
          result.data.map((item) => ({
            ...item,
            label:
              targetRole === "participant"
                ? `${item.firstName} ${item.lastName}`
                : item.name,
          })),
        );
      })
      .catch((requestError) =>
        setError(
          requestError.response?.data?.error ||
            requestError.message ||
            "Could not load recipients",
        ),
      );
  }, [section, targetRole]);

  const runAction = async (action, successMessage, refresh) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(successMessage);
      await refresh();
      return true;
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
          requestError.message ||
          "Action failed",
      );
      return false;
    } finally {
      setBusy(false);
    }
  };

  const openEdit = (account) => {
    setForm(
      role === "participant"
        ? {
            firstName: account.firstName,
            lastName: account.lastName,
            email: account.email,
            contactNumber: account.contactNumber || "",
            password: "",
          }
        : {
            name: account.name,
            email: account.email,
            contactNumber: account.contactNumber || "",
            password: "",
          },
    );
    setEditAccount(account);
  };

  const openCreateAccount = () => {
    setForm(
      role === "participant"
        ? {
            firstName: "",
            lastName: "",
            email: "",
            contactNumber: "",
            password: "",
          }
        : { name: "", email: "", contactNumber: "", password: "" },
    );
    setEditAccount({ id: null });
  };

  const saveAccount = async () => {
    const current = editAccount;
    const values = { ...form };
    const saved = await runAction(
      () =>
        current.id
          ? updateAdminAccount(role, current.id, values)
          : createAdminAccount(role, values),
      current.id ? "Account updated." : "Account created.",
      loadAccounts,
    );
    if (saved) setEditAccount(null);
  };

  const confirmRemoval = async () => {
    const target = pendingDelete;
    if (!target) return;
    const saved = await runAction(
      () =>
        target.kind === "account"
          ? deleteAdminAccount(role, target.value.id)
          : target.kind === "key"
            ? revokeAdminRegistrationKey(target.value.id)
            : target.kind === "event"
              ? deleteAdminEvent(target.value.id)
              : deleteAdminNotification(target.value.id),
      target.kind === "account"
        ? "Account and its related records were deleted."
        : target.kind === "event"
          ? "Event and linked records were deleted."
          : target.kind === "key"
            ? "Unused key revoked."
            : "Notification deleted.",
      target.kind === "account"
        ? loadAccounts
        : target.kind === "event"
          ? loadEvents
          : target.kind === "key"
            ? loadKeys
            : loadNotifications,
    );
    setPendingDelete(null);
  };

  const openEvent = (event = null) => {
    setEventForm(
      event
        ? {
            name: event.name,
            description: event.description || "",
            eventDate: String(event.eventDate).slice(0, 10),
            startTime: String(event.startTime).slice(0, 5),
            endTime: String(event.endTime).slice(0, 5),
            location: event.location,
          }
        : {
            name: "",
            description: "",
            eventDate: "",
            startTime: "",
            endTime: "",
            location: "",
          },
    );
    setEditEvent(event || { id: null });
  };

  const saveEvent = async () => {
    const current = editEvent;
    const values = { ...eventForm };
    const saved = await runAction(
      () =>
        current.id
          ? updateAdminEvent(current.id, values)
          : createAdminEvent(values),
      current.id ? "Event updated." : "Event created.",
      loadEvents,
    );
    if (saved) setEditEvent(null);
  };

  const createKey = async () => {
    setRegistrationKey("");
    await runAction(
      async () => {
        const result = await generateAdminRegistrationKey();
        if (!result.ok) throw new Error(result.error || "Could not create key");
        setRegistrationKey(result.data.key);
      },
      "A single-use key was created. Copy it now; it is only shown once.",
      loadKeys,
    );
  };

  const submitNotification = async () => {
    if (!message.trim()) {
      setError("Enter a notification message first.");
      return;
    }
    const sent = await runAction(
      () =>
        sendAdminNotification({
          targetRole,
          targetId,
          message: message.trim(),
        }),
      "Notification sent.",
      loadNotifications,
    );
    if (sent) {
      setMessage("");
      setTargetId(null);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>EVENTHUB CONTROL</Text>
            <Text style={styles.title}>Admin tools</Text>
            <Text style={styles.subtitle}>
              Manage accounts, access, and announcements.
            </Text>
          </View>
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Text style={styles.backText}>Dashboard</Text>
          </Pressable>
        </View>

        <View style={styles.tabs}>
          <Tab
            label="Accounts"
            active={section === "accounts"}
            onPress={() => setSection("accounts")}
          />
          <Tab
            label="Events"
            active={section === "events"}
            onPress={() => setSection("events")}
          />
          <Tab
            label="Invite keys"
            active={section === "keys"}
            onPress={() => setSection("keys")}
          />
          <Tab
            label="Notifications"
            active={section === "notifications"}
            onPress={() => setSection("notifications")}
          />
        </View>

        {error ? (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        ) : null}
        {notice ? (
          <Text accessibilityRole="alert" style={styles.notice}>
            {notice}
          </Text>
        ) : null}
        {loading ? (
          <ActivityIndicator color={teal} style={styles.loader} />
        ) : null}

        {section === "accounts" ? (
          <>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>People</Text>
              <Pressable onPress={openCreateAccount} style={styles.addButton}>
                <Text style={styles.addText}>＋ Add</Text>
              </Pressable>
            </View>
            <Text style={styles.count}>
              {accounts.length}{" "}
              {role === "participant" ? "participants" : "organizers"}
            </Text>
            <View style={styles.segment}>
              <Tab
                label="Participants"
                active={role === "participant"}
                onPress={() => setRole("participant")}
              />
              <Tab
                label="Organizers"
                active={role === "organizer"}
                onPress={() => setRole("organizer")}
              />
            </View>
            {!loading && accounts.length === 0 ? (
              <Empty text="No accounts found." />
            ) : null}
            {accounts.map((account) => (
              <AccountRow
                key={account.id}
                account={account}
                role={role}
                onEdit={() => openEdit(account)}
                onDelete={() =>
                  setPendingDelete({ kind: "account", value: account })
                }
              />
            ))}
          </>
        ) : null}

        {section === "events" ? (
          <>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Events</Text>
              <Text style={styles.count}>{events.length} total</Text>
            </View>
            <Pressable onPress={() => openEvent()} style={styles.primaryButton}>
              <Text style={styles.primaryText}>Create event</Text>
            </Pressable>
            <View style={{ height: 10 }} />
            {events.map((event) => (
              <View key={event.id} style={styles.accountRow}>
                <View style={styles.accountCopy}>
                  <Text style={styles.accountName}>{event.name}</Text>
                  <Text style={styles.accountMeta}>
                    {event.eventDate} · {event.startTime}–{event.endTime} ·{" "}
                    {event.location}
                  </Text>
                </View>
                <Pressable
                  onPress={() => openEvent(event)}
                  style={styles.editButton}
                >
                  <Text style={styles.editText}>Edit</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    setPendingDelete({ kind: "event", value: event })
                  }
                  style={styles.dangerButton}
                >
                  <Text style={styles.dangerText}>Delete</Text>
                </Pressable>
              </View>
            ))}
            {!loading && events.length === 0 ? (
              <Empty text="No events found." />
            ) : null}
          </>
        ) : null}

        {section === "keys" ? (
          <>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Admin registration keys</Text>
            </View>
            <Text style={styles.help}>
              Create single-use keys that expire after 24 hours. The key is
              shown once and is not stored in readable form.
            </Text>
            <Pressable
              disabled={busy}
              onPress={createKey}
              style={[styles.primaryButton, busy && styles.disabled]}
            >
              {busy ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryText}>Generate new key</Text>
              )}
            </Pressable>
            {registrationKey ? (
              <View style={styles.generatedKey}>
                <Text style={styles.keyLabel}>COPY THIS KEY NOW</Text>
                <Text selectable style={styles.keyValue}>
                  {registrationKey}
                </Text>
              </View>
            ) : null}
            {keys.map((item) => (
              <View key={item.id} style={styles.keyRow}>
                <View style={styles.accountCopy}>
                  <Text style={styles.accountName}>Invite key #{item.id}</Text>
                  <Text style={styles.accountMeta}>
                    {item.usedAt
                      ? "Used"
                      : `Expires ${formatDate(item.expiresAt)}`}
                  </Text>
                </View>
                {!item.usedAt ? (
                  <Pressable
                    onPress={() =>
                      setPendingDelete({ kind: "key", value: item })
                    }
                    style={styles.dangerButton}
                  >
                    <Text style={styles.dangerText}>Revoke</Text>
                  </Pressable>
                ) : null}
              </View>
            ))}
            {!loading && keys.length === 0 ? (
              <Empty text="No generated keys yet." />
            ) : null}
          </>
        ) : null}

        {section === "notifications" ? (
          <>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Send notification</Text>
            </View>
            <View style={styles.segment}>
              <Tab
                label="Everyone"
                active={targetRole === "all"}
                onPress={() => {
                  setTargetRole("all");
                  setTargetId(null);
                }}
              />
              <Tab
                label="Participants"
                active={targetRole === "participant"}
                onPress={() => {
                  setTargetRole("participant");
                  setTargetId(null);
                }}
              />
              <Tab
                label="Organizers"
                active={targetRole === "organizer"}
                onPress={() => {
                  setTargetRole("organizer");
                  setTargetId(null);
                }}
              />
            </View>
            {targetRole !== "all" ? (
              <>
                <Text style={styles.fieldLabel}>Send to</Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.recipients}
                >
                  <Pressable
                    onPress={() => setTargetId(null)}
                    style={[
                      styles.recipient,
                      targetId === null && styles.recipientActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.recipientText,
                        targetId === null && styles.recipientTextActive,
                      ]}
                    >
                      All {targetRole}s
                    </Text>
                  </Pressable>
                  {recipientAccounts.map((account) => (
                    <Pressable
                      key={account.id}
                      onPress={() => setTargetId(account.id)}
                      style={[
                        styles.recipient,
                        targetId === account.id && styles.recipientActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.recipientText,
                          targetId === account.id && styles.recipientTextActive,
                        ]}
                      >
                        {account.label}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </>
            ) : null}
            <Text style={styles.fieldLabel}>Message</Text>
            <TextInput
              multiline
              value={message}
              onChangeText={setMessage}
              placeholder="Write a short announcement"
              placeholderTextColor="#71827e"
              style={styles.messageInput}
            />
            <Pressable
              disabled={busy}
              onPress={submitNotification}
              style={[styles.primaryButton, busy && styles.disabled]}
            >
              {busy ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.primaryText}>Send notification</Text>
              )}
            </Pressable>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Sent announcements</Text>
            </View>
            {notifications.map((item) => (
              <View key={item.id} style={styles.notificationRow}>
                <View style={styles.accountCopy}>
                  <Text style={styles.accountName}>
                    {item.targetRole === "all"
                      ? "Everyone"
                      : item.targetId
                        ? `${item.targetRole} #${item.targetId}`
                        : `All ${item.targetRole}s`}
                  </Text>
                  <Text style={styles.notificationMessage}>{item.message}</Text>
                  <Text style={styles.accountMeta}>
                    {formatDate(item.createdAt)}
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    setPendingDelete({ kind: "notification", value: item })
                  }
                  style={styles.dangerButton}
                >
                  <Text style={styles.dangerText}>Delete</Text>
                </Pressable>
              </View>
            ))}
            {!loading && notifications.length === 0 ? (
              <Empty text="No announcements sent yet." />
            ) : null}
          </>
        ) : null}
      </ScrollView>

      <Modal
        visible={Boolean(editAccount)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditAccount(null)}
      >
        <View style={styles.modalScrim}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>
              {editAccount?.id ? `Edit ${role}` : `Create ${role}`}
            </Text>
            {role === "participant" ? (
              <View style={styles.nameFields}>
                <TextInput
                  value={form.firstName || ""}
                  onChangeText={(value) =>
                    setForm({ ...form, firstName: value })
                  }
                  placeholder="First name"
                  style={[styles.input, styles.nameInput]}
                />
                <TextInput
                  value={form.lastName || ""}
                  onChangeText={(value) =>
                    setForm({ ...form, lastName: value })
                  }
                  placeholder="Last name"
                  style={[styles.input, styles.nameInput]}
                />
              </View>
            ) : (
              <TextInput
                value={form.name || ""}
                onChangeText={(value) => setForm({ ...form, name: value })}
                placeholder="Organizer name"
                style={styles.input}
              />
            )}
            <TextInput
              value={form.email || ""}
              onChangeText={(value) => setForm({ ...form, email: value })}
              placeholder="Email"
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
            />
            <TextInput
              value={form.contactNumber || ""}
              onChangeText={(value) =>
                setForm({ ...form, contactNumber: value })
              }
              placeholder="Contact number"
              keyboardType="phone-pad"
              style={styles.input}
            />
            <TextInput
              value={form.password || ""}
              onChangeText={(value) => setForm({ ...form, password: value })}
              placeholder={
                editAccount?.id
                  ? "New password (optional)"
                  : "Password (minimum 8 characters)"
              }
              secureTextEntry
              style={styles.input}
            />
            {editAccount?.id ? (
              <Text style={styles.help}>
                Leave password blank to keep the existing password.
              </Text>
            ) : null}
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setEditAccount(null)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={busy}
                onPress={saveAccount}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryText}>
                  {busy
                    ? "Saving…"
                    : editAccount?.id
                      ? "Save changes"
                      : "Create account"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(editEvent)}
        transparent
        animationType="fade"
        onRequestClose={() => setEditEvent(null)}
      >
        <View style={styles.modalScrim}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>
              {editEvent?.id ? "Edit event" : "Create event"}
            </Text>
            <TextInput
              value={eventForm.name || ""}
              onChangeText={(value) =>
                setEventForm({ ...eventForm, name: value })
              }
              placeholder="Event name"
              style={styles.input}
            />
            <TextInput
              value={eventForm.description || ""}
              onChangeText={(value) =>
                setEventForm({ ...eventForm, description: value })
              }
              placeholder="Description"
              style={styles.input}
            />
            <TextInput
              value={eventForm.eventDate || ""}
              onChangeText={(value) =>
                setEventForm({ ...eventForm, eventDate: value })
              }
              placeholder="Date (YYYY-MM-DD)"
              style={styles.input}
            />
            <View style={styles.nameFields}>
              <TextInput
                value={eventForm.startTime || ""}
                onChangeText={(value) =>
                  setEventForm({ ...eventForm, startTime: value })
                }
                placeholder="Start (HH:MM)"
                style={[styles.input, styles.nameInput]}
              />
              <TextInput
                value={eventForm.endTime || ""}
                onChangeText={(value) =>
                  setEventForm({ ...eventForm, endTime: value })
                }
                placeholder="End (HH:MM)"
                style={[styles.input, styles.nameInput]}
              />
            </View>
            <TextInput
              value={eventForm.location || ""}
              onChangeText={(value) =>
                setEventForm({ ...eventForm, location: value })
              }
              placeholder="Location"
              style={styles.input}
            />
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setEditEvent(null)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={busy}
                onPress={saveEvent}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryText}>
                  {busy ? "Saving…" : "Save event"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={Boolean(pendingDelete)}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingDelete(null)}
      >
        <View style={styles.modalScrim}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Confirm deletion</Text>
            <Text style={styles.confirmCopy}>
              {pendingDelete?.kind === "account"
                ? "Deleting this account also removes database records linked to it, such as tickets, registrations, or events."
                : pendingDelete?.kind === "event"
                  ? "Deleting this event cascades to its ticket types, tickets, registrations, payments, feedback, and notifications."
                  : "This action cannot be undone."}
            </Text>
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setPendingDelete(null)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                disabled={busy}
                onPress={confirmRemoval}
                style={styles.deleteConfirm}
              >
                <Text style={styles.deleteConfirmText}>
                  {busy ? "Deleting…" : "Delete"}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Tab({ label, active, onPress }) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.tab, active && styles.tabActive]}
    >
      <Text style={[styles.tabText, active && styles.tabTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

function AccountRow({ account, role, onEdit, onDelete }) {
  const name =
    role === "participant"
      ? `${account.firstName} ${account.lastName}`
      : account.name;
  return (
    <View style={styles.accountRow}>
      <View style={styles.accountCopy}>
        <Text style={styles.accountName}>{name}</Text>
        <Text style={styles.accountMeta}>
          {account.email} · {account.contactNumber || "No contact"}
        </Text>
      </View>
      <Pressable onPress={onEdit} style={styles.editButton}>
        <Text style={styles.editText}>Edit</Text>
      </Pressable>
      <Pressable onPress={onDelete} style={styles.dangerButton}>
        <Text style={styles.dangerText}>Delete</Text>
      </Pressable>
    </View>
  );
}

function Empty({ text }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}
function accountsForRole(accounts, role) {
  return accounts.map((item) => ({
    ...item,
    label:
      item.label ||
      (role === "participant"
        ? `${item.firstName} ${item.lastName}`
        : item.name),
  }));
}
function formatDate(value) {
  const date = new Date(String(value || "").replace(" ", "T"));
  return Number.isNaN(date.getTime())
    ? String(value || "")
    : date.toLocaleString();
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  content: { padding: 18, paddingBottom: 34 },
  header: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  headerCopy: { flex: 1, minWidth: 0 },
  eyebrow: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: "900",
    marginBottom: 5,
  },
  title: { color: ink, fontSize: 25, fontWeight: "900" },
  subtitle: { color: colors.textMuted, fontSize: 12, marginTop: 5 },
  backButton: {
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    marginLeft: 8,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  backText: { color: colors.text, fontSize: 11, fontWeight: "800" },
  tabs: {
    backgroundColor: colors.borderLight,
    borderRadius: 9,
    flexDirection: "row",
    gap: 4,
    marginBottom: 16,
    padding: 4,
  },
  tab: {
    alignItems: "center",
    borderRadius: 7,
    flex: 1,
    justifyContent: "center",
    minHeight: 38,
    paddingHorizontal: 9,
  },
  tabActive: { backgroundColor: "#fff" },
  tabText: { color: colors.textMuted, fontSize: 11, fontWeight: "800" },
  tabTextActive: { color: colors.primaryDark },
  segment: {
    backgroundColor: colors.borderLight,
    borderRadius: 9,
    flexDirection: "row",
    gap: 4,
    marginBottom: 14,
    padding: 4,
  },
  error: {
    backgroundColor: colors.dangerSoft,
    borderColor: "#E9C6C0",
    borderRadius: 8,
    borderWidth: 1,
    color: colors.dangerDark,
    fontSize: 12,
    marginBottom: 12,
    padding: 11,
  },
  notice: {
    backgroundColor: colors.successSoft,
    borderColor: "#C9DCCB",
    borderRadius: 8,
    borderWidth: 1,
    color: colors.successDark,
    fontSize: 12,
    marginBottom: 12,
    padding: 11,
  },
  loader: { marginVertical: 18 },
  sectionHead: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 11,
    marginTop: 3,
  },
  sectionTitle: { color: ink, fontSize: 17, fontWeight: "900" },
  count: { color: colors.textMuted, fontSize: 11, fontWeight: "700" },
  addButton: {
    backgroundColor: colors.primary,
    borderRadius: 7,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  addText: { color: "#fff", fontSize: 10, fontWeight: "900" },
  accountRow: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: "row",
    gap: 7,
    marginBottom: 8,
    padding: 11,
  },
  accountCopy: { flex: 1, minWidth: 0 },
  accountName: { color: ink, fontSize: 12, fontWeight: "900" },
  accountMeta: { color: colors.textMuted, fontSize: 10, marginTop: 4 },
  editButton: {
    borderColor: colors.primarySoft,
    borderRadius: 7,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  editText: { color: colors.primaryDark, fontSize: 10, fontWeight: "900" },
  dangerButton: {
    borderColor: "#E9C6C0",
    borderRadius: 7,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 7,
  },
  dangerText: { color: colors.danger, fontSize: 10, fontWeight: "900" },
  empty: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 9,
    borderWidth: 1,
    padding: 20,
  },
  emptyText: { color: colors.textMuted, fontSize: 12 },
  help: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 12,
  },
  primaryButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.primary,
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  primaryText: { color: "#fff", fontSize: 11, fontWeight: "900" },
  disabled: { opacity: 0.65 },
  generatedKey: {
    backgroundColor: colors.primarySoft,
    borderColor: "#C8D6CB",
    borderRadius: 9,
    borderWidth: 1,
    marginTop: 12,
    padding: 13,
  },
  keyLabel: {
    color: colors.primaryDark,
    fontSize: 9,
    fontWeight: "900",
    marginBottom: 6,
  },
  keyValue: {
    color: ink,
    fontFamily: "monospace",
    fontSize: 13,
    fontWeight: "800",
  },
  keyRow: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: "row",
    marginTop: 8,
    padding: 11,
  },
  fieldLabel: {
    color: ink,
    fontSize: 11,
    fontWeight: "900",
    marginBottom: 6,
    marginTop: 5,
  },
  recipients: { gap: 7, paddingBottom: 8 },
  recipient: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  recipientActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  recipientText: { color: colors.textMuted, fontSize: 10, fontWeight: "800" },
  recipientTextActive: { color: colors.primaryDark },
  loadRecipients: {
    color: colors.primaryDark,
    fontSize: 10,
    fontWeight: "800",
    marginBottom: 9,
  },
  messageInput: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: ink,
    minHeight: 100,
    padding: 12,
    textAlignVertical: "top",
  },
  notificationRow: {
    alignItems: "flex-start",
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginBottom: 8,
    padding: 11,
  },
  notificationMessage: {
    color: ink,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  modalScrim: {
    alignItems: "center",
    backgroundColor: "rgba(24,35,28,0.52)",
    flex: 1,
    justifyContent: "center",
    padding: 18,
  },
  modal: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    maxWidth: 480,
    padding: 18,
    width: "100%",
  },
  modalTitle: { color: ink, fontSize: 18, fontWeight: "900", marginBottom: 14 },
  input: {
    backgroundColor: colors.background,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: ink,
    flex: 1,
    fontSize: 13,
    marginBottom: 9,
    paddingHorizontal: 11,
    paddingVertical: 10,
  },
  nameFields: { flexDirection: "row", gap: 8 },
  nameInput: { minWidth: 0 },
  modalActions: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "flex-end",
    marginTop: 10,
  },
  cancelButton: {
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 40,
    justifyContent: "center",
    paddingHorizontal: 13,
  },
  cancelText: { color: ink, fontSize: 11, fontWeight: "800" },
  confirmCopy: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  deleteConfirm: {
    alignItems: "center",
    backgroundColor: colors.danger,
    borderRadius: 8,
    justifyContent: "center",
    minHeight: 40,
    paddingHorizontal: 16,
  },
  deleteConfirmText: { color: "#fff", fontSize: 11, fontWeight: "900" },
});

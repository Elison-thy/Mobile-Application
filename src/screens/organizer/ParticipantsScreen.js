import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as participantsApi from "../../api/participants";
import * as eventsApi from "../../api/events";
import { colors } from "../../theme";

const blank = { firstName: "", lastName: "", email: "", contactNumber: "", password: "", eventId: "" };

export default function ParticipantsScreen() {
  const [participants, setParticipants] = useState([]);
  const [events, setEvents] = useState([]);
  const [query, setQuery] = useState("");
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [participantResult, eventResult] = await Promise.all([
        participantsApi.organizerParticipants({ q: query }),
        eventsApi.organizerEvents(),
      ]);
      if (!participantResult.ok) throw new Error(participantResult.error);
      setParticipants(participantResult.data.participants || []);
      if (eventResult.ok) setEvents(eventResult.data.events || []);
      setError("");
    } catch (requestError) {
      setError(requestError.message || "Could not load participants");
    } finally { setLoading(false); }
  }, [query]);

  useEffect(() => { load(); }, [load]);
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const openCreate = () => { setEditing(null); setForm(blank); setShowForm(true); };
  const openEdit = (participant) => { setEditing(participant); setForm({ firstName: participant.first_name, lastName: participant.last_name, email: participant.email, contactNumber: participant.contact_number || "", password: "", eventId: "" }); setShowForm(true); };
  const save = async () => {
    setSaving(true);
    try {
      const result = editing
        ? await participantsApi.updateOrganizerParticipant(editing.id, form)
        : await participantsApi.createOrganizerParticipant(form);
      if (!result.ok) throw new Error(result.error);
      setShowForm(false); setForm(blank); setEditing(null); await load();
      Alert.alert("Saved", editing ? "Participant updated." : "Participant created.");
    } catch (saveError) { Alert.alert("Could not save", saveError.message); }
    finally { setSaving(false); }
  };
  const remove = (participant) => Alert.alert("Delete participant", `Delete ${participant.first_name} ${participant.last_name}?`, [{ text: "Cancel", style: "cancel" }, { text: "Delete", style: "destructive", onPress: async () => { try { const result = await participantsApi.deleteOrganizerParticipant(participant.id); if (!result.ok) throw new Error(result.error); await load(); } catch (deleteError) { Alert.alert("Could not delete", deleteError.message); } } }]);

  return <SafeAreaView style={styles.container}><ScrollView contentContainerStyle={styles.content}>
    <View style={styles.header}><View><Text style={styles.title}>Manage Participants</Text><Text style={styles.subtitle}>{participants.length} participant{participants.length === 1 ? "" : "s"}</Text></View><Pressable style={styles.add} onPress={openCreate}><Text style={styles.addText}>＋ Add</Text></Pressable></View>
    <TextInput value={query} onChangeText={setQuery} onSubmitEditing={load} placeholder="Search name or email" placeholderTextColor={colors.textLight} style={styles.search} />
    {showForm ? <View style={styles.form}><Text style={styles.formTitle}>{editing ? "Edit participant" : "Add participant"}</Text><Field label="First name" value={form.firstName} onChangeText={(value) => update("firstName", value)} /><Field label="Last name" value={form.lastName} onChangeText={(value) => update("lastName", value)} /><Field label="Email" value={form.email} onChangeText={(value) => update("email", value)} keyboardType="email-address" /><Field label="Contact number" value={form.contactNumber} onChangeText={(value) => update("contactNumber", value)} keyboardType="phone-pad" />{!editing ? <><Field label="Temporary password" value={form.password} onChangeText={(value) => update("password", value)} secureTextEntry /><Text style={styles.hint}>Optional event assignment: enter an event ID below.</Text><Field label="Event ID" value={form.eventId} onChangeText={(value) => update("eventId", value)} keyboardType="number-pad" /></> : null}<View style={styles.formActions}><Pressable style={styles.cancel} onPress={() => setShowForm(false)}><Text style={styles.cancelText}>Cancel</Text></Pressable><Pressable style={styles.save} onPress={save} disabled={saving}>{saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.saveText}>Save</Text>}</Pressable></View></View> : null}
    {loading ? <ActivityIndicator color={colors.primary} /> : error ? <Text style={styles.error}>{error}</Text> : participants.length ? participants.map((participant) => <View style={styles.card} key={participant.id}><View style={styles.avatar}><Text style={styles.avatarText}>{(participant.first_name?.[0] || "?").toUpperCase()}</Text></View><View style={styles.copy}><Text style={styles.name}>{participant.first_name} {participant.last_name}</Text><Text style={styles.muted}>✉️ {participant.email}</Text>{participant.contact_number ? <Text style={styles.muted}>📞 {participant.contact_number}</Text> : null}<Text style={styles.events}>🗓️ {participant.event_count} events · 🎟️ {participant.ticket_count} tickets</Text><Text style={styles.eventNames} numberOfLines={2}>{participant.event_names || "No event details"}</Text></View><View style={styles.actions}><Pressable onPress={() => openEdit(participant)}><Text style={styles.edit}>Edit</Text></Pressable><Pressable onPress={() => remove(participant)}><Text style={styles.delete}>Delete</Text></Pressable></View></View>) : <Text style={styles.empty}>No participants have joined your events yet.</Text>}
  </ScrollView></SafeAreaView>;
}
function Field({ label, ...props }) { return <><Text style={styles.label}>{label}</Text><TextInput {...props} placeholderTextColor={colors.textLight} style={styles.input} /></>; }
const styles = StyleSheet.create({ container: { backgroundColor: colors.background, flex: 1 }, content: { padding: 20 }, header: { alignItems: "center", flexDirection: "row", justifyContent: "space-between", marginBottom: 18 }, title: { color: colors.text, fontSize: 25, fontWeight: "900" }, subtitle: { color: colors.textMuted, marginTop: 5 }, add: { backgroundColor: colors.primary, borderRadius: 9, paddingHorizontal: 13, paddingVertical: 10 }, addText: { color: colors.white, fontWeight: "800" }, search: { backgroundColor: colors.white, borderColor: colors.border, borderRadius: 11, borderWidth: 1, color: colors.text, marginBottom: 16, padding: 13 }, form: { backgroundColor: colors.white, borderRadius: 14, marginBottom: 18, padding: 16 }, formTitle: { color: colors.text, fontSize: 17, fontWeight: "900", marginBottom: 7 }, label: { color: colors.text, fontSize: 12, fontWeight: "800", marginTop: 10, marginBottom: 5 }, input: { backgroundColor: colors.background, borderColor: colors.border, borderRadius: 9, borderWidth: 1, color: colors.text, padding: 11 }, hint: { color: colors.textMuted, fontSize: 11, marginTop: 10 }, formActions: { flexDirection: "row", gap: 8, justifyContent: "flex-end", marginTop: 16 }, cancel: { borderColor: colors.border, borderRadius: 9, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 11 }, cancelText: { color: colors.textMuted, fontWeight: "800" }, save: { backgroundColor: colors.primary, borderRadius: 9, paddingHorizontal: 20, paddingVertical: 11 }, saveText: { color: colors.white, fontWeight: "800" }, card: { alignItems: "flex-start", backgroundColor: colors.white, borderRadius: 14, flexDirection: "row", marginBottom: 10, padding: 15 }, avatar: { alignItems: "center", backgroundColor: "#eef2ff", borderRadius: 25, height: 50, justifyContent: "center", marginRight: 12, width: 50 }, avatarText: { color: colors.primary, fontSize: 20, fontWeight: "900" }, copy: { flex: 1 }, name: { color: colors.text, fontSize: 15, fontWeight: "900", marginBottom: 5 }, muted: { color: colors.textMuted, fontSize: 12, marginBottom: 3 }, events: { color: colors.primary, fontSize: 12, fontWeight: "800", marginTop: 6 }, eventNames: { color: colors.textMuted, fontSize: 11, marginTop: 5 }, actions: { gap: 10 }, edit: { color: colors.primary, fontSize: 12, fontWeight: "800" }, delete: { color: colors.danger, fontSize: 12, fontWeight: "800" }, error: { color: colors.danger }, empty: { color: colors.textMuted, paddingVertical: 30, textAlign: "center" } });

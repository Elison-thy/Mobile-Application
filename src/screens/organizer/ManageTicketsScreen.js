import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import EventPicker from "../../components/organizer/EventPicker";
import * as ticketApi from "../../api/tickets";
import * as participantApi from "../../api/participants";
import { colors } from "../../theme";
import { formatCurrency } from "../../utils/format";

const emptyForm = { name: "", price: "", quantityTotal: "", description: "" };

export default function ManageTicketsScreen({ route }) {
  const [event, setEvent] = useState(null);
  const [types, setTypes] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [selectedParticipant, setSelectedParticipant] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [quantity, setQuantity] = useState("1");
  const [method, setMethod] = useState("cash");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!event?.id) return;
    setLoading(true);
    try {
      const [typeResult, ticketResult, participantResult] = await Promise.all([
        ticketApi.organizerTicketTypes(event.id),
        ticketApi.organizerTickets(event.id),
        participantApi.participantsForEvent(event.id),
      ]);
      for (const result of [typeResult, ticketResult, participantResult]) if (!result.ok) throw new Error(result.error || "Could not load ticket data");
      setTypes(typeResult.data.ticketTypes || []);
      setTickets(ticketResult.data.tickets || []);
      setParticipants(participantResult.data.participants || []);
      setError("");
    } catch (loadError) { setError(loadError.message); }
    finally { setLoading(false); }
  }, [event?.id]);

  useEffect(() => { load(); }, [load]);
  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const saveType = async () => {
    if (!form.name.trim() || !form.price || !form.quantityTotal) return Alert.alert("Missing details", "Enter a name, price, and quantity.");
    setSaving(true);
    try {
      const payload = { ...form, name: form.name.trim(), price: Number(form.price), quantityTotal: Number(form.quantityTotal), active: true };
      const result = editingId ? await ticketApi.updateOrganizerTicketType(editingId, payload) : await ticketApi.createOrganizerTicketType(event.id, payload);
      if (!result.ok) throw new Error(result.error || "Could not save ticket type");
      setForm(emptyForm); setEditingId(null); await load();
    } catch (saveError) { Alert.alert("Could not save ticket type", saveError.message); }
    finally { setSaving(false); }
  };

  const editType = (type) => { setEditingId(type.id); setForm({ name: type.name, price: String(type.price), quantityTotal: String(type.quantity_total), description: type.description || "" }); };
  const removeType = (type) => Alert.alert("Deactivate ticket type", `Stop selling ${type.name}? Existing tickets are kept.`, [{ text: "Keep", style: "cancel" }, { text: "Deactivate", style: "destructive", onPress: async () => { const result = await ticketApi.deleteOrganizerTicketType(type.id); if (!result.ok) return Alert.alert("Could not deactivate", result.error); await load(); } }]);

  const issueTicket = async (type) => {
    if (!selectedParticipant) return Alert.alert("Choose a participant", "Select a registered participant before issuing a ticket.");
    setSaving(true);
    try {
      const result = await ticketApi.issueOrganizerTicket({ eventId: event.id, ticketTypeId: type.id, participantId: selectedParticipant.id, quantity: Number(quantity), method });
      if (!result.ok) throw new Error(result.error || "Could not issue ticket");
      Alert.alert("Ticket issued", `Ticket ${result.data.code} is saved and marked paid.`);
      await load();
    } catch (issueError) { Alert.alert("Could not issue ticket", issueError.message); }
    finally { setSaving(false); }
  };

  const refund = (ticket) => Alert.alert("Refund ticket", `Cancel ${ticket.code} and mark its payment refunded?`, [{ text: "Keep ticket", style: "cancel" }, { text: "Refund", style: "destructive", onPress: async () => { const result = await ticketApi.refundOrganizerTicket(ticket.id); if (!result.ok) return Alert.alert("Could not refund", result.error); await load(); } }]);

  return <SafeAreaView style={styles.container}><ScrollView contentContainerStyle={styles.content}>
    <Text style={styles.title}>Ticket management</Text>
    <Text style={styles.subtitle}>Ticket inventory, sales, and refunds</Text>
    <EventPicker value={event} initialId={route.params?.eventId} onChange={setEvent} />
    {!event ? <Text style={styles.muted}>Select an event to manage ticket sales.</Text> : <>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {loading ? <ActivityIndicator color={colors.primary} /> : null}
      <Text style={styles.heading}>{editingId ? "Edit ticket type" : "Add ticket type"}</Text>
      <Field label="Ticket name" value={form.name} onChangeText={(value) => updateForm("name", value)} placeholder="General admission" />
      <View style={styles.row}><Field label="Price" value={form.price} onChangeText={(value) => updateForm("price", value)} keyboardType="decimal-pad" placeholder="0.00" /><Field label="Quantity" value={form.quantityTotal} onChangeText={(value) => updateForm("quantityTotal", value)} keyboardType="number-pad" placeholder="100" /></View>
      <Field label="Description" value={form.description} onChangeText={(value) => updateForm("description", value)} placeholder="Optional details" />
      <Pressable onPress={saveType} disabled={saving} style={styles.primaryButton}><Text style={styles.primaryButtonText}>{saving ? "Saving…" : editingId ? "Save ticket type" : "Create ticket type"}</Text></Pressable>
      {editingId ? <Pressable onPress={() => { setEditingId(null); setForm(emptyForm); }} style={styles.cancelButton}><Text style={styles.cancelText}>Cancel edit</Text></Pressable> : null}

      <Text style={styles.heading}>Ticket types</Text>
      {types.length ? types.map((type) => <View key={type.id} style={styles.card}><View style={styles.between}><View style={styles.flex}><Text style={styles.cardTitle}>{type.name}</Text><Text style={styles.muted}>{formatCurrency(type.price)} · {type.quantity_sold}/{type.quantity_total} sold · {type.active ? "Active" : "Inactive"}</Text></View><Pressable onPress={() => editType(type)}><Text style={styles.link}>Edit</Text></Pressable><Pressable onPress={() => removeType(type)}><Text style={styles.danger}>Stop</Text></Pressable></View>
        {type.active ? <View style={styles.issueRow}><Pressable style={[styles.participantButton, selectedParticipant && styles.selectedButton]} onPress={() => setSelectedParticipant(null)}><Text style={styles.participantButtonText}>{selectedParticipant ? `${selectedParticipant.first_name} ${selectedParticipant.last_name}` : "Select participant below"}</Text></Pressable><TextInput value={quantity} onChangeText={setQuantity} keyboardType="number-pad" style={styles.quantity} /><Pressable onPress={() => issueTicket(type)} disabled={saving} style={styles.smallButton}><Text style={styles.primaryButtonText}>Issue</Text></Pressable></View> : null}
      </View>) : <Text style={styles.muted}>No ticket types yet.</Text>}

      {types.some((type) => type.active) && participants.length ? <><Text style={styles.subheading}>Registered participants</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>{participants.map((person) => <Pressable key={person.id} onPress={() => setSelectedParticipant(person)} style={[styles.chip, selectedParticipant?.id === person.id && styles.selectedButton]}><Text style={[styles.chipText, selectedParticipant?.id === person.id && styles.selectedText]}>{person.first_name} {person.last_name}</Text></Pressable>)}</ScrollView></> : null}

      <Text style={styles.heading}>Issued tickets</Text>
      {tickets.length ? tickets.map((ticket) => <View key={ticket.id} style={styles.ticket}><View style={styles.flex}><Text style={styles.cardTitle}>{ticket.code} · {ticket.ticket_name}</Text><Text style={styles.muted}>{ticket.participant_name} · {ticket.quantity} · {formatCurrency(ticket.total_price)} · {ticket.status}</Text></View>{["paid", "reserved"].includes(ticket.status) ? <Pressable onPress={() => refund(ticket)}><Text style={styles.danger}>Refund</Text></Pressable> : null}</View>) : <Text style={styles.muted}>No tickets have been issued for this event.</Text>}
    </>}
  </ScrollView></SafeAreaView>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { padding: 20, paddingBottom: 44 }, title: { color: colors.text, fontSize: 26, fontWeight: "900" }, subtitle: { color: colors.textMuted, marginBottom: 20, marginTop: 5 }, heading: { color: colors.text, fontSize: 18, fontWeight: "900", marginBottom: 10, marginTop: 22 }, subheading: { color: colors.text, fontSize: 13, fontWeight: "800", marginBottom: 8, marginTop: 12 }, row: { flexDirection: "row", gap: 10 }, flex: { flex: 1 }, label: { color: colors.text, fontSize: 11, fontWeight: "800", marginBottom: 5, marginTop: 8 }, input: { backgroundColor: colors.white, borderColor: colors.border, borderRadius: 9, borderWidth: 1, color: colors.text, padding: 11 }, primaryButton: { alignItems: "center", backgroundColor: colors.primary, borderRadius: 10, marginTop: 12, padding: 13 }, primaryButtonText: { color: colors.white, fontSize: 12, fontWeight: "900" }, cancelButton: { alignItems: "center", padding: 12 }, cancelText: { color: colors.textMuted, fontWeight: "700" }, card: { backgroundColor: colors.white, borderColor: colors.border, borderRadius: 12, borderWidth: 1, marginBottom: 9, padding: 13 }, between: { alignItems: "center", flexDirection: "row", gap: 12 }, cardTitle: { color: colors.text, fontSize: 13, fontWeight: "900" }, muted: { color: colors.textMuted, fontSize: 11, marginTop: 4 }, link: { color: colors.primary, fontSize: 12, fontWeight: "900" }, danger: { color: colors.danger, fontSize: 11, fontWeight: "900", padding: 5 }, issueRow: { alignItems: "center", borderTopColor: colors.border, borderTopWidth: 1, flexDirection: "row", gap: 8, marginTop: 10, paddingTop: 10 }, participantButton: { backgroundColor: colors.background, borderRadius: 8, flex: 1, padding: 9 }, participantButtonText: { color: colors.textMuted, fontSize: 10, fontWeight: "800" }, quantity: { backgroundColor: colors.background, borderRadius: 8, color: colors.text, padding: 8, textAlign: "center", width: 48 }, smallButton: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 9 }, chips: { gap: 7 }, chip: { backgroundColor: colors.white, borderColor: colors.border, borderRadius: 18, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 7 }, chipText: { color: colors.text, fontSize: 11, fontWeight: "700" }, selectedButton: { backgroundColor: colors.primary }, selectedText: { color: colors.white }, ticket: { alignItems: "center", backgroundColor: colors.white, borderColor: colors.border, borderRadius: 10, borderWidth: 1, flexDirection: "row", gap: 8, marginBottom: 7, padding: 12 }, error: { color: colors.danger, marginVertical: 12 },
});

function Field({ label, ...props }) { return <View style={styles.flex}><Text style={styles.label}>{label}</Text><TextInput {...props} placeholderTextColor={colors.textLight} style={styles.input} /></View>; }

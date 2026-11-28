import React, { useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ticketsApi from "../../api/tickets";
import { colors } from "../../theme";

export default function BuyTicketScreen({ route, navigation }) {
  const { eventId, ticketTypeId } = route.params || {};
  const [quantity, setQuantity] = useState("1");
  const [method, setMethod] = useState("cash");
  const [loading, setLoading] = useState(false);

  const buy = async () => {
    setLoading(true);
    try {
      const result = await ticketsApi.buyTicket({ eventId, ticketTypeId, quantity: Number(quantity), method });
      if (!result.ok) throw new Error(result.error);
      Alert.alert("Ticket confirmed", `${result.data.code} is ready in My Tickets.`, [
        { text: "View tickets", onPress: () => navigation.navigate("Tabs", { screen: "Tickets" }) },
      ]);
    } catch (error) {
      Alert.alert("Could not buy ticket", error.message);
    } finally {
      setLoading(false);
    }
  };

  return <SafeAreaView style={styles.container}><View style={styles.content}>
    <Pressable onPress={() => navigation.goBack()}><Text style={styles.back}>‹ Back</Text></Pressable>
    <Text style={styles.title}>Buy Ticket</Text>
    <Text style={styles.subtitle}>Choose how many tickets you need.</Text>
    <Text style={styles.label}>Quantity</Text>
    <TextInput value={quantity} onChangeText={setQuantity} keyboardType="number-pad" style={styles.input} />
    <Text style={styles.label}>Payment method</Text>
    <View style={styles.methods}>{["cash", "card", "bank"].map((item) => <Pressable key={item} style={[styles.method, method === item && styles.selected]} onPress={() => setMethod(item)}><Text style={method === item ? styles.selectedText : styles.methodText}>{item.toUpperCase()}</Text></Pressable>)}</View>
    <Pressable style={styles.button} onPress={buy} disabled={loading}>{loading ? <ActivityIndicator color={colors.white} /> : <Text style={styles.buttonText}>Confirm purchase</Text>}</Pressable>
  </View></SafeAreaView>;
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.background, flex: 1 }, content: { padding: 20 }, back: { color: colors.primary, fontWeight: "800", marginBottom: 20 }, title: { color: colors.text, fontSize: 27, fontWeight: "900" }, subtitle: { color: colors.textMuted, marginBottom: 28, marginTop: 5 }, label: { color: colors.text, fontSize: 12, fontWeight: "800", marginBottom: 7, marginTop: 16 }, input: { backgroundColor: colors.white, borderColor: colors.border, borderRadius: 11, borderWidth: 1, color: colors.text, padding: 14 }, methods: { flexDirection: "row", gap: 8 }, method: { backgroundColor: colors.white, borderColor: colors.border, borderRadius: 9, borderWidth: 1, padding: 12 }, selected: { backgroundColor: colors.accent, borderColor: colors.accent }, methodText: { color: colors.textMuted, fontSize: 11, fontWeight: "800" }, selectedText: { color: colors.white, fontSize: 11, fontWeight: "800" }, button: { alignItems: "center", backgroundColor: colors.accent, borderRadius: 11, marginTop: 30, padding: 15 }, buttonText: { color: colors.white, fontWeight: "800" },
});
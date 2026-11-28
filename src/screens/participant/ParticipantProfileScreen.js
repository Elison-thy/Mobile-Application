import React, { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../../context/AuthContext";
import * as profileApi from "../../api/profile";
import { colors } from "../../theme";

export default function ParticipantProfileScreen() {
  const { user, logout, refreshUser } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [contactNumber, setContactNumber] = useState(user?.contactNumber || "");
  const [saving, setSaving] = useState(false);
  const save = async () => { setSaving(true); try { const result = await profileApi.updateProfile({ firstName, lastName, email, contactNumber }); if (!result.ok) throw new Error(result.error); await refreshUser(); Alert.alert("Saved", "Your profile was updated."); } catch (error) { Alert.alert("Could not save", error.message); } finally { setSaving(false); } };
  return <SafeAreaView style={styles.container}><ScrollView contentContainerStyle={styles.content}><Text style={styles.title}>My Profile</Text><Text style={styles.subtitle}>Manage your participant account.</Text><View style={styles.avatar}><Text style={styles.avatarText}>{(firstName[0] || "?").toUpperCase()}</Text></View><Field label="First name" value={firstName} onChangeText={setFirstName} /><Field label="Last name" value={lastName} onChangeText={setLastName} /><Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" /><Field label="Contact number" value={contactNumber} onChangeText={setContactNumber} keyboardType="phone-pad" /><Pressable style={styles.button} onPress={save} disabled={saving}>{saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.buttonText}>Save profile</Text>}</Pressable><Pressable style={styles.logout} onPress={logout}><Text style={styles.logoutText}>Log out</Text></Pressable></ScrollView></SafeAreaView>;
}
function Field({ label, ...props }) { return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput {...props} placeholderTextColor={colors.textLight} style={styles.input} /></View>; }
const styles = StyleSheet.create({ container: { flex: 1, backgroundColor: colors.background }, content: { padding: 20 }, title: { color: colors.text, fontSize: 26, fontWeight: "900" }, subtitle: { color: colors.textMuted, marginBottom: 20, marginTop: 5 }, avatar: { alignItems: "center", alignSelf: "center", backgroundColor: colors.accent, borderRadius: 42, height: 84, justifyContent: "center", marginBottom: 24, width: 84 }, avatarText: { color: colors.white, fontSize: 36, fontWeight: "900" }, field: { marginBottom: 14 }, label: { color: colors.text, fontSize: 12, fontWeight: "800", marginBottom: 6 }, input: { backgroundColor: colors.white, borderColor: colors.border, borderRadius: 11, borderWidth: 1, color: colors.text, padding: 13 }, button: { alignItems: "center", backgroundColor: colors.accent, borderRadius: 11, marginTop: 8, padding: 14 }, buttonText: { color: colors.white, fontWeight: "800" }, logout: { alignItems: "center", marginTop: 18, padding: 12 }, logoutText: { color: colors.danger, fontWeight: "800" } });
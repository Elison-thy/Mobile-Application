import * as DocumentPicker from "expo-document-picker";
import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as resourcesApi from "../../api/resources";
import EventPicker from "../../components/organizer/EventPicker";
import { colors } from "../../theme";

export default function ResourcesScreen({ route }) {
  const [event, setEvent] = useState(null);
  const [resources, setResources] = useState([]);
  const [file, setFile] = useState(null);
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    if (!event?.id) return;
    setLoading(true);
    try {
      const result = await resourcesApi.organizerResources(event.id);
      if (!result.ok) throw new Error(result.error);
      setResources(result.data.resources || []);
    } catch (error) {
      Alert.alert("Could not load resources", error.message);
    } finally {
      setLoading(false);
    }
  }, [event?.id]);

  useEffect(() => {
    load();
  }, [load]);

  const chooseFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "*/*",
      copyToCacheDirectory: true,
    });
    if (!result.canceled) setFile(result.assets[0]);
  };

  const upload = async () => {
    if (!event || !file)
      return Alert.alert(
        "Select a file",
        "Choose an event and a resource file to upload.",
      );
    setUploading(true);
    try {
      const form = new FormData();
      if (Platform.OS === "web" && file.file)
        form.append("file", file.file, file.name);
      else
        form.append("file", {
          uri: file.uri,
          name: file.name,
          type: file.mimeType || "application/octet-stream",
        });
      form.append("name", file.name);
      form.append("description", description);
      const result = await resourcesApi.uploadOrganizerResource(event.id, form);
      if (!result.ok) throw new Error(result.error || "Upload failed");
      setFile(null);
      setDescription("");
      await load();
    } catch (error) {
      Alert.alert("Upload failed", error.message);
    } finally {
      setUploading(false);
    }
  };

  const remove = (resource) =>
    Alert.alert("Delete resource", `Remove ${resource.name}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          const result = await resourcesApi.deleteOrganizerResource(
            resource.id,
          );
          if (!result.ok) return Alert.alert("Could not delete", result.error);
          await load();
        },
      },
    ]);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topNav}>
          <Text style={styles.brand}>EventHub</Text>
          <Text style={styles.heading}>Event resources</Text>
        </View>

        <Text style={styles.subtitle}>
          Upload materials for your event team
        </Text>
        <EventPicker
          value={event}
          initialId={route.params?.eventId}
          onChange={setEvent}
        />

        <Pressable onPress={chooseFile} style={styles.pick}>
          <Text style={styles.pickText}>
            {file ? file.name : "Choose a document"}
          </Text>
        </Pressable>

        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="Description (optional)"
          placeholderTextColor={colors.textLight}
          style={styles.input}
        />

        <Pressable
          onPress={upload}
          disabled={!file || uploading}
          style={[styles.upload, (!file || uploading) && styles.disabled]}
        >
          {uploading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.uploadText}>Upload resource</Text>
          )}
        </Pressable>

        <Text style={styles.heading}>Uploaded files</Text>
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : resources.length ? (
          resources.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.flex}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.muted}>
                  {item.description ||
                    String(item.uploaded_at || "").slice(0, 10)}
                </Text>
              </View>
              <Pressable onPress={() => remove(item)}>
                <Text style={styles.delete}>Remove</Text>
              </Pressable>
            </View>
          ))
        ) : (
          <Text style={styles.empty}>
            {event
              ? "No resources uploaded."
              : "Select an event to manage its files."}
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 36 },
  topNav: {
    backgroundColor: "#1e1b4b",
    borderRadius: 18,
    marginBottom: 16,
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
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginBottom: 20,
    marginTop: 5,
  },
  pick: {
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.primary,
    borderRadius: 11,
    borderStyle: "dashed",
    borderWidth: 1,
    padding: 20,
  },
  pickText: { color: colors.primary, fontSize: 12, fontWeight: "900" },
  input: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 9,
    borderWidth: 1,
    color: colors.text,
    marginTop: 10,
    padding: 12,
  },
  upload: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 10,
    marginTop: 10,
    padding: 13,
  },
  uploadText: { color: colors.white, fontSize: 11, fontWeight: "900" },
  disabled: { opacity: 0.45 },
  heading: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "900",
    marginBottom: 10,
    marginTop: 23,
  },
  card: {
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    marginBottom: 8,
    padding: 12,
  },
  flex: { flex: 1 },
  name: { color: colors.text, fontSize: 12, fontWeight: "900" },
  muted: { color: colors.textMuted, fontSize: 10, marginTop: 5 },
  delete: { color: colors.danger, fontSize: 10, fontWeight: "900" },
  empty: { color: colors.textMuted, paddingVertical: 24, textAlign: "center" },
});

import { Platform, Share } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

export function toCsv(headers, rows) {
  const quote = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
  return [headers.map(quote).join(","), ...rows.map((row) => row.map(quote).join(","))].join("\n");
}

export async function shareCsv(title, csv) {
  if (Platform.OS === "web") {
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${String(title).replace(/[^a-z0-9_-]+/gi, "-").toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    return;
  }
  const filename = `${String(title).replace(/[^a-z0-9_-]+/gi, "-").toLowerCase()}.csv`;
  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  file.write(csv);
  if (await Sharing.isAvailableAsync()) {
    return Sharing.shareAsync(file.uri, { dialogTitle: title, mimeType: "text/csv", UTI: "public.comma-separated-values-text" });
  }
  return Share.share({ title, message: csv });
}

export async function exportPdf(title, html) {
  const safeTitle = String(title).replace(/[<>]/g, "");
  const document = `<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{font-family:Arial,sans-serif;color:#1f2937;padding:28px}h1{font-size:22px}table{border-collapse:collapse;width:100%;font-size:11px}th,td{border-bottom:1px solid #d1d5db;padding:8px;text-align:left}th{background:#f3f4f6}</style></head><body><h1>${safeTitle}</h1>${html}</body></html>`;
  const { uri } = await Print.printToFileAsync({ html: document });
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: "application/pdf", UTI: ".pdf" });
  return uri;
}
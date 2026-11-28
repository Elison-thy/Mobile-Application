import client from "./client";

export async function getAuditLogs({ limit = 40, offset = 0, q = "" } = {}) {
  const res = await client.get("/admin/audit-logs", { params: { limit, offset, q } });
  return res.data;
}
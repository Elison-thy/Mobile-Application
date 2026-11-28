import client from "./client";
export const uploadProof = async (formData) =>
  (await client.post("/payments/upload_proof.php", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  })).data;
export const pendingPayments = async () => (await client.get("/payments/pending.php")).data;
export const approvePayment = async (id) => (await client.post("/payments/approve.php", { id })).data;
export const rejectPayment = async (id) => (await client.post("/payments/reject.php", { id })).data;
export const organizerPayments = async () => (await client.get("/organizer/payments")).data;

import client from "./client";
export const uploadAvatar = async (formData) =>
  (await client.post("/upload/avatar.php", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  })).data;

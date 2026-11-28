import client from "./client";
export const updateProfile = async (data) => (await client.put("/participant/profile", data)).data;
export const changePassword = async (current, newPass) =>
  (await client.put("/participant/password", { currentPassword: current, newPassword: newPass })).data;

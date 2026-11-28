import client from "./client";

export const adminDashboard = async () => {
  const res = await client.get("/admin/dashboard");
  return res.data;
};

export const listAdminEvents = async () =>
  (await client.get("/admin/events")).data;

export const createAdminEvent = async (data) =>
  (await client.post("/admin/events", data)).data;

export const updateAdminEvent = async (id, data) =>
  (await client.put(`/admin/events/${id}`, data)).data;

export const deleteAdminEvent = async (id) =>
  (await client.delete(`/admin/events/${id}`)).data;

export const listAdminAccounts = async (role) =>
  (await client.get("/admin/accounts", { params: { role } })).data;

export const createAdminAccount = async (role, data) =>
  (await client.post(`/admin/accounts/${role}`, data)).data;

export const updateAdminAccount = async (role, id, data) =>
  (await client.put(`/admin/accounts/${role}/${id}`, data)).data;

export const deleteAdminAccount = async (role, id) =>
  (await client.delete(`/admin/accounts/${role}/${id}`)).data;

export const generateAdminRegistrationKey = async () =>
  (await client.post("/admin/registration-keys")).data;

export const listAdminRegistrationKeys = async () =>
  (await client.get("/admin/registration-keys")).data;

export const revokeAdminRegistrationKey = async (id) =>
  (await client.delete(`/admin/registration-keys/${id}`)).data;

export const listAdminNotifications = async () =>
  (await client.get("/admin/notifications")).data;

export const sendAdminNotification = async (data) =>
  (await client.post("/admin/notifications", data)).data;

export const deleteAdminNotification = async (id) =>
  (await client.delete(`/admin/notifications/${id}`)).data;

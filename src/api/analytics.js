import client from "./client";
export const dashboard = async () => (await client.get("/analytics/dashboard.php")).data;
export const weekly = async (week) => (await client.get(`/analytics/weekly.php?week=${week || ""}`)).data;
export const earnings = async (params = {}) => (await client.get("/analytics/earnings.php", { params })).data;
export const organizerWeekly = async (start) => (await client.get("/organizer/weekly", { params: { start } })).data;
export const organizerEarnings = async (params = {}) => (await client.get("/organizer/earnings", { params })).data;

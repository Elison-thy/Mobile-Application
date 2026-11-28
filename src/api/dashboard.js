import client from "./client";

export const participantDashboard = async () =>
  (await client.get("/participant/dashboard")).data;

export const organizerDashboard = async () =>
  (await client.get("/organizer/dashboard")).data;
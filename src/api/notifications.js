import client from "./client";
export const list = async () =>
  (await client.get("/participant/notifications")).data;
export const markRead = async (id) =>
  (await client.post(`/participant/notifications/${id}/read`)).data;
export const markAllRead = async () =>
  (await client.post("/participant/notifications/read-all")).data;
export const send = async (eventID, message) =>
  (await client.post("/notifications/send.php", { eventID, message })).data;
export const sendOrganizerNotification = async (eventID, message) =>
  (await client.post(`/organizer/events/${eventID}/notifications`, { message }))
    .data;
export const organizerList = async () =>
  (await client.get("/organizer/notifications")).data;
export const organizerMarkRead = async (id) =>
  (await client.post(`/organizer/notifications/${id}/read`)).data;
export const organizerMarkAllRead = async () =>
  (await client.post("/organizer/notifications/read-all")).data;

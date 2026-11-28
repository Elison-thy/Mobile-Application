import client from "./client";
export const listStickers = async () => (await client.get("/stickers/list.php")).data;
export const toggleSticker = async (eventID, stickerID) =>
  (await client.post("/stickers/toggle.php", { eventID, stickerID })).data;
export const organizerEventStickers = async (eventID) =>
  (await client.get(`/organizer/events/${eventID}/stickers`)).data;

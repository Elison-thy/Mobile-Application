import client from "./client";
export const list = async () => (await client.get("/participant/wishlist")).data;
export const toggle = async (eventId) => (await client.post("/participant/wishlist/toggle", { eventId })).data;

import client from "./client";
export const submit = async (eventID, rating, text) =>
  (await client.post("/participant/feedback", { eventId: eventID, rating, text })).data;
export const listForEvent = async (eventID) =>
  (await client.get(`/participant/events/${eventID}`)).data;
export const myFeedback = async () => (await client.get("/participant/feedback")).data;

import client from "./client";
export const organizerParticipants = async (params = {}) =>
  (await client.get("/organizer/participants", { params })).data;
export const createOrganizerParticipant = async (data) =>
  (await client.post("/organizer/participants", data)).data;
export const updateOrganizerParticipant = async (id, data) =>
  (await client.put(`/organizer/participants/${id}`, data)).data;
export const deleteOrganizerParticipant = async (id) =>
  (await client.delete(`/organizer/participants/${id}`)).data;
export const listForEvent = async (eventID) =>
  (await client.get(`/organizer/events/${eventID}/participants`)).data;
export const participantsForEvent = listForEvent;
export const checkIn = async (ticketID) =>
  (await client.post("/participants/check_in.php", { ticketID })).data;

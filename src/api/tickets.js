import client from "./client";
export const listTypes = async (eventID) =>
  (await client.get(`/participant/events/${eventID}`)).data;
export const createType = async (data) =>
  (await client.post("/tickets/create_type.php", data)).data;
export const deleteType = async (id) =>
  (await client.post("/tickets/delete_type.php", { id })).data;
export const sellTicket = async (data) =>
  (await client.post("/tickets/sell.php", data)).data;
export const buyTicket = async (data) =>
  (await client.post("/participant/tickets/buy", data)).data;
export const myTickets = async () =>
  (await client.get("/participant/tickets")).data;
export const cancelTicket = async (id) =>
  (await client.post(`/participant/tickets/${id}/cancel`)).data;
export const organizerTicketTypes = async (eventID) =>
  (await client.get(`/organizer/events/${eventID}/ticket-types`)).data;
export const organizerTickets = async (eventID) =>
  (await client.get(`/organizer/events/${eventID}/tickets`)).data;
export const createOrganizerTicketType = async (eventID, data) =>
  (await client.post(`/organizer/events/${eventID}/ticket-types`, data)).data;
export const updateOrganizerTicketType = async (id, data) =>
  (await client.put(`/organizer/ticket-types/${id}`, data)).data;
export const deleteOrganizerTicketType = async (id) =>
  (await client.delete(`/organizer/ticket-types/${id}`)).data;
export const issueOrganizerTicket = async (data) =>
  (await client.post("/organizer/tickets/issue", data)).data;
export const refundOrganizerTicket = async (id) =>
  (await client.post(`/organizer/tickets/${id}/refund`)).data;

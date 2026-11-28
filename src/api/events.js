import client from "./client";

export const listEvents = async (params = {}) =>
  (await client.get("/events", { params })).data;

export const getEvents = listEvents;

export const getEvent = async (eventId) =>
  (await client.get(`/events/${eventId}`)).data;

export const organizerEvents = async () =>
  (await client.get("/organizer/events")).data;

export const createEvent = async (data) =>
  (await client.post("/organizer/events", data)).data;

export const updateEvent = async (id, data) =>
  (await client.put(`/organizer/events/${id}`, data)).data;

export const deleteEvent = async (id) =>
  (await client.delete(`/organizer/events/${id}`)).data;

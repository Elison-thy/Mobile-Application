import client from "./client";

export const organizerResources = async (eventID) =>
	(await client.get(`/organizer/events/${eventID}/resources`)).data;
export const uploadOrganizerResource = async (eventID, formData) =>
	(await client.post(`/organizer/events/${eventID}/resources`, formData)).data;
export const deleteOrganizerResource = async (id) =>
	(await client.delete(`/organizer/resources/${id}`)).data;

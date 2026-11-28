import client from "./client";
export const listCategories = async () => (await client.get("/categories/list.php")).data;
export const createCategory = async (name, description = "") =>
  (await client.post("/categories/create.php", { name, description })).data;

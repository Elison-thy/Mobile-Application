import client from "./client";
export const login = async (email, password, role) => {
  const res = await client.post("/auth/login", { email, password, role });
  return res.data;
};
export const register = async (role, data) => {
  const res = await client.post("/auth/register", { ...data, role });
  return res.data;
};
export const logout = async () => {
  const res = await client.post("/auth/logout");
  return res.data;
};
export const me = async () => {
  const res = await client.get("/me");
  return res.data;
};

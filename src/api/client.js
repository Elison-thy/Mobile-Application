import axios from "axios";
import Constants from "expo-constants";
import { API_TIMEOUT, STORAGE_KEYS } from "../utils/constants";
import { getData, removeData } from "../utils/storage";

const developmentHost = Constants.expoConfig?.hostUri?.split(":")[0];
const defaultBaseUrl =
  __DEV__ && developmentHost
    ? `http://${developmentHost}:3000/api`
    : "http://localhost:3000/api";
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || defaultBaseUrl;

const client = axios.create({
  baseURL: BASE_URL,
  timeout: API_TIMEOUT,
  headers: { "Content-Type": "application/json", Accept: "application/json" },
});

client.interceptors.request.use(async (config) => {
  const token = await getData(STORAGE_KEYS.TOKEN);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401) {
      await removeData(STORAGE_KEYS.TOKEN);
      await removeData(STORAGE_KEYS.USER);
    }
    return Promise.reject(err);
  },
);

export default client;
export { BASE_URL };

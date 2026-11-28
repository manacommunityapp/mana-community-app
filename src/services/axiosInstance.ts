import axios from "axios";
import { safeStorage, STORAGE_KEYS } from "../utils/storage";

const axiosInstance = axios.create({
  baseURL: "/api",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
    "X-Platform": "web",
  },
});

axiosInstance.interceptors.request.use((config) => {
  const token = safeStorage.getItem(STORAGE_KEYS.TOKEN);
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default axiosInstance;

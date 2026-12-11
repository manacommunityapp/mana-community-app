import axios from "axios";
import { installAxiosContextInterceptor } from "./common/apiClient";

const axiosInstance = axios.create({
  baseURL: "/api",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
    "X-Platform": "web",
  },
});

installAxiosContextInterceptor(axiosInstance);

export default axiosInstance;

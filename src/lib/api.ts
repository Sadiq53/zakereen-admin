import axios from "axios";
import { getSession, signOut } from "next-auth/react";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080/api/v1";

const api = axios.create({
  baseURL: API_BASE_URL,
});

let isHandlingUnauthorized = false;

api.interceptors.request.use(async (config) => {
  const session = await getSession();
  if (session?.user?.accessToken) {
    config.headers.Authorization = `Bearer ${session.user.accessToken}`;
  }
  if ((config.baseURL || API_BASE_URL).includes("ngrok")) {
    config.headers["ngrok-skip-browser-warning"] = "true";
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (
      error?.response?.status === 401 &&
      typeof window !== "undefined" &&
      !isHandlingUnauthorized
    ) {
      isHandlingUnauthorized = true;
      try {
        await signOut({ callbackUrl: "/login" });
      } finally {
        setTimeout(() => {
          isHandlingUnauthorized = false;
        }, 3000);
      }
    }
    return Promise.reject(error);
  }
);

export default api;

"use client";

import { useEffect } from "react";
import { io } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";

export function RealtimeProvider() {
  const queryClient = useQueryClient();
  const { data: session, status } = useSession();
  const accessToken = session?.user?.accessToken;
  const tenantId = session?.user?.tenantId;

  useEffect(() => {
    if (status !== "authenticated" || !accessToken) {
      return;
    }

    const SOCKET_URL =
      process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/v1\/?$/, "") ||
      "http://localhost:8080";

    const socketInstance = io(SOCKET_URL, {
      auth: { token: accessToken },
      transports: ["polling", "websocket"],
      reconnectionAttempts: 5,
      ...(SOCKET_URL.includes("ngrok")
        ? { extraHeaders: { "ngrok-skip-browser-warning": "true" } }
        : {}),
    });

    socketInstance.on("connect", () => {
      if (tenantId) {
        socketInstance.emit("joinTenant", tenantId);
      }
    });

    socketInstance.on("connect_error", (err) => {
      if (err?.message?.toLowerCase().includes("authentication")) {
        socketInstance.disconnect();
      }
    });

    const invalidateAll = () => {
      queryClient.invalidateQueries({ queryKey: ["tenants"] });
      queryClient.invalidateQueries({ queryKey: ["global-stats"] });
      queryClient.invalidateQueries({ queryKey: ["tenantStats"] });
      queryClient.invalidateQueries({ queryKey: ["tenant-stats-overview"] });
    };

    // Listen for global & tenant updates
    socketInstance.on("tenantUpdated", invalidateAll);
    socketInstance.on("occasion:created", invalidateAll);
    socketInstance.on("occasion:updated", invalidateAll);
    socketInstance.on("user:created", invalidateAll);
    socketInstance.on("user:updated", invalidateAll);

    return () => {
      socketInstance.disconnect();
    };
  }, [queryClient, status, accessToken, tenantId]);

  return null;
}

"use client";

import { useEffect, useState } from "react";
import { io, Socket } from "socket.io-client";
import { useQueryClient } from "@tanstack/react-query";

export function RealtimeProvider() {
  const queryClient = useQueryClient();
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    // Assuming backend runs on NEXT_PUBLIC_API_URL or defaults to localhost:8080
    const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api/v1', '') || "http://localhost:8080";
    
    const socketInstance = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      reconnectionAttempts: 5,
    });

    socketInstance.on("connect", () => {
      console.log("Connected to Realtime Backend", socketInstance.id);
    });

    // Listen for global tenant updates
    socketInstance.on("tenantUpdated", () => {
      console.log("Tenant data updated. Invalidating queries...");
      queryClient.invalidateQueries({ queryKey: ["tenants"] });
      queryClient.invalidateQueries({ queryKey: ["global-stats"] });
      queryClient.invalidateQueries({ queryKey: ["tenantStats"] });
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, [queryClient]);

  // We can render a connection status indicator or just return null
  // We'll return null to keep this purely logical, as the layout has its own UI
  return null;
}

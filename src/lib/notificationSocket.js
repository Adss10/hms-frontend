import { Client } from "@stomp/stompjs";
import { tokenStore } from "./apiClient";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8087/api/v1";

// .../api/v1 -> ws(s)://host:port/ws - the STOMP endpoint lives at the
// server root (see WebSocketConfig on the backend), not under /api/v1.
function wsUrl() {
  const httpBase = API_BASE_URL.replace(/\/api\/v1\/?$/, "");
  return httpBase.replace(/^http/, "ws") + "/ws";
}

// Real-time push, additive to NotificationBell.jsx's own polling (which
// stays on as a fallback - see its comment). Plain WebSocket, no SockJS.
// The JWT can't ride the HTTP upgrade request (browsers don't allow custom
// headers there) so it's sent in the STOMP CONNECT frame's own headers
// instead - see WebSocketConfig's ChannelInterceptor on the backend for the
// matching auth check.
export function connectNotificationSocket(onMessage) {
  const token = tokenStore.get();
  if (!token) return null;

  const client = new Client({
    brokerURL: wsUrl(),
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 5000,
    onConnect: () => {
      client.subscribe("/user/queue/notifications", (frame) => {
        onMessage(JSON.parse(frame.body));
      });
    },
  });
  client.activate();
  return client;
}

export function disconnectNotificationSocket(client) {
  client?.deactivate();
}

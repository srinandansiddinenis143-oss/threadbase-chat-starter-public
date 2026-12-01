import { useCallback, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "../auth/AuthContext.jsx";

export function useSocket(roomId) {
  const { token } = useAuth();
  const [messages, setMessages] = useState([]);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (!token) return;

    // The token travels in the handshake and arrives as socket.handshake.auth.token.
    const s = io(import.meta.env.VITE_SOCKET_URL, { auth: { token } });
    setSocket(s);

    // Join the room on every (re)connect so a dropped connection rejoins it.
    const onConnect = () => s.emit("room:join", roomId);
    const onMessage = (msg) => setMessages((prev) => [...prev, msg]);
    const onConnectError = (err) => console.error("[useSocket] connect error:", err.message);

    s.on("connect", onConnect);
    s.on("chat:message", onMessage);
    s.on("connect_error", onConnectError);

    return () => {
      s.off("connect", onConnect);
      s.off("chat:message", onMessage);
      s.off("connect_error", onConnectError);
      s.disconnect();
      setSocket(null);
      setMessages([]);
    };
  }, [token, roomId]);

  const sendMessage = useCallback(
    (text) => socket?.emit("chat:message", { roomId, text }),
    [socket, roomId]
  );

  return { messages, sendMessage };
}

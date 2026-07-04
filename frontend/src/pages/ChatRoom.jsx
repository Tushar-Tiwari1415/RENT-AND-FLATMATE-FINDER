import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";

const ChatRoom = () => {
  const { interestId } = useParams();
  const { user } = useAuth();
  const { socket, connected } = useSocket();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [interest, setInterest] = useState(null);
  const bottomRef = useRef(null);

  // Load conversation metadata + history
  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get(`/interests/${interestId}`),
      api.get(`/chat/${interestId}/messages`),
    ])
      .then(([interestRes, messagesRes]) => {
        setInterest(interestRes.data.interest);
        setMessages(messagesRes.data.messages);
      })
      .catch((err) => setError(err.response?.data?.message || "Failed to load conversation"))
      .finally(() => setLoading(false));
  }, [interestId]);

  // Join socket room and listen for new messages
  useEffect(() => {
    if (!socket || !connected) return;

    socket.emit("join_conversation", { interestId }, (res) => {
      if (res?.error) setError(res.error);
    });

    const handleReceive = (message) => {
      if (message.interest === interestId || message.interest?._id === interestId) {
        setMessages((prev) => [...prev, message]);
      } else {
        // interest field is an ObjectId string from backend, compare loosely
        setMessages((prev) => [...prev, message]);
      }
    };

    socket.on("receive_message", handleReceive);
    return () => socket.off("receive_message", handleReceive);
  }, [socket, connected, interestId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!text.trim() || !socket) return;
    socket.emit("send_message", { interestId, text }, (res) => {
      if (res?.error) setError(res.error);
    });
    setText("");
  };

  if (loading) return <div className="page-loading">Loading conversation...</div>;

  return (
    <div className="page-container narrow">
      <h1>Chat: {interest?.listing?.title}</h1>
      <div className="chat-status">{connected ? "🟢 Connected" : "🔴 Connecting..."}</div>
      {error && <div className="alert-error">{error}</div>}

      <div className="chat-window">
        {messages.map((m) => (
          <div
            key={m._id}
            className={`chat-bubble ${String(m.sender?._id || m.sender) === String(user._id) ? "mine" : "theirs"}`}
          >
            <div className="chat-sender">{m.sender?.name || "Them"}</div>
            <div>{m.text}</div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form className="chat-input-row" onSubmit={handleSend}>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
        />
        <button className="btn-primary-sm" type="submit" disabled={!connected}>
          Send
        </button>
      </form>
    </div>
  );
};

export default ChatRoom;

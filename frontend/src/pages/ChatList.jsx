import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const ChatList = () => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/chat/conversations")
      .then((res) => setConversations(res.data.conversations))
      .catch((err) => setError(err.response?.data?.message || "Failed to load conversations"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loading">Loading...</div>;

  return (
    <div className="page-container narrow">
      <h1>My Chats</h1>
      {error && <div className="alert-error">{error}</div>}
      {conversations.length === 0 ? (
        <p>No active conversations yet. Chats unlock once an interest request is accepted.</p>
      ) : (
        <div className="conversation-list">
          {conversations.map((c) => (
            <Link key={c._id} to={`/chat/${c._id}`} className="conversation-item">
              <div>
                <strong>{c.listing?.title}</strong>
                <div className="interest-meta">
                  With: {user.role === "owner" ? c.tenant?.name : c.owner?.name}
                </div>
              </div>
              <span className="btn-link">Open →</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default ChatList;

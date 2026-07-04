const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Interest = require("../models/Interest");
const Message = require("../models/Message");

const initChatSocket = (io) => {
  // Authenticate socket connections using the same JWT used for REST auth
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Authentication required"));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");
      if (!user || !user.isActive) return next(new Error("Invalid user"));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error("Authentication failed"));
    }
  });

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.id} (user ${socket.user._id})`);

    // Join a conversation room, scoped by Interest ID (only after interest is accepted)
    socket.on("join_conversation", async ({ interestId }, callback) => {
      try {
        const interest = await Interest.findById(interestId);
        if (!interest) return callback?.({ error: "Conversation not found" });
        if (interest.status !== "accepted") {
          return callback?.({ error: "Chat is only available once interest has been accepted" });
        }

        const isParticipant =
          String(interest.tenant) === String(socket.user._id) ||
          String(interest.owner) === String(socket.user._id);
        if (!isParticipant) return callback?.({ error: "Not authorized for this conversation" });

        socket.join(`interest_${interestId}`);
        callback?.({ success: true });
      } catch (err) {
        callback?.({ error: "Failed to join conversation" });
      }
    });

    // Send a message; persisted to DB then broadcast to the room
    socket.on("send_message", async ({ interestId, text }, callback) => {
      try {
        if (!text || !text.trim()) return callback?.({ error: "Message cannot be empty" });

        const interest = await Interest.findById(interestId);
        if (!interest) return callback?.({ error: "Conversation not found" });
        if (interest.status !== "accepted") {
          return callback?.({ error: "Chat is only available once interest has been accepted" });
        }

        const isParticipant =
          String(interest.tenant) === String(socket.user._id) ||
          String(interest.owner) === String(socket.user._id);
        if (!isParticipant) return callback?.({ error: "Not authorized for this conversation" });

        const message = await Message.create({
          interest: interestId,
          sender: socket.user._id,
          text: text.trim(),
        });

        const populated = await message.populate("sender", "name role");

        io.to(`interest_${interestId}`).emit("receive_message", populated);
        callback?.({ success: true, message: populated });
      } catch (err) {
        callback?.({ error: "Failed to send message" });
      }
    });

    socket.on("typing", ({ interestId }) => {
      socket.to(`interest_${interestId}`).emit("user_typing", { userId: socket.user._id });
    });

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.id}`);
    });
  });
};

module.exports = initChatSocket;

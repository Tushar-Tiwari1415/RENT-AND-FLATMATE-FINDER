const Interest = require("../models/Interest");
const Message = require("../models/Message");

const assertChatAccess = async (interestId, userId) => {
  const interest = await Interest.findById(interestId);
  if (!interest) {
    const err = new Error("Conversation not found");
    err.status = 404;
    throw err;
  }
  if (interest.status !== "accepted") {
    const err = new Error("Chat is only available once interest has been accepted");
    err.status = 403;
    throw err;
  }
  const isParticipant =
    String(interest.tenant) === String(userId) || String(interest.owner) === String(userId);
  if (!isParticipant) {
    const err = new Error("Not authorized to access this conversation");
    err.status = 403;
    throw err;
  }
  return interest;
};

// @route GET /api/chat/:interestId/messages
const getMessages = async (req, res) => {
  try {
    await assertChatAccess(req.params.interestId, req.user._id);
    const messages = await Message.find({ interest: req.params.interestId })
      .populate("sender", "name role")
      .sort({ createdAt: 1 });
    res.json({ messages });
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
};

// @route GET /api/chat/conversations  (list accepted interests for the logged in user, i.e. their chat threads)
const getConversations = async (req, res) => {
  try {
    const filter =
      req.user.role === "owner" ? { owner: req.user._id, status: "accepted" } : { tenant: req.user._id, status: "accepted" };

    const conversations = await Interest.find(filter)
      .populate("listing", "title location")
      .populate("tenant", "name")
      .populate("owner", "name")
      .sort({ updatedAt: -1 });

    res.json({ conversations });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch conversations", error: err.message });
  }
};

module.exports = { getMessages, getConversations, assertChatAccess };

const express = require("express");
const { getMessages, getConversations } = require("../controllers/chatController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.get("/conversations", protect, getConversations);
router.get("/:interestId/messages", protect, getMessages);

module.exports = router;

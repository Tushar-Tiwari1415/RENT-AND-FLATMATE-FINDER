const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    interest: { type: mongoose.Schema.Types.ObjectId, ref: "Interest", required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

messageSchema.index({ interest: 1, createdAt: 1 });

module.exports = mongoose.model("Message", messageSchema);

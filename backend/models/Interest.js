const mongoose = require("mongoose");

const interestSchema = new mongoose.Schema(
  {
    tenant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: "Listing", required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // AI compatibility scoring - computed once and cached here, not recomputed per request
    compatibilityScore: { type: Number, min: 0, max: 100, default: null },
    compatibilityExplanation: { type: String, default: "" },
    scoreSource: { type: String, enum: ["llm", "rule-based", "pending"], default: "pending" },

    status: {
      type: String,
      enum: ["pending", "accepted", "declined"],
      default: "pending",
    },

    highScoreNotificationSent: { type: Boolean, default: false },
    decisionNotificationSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// One interest per tenant-listing pair
interestSchema.index({ tenant: 1, listing: 1 }, { unique: true });

module.exports = mongoose.model("Interest", interestSchema);

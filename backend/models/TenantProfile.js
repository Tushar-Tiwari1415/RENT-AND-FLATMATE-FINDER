const mongoose = require("mongoose");

const tenantProfileSchema = new mongoose.Schema(
  {
    tenant: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    preferredLocation: { type: String, required: true, trim: true },
    budgetMin: { type: Number, required: true, min: 0 },
    budgetMax: { type: Number, required: true, min: 0 },
    moveInDate: { type: Date, required: true },
    preferredRoomType: {
      type: String,
      enum: ["single", "shared", "1bhk", "2bhk", "studio", "any"],
      default: "any",
    },
    lifestyleNotes: { type: String, default: "" }, // e.g. "non-smoker, works night shifts"
  },
  { timestamps: true }
);

module.exports = mongoose.model("TenantProfile", tenantProfileSchema);

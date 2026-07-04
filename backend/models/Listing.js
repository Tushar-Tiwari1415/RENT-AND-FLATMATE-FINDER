const mongoose = require("mongoose");

const listingSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    title: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    rent: { type: Number, required: true, min: 0 },
    availableFrom: { type: Date, required: true },
    roomType: {
      type: String,
      enum: ["single", "shared", "1bhk", "2bhk", "studio"],
      required: true,
    },
    furnishingStatus: {
      type: String,
      enum: ["furnished", "semi-furnished", "unfurnished"],
      required: true,
    },
    description: { type: String, default: "" },
    photos: [{ type: String }], // stored as URLs / filenames
    isFilled: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

listingSchema.index({ location: "text", title: "text" });

module.exports = mongoose.model("Listing", listingSchema);

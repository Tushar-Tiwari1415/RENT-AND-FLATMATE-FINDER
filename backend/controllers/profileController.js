const TenantProfile = require("../models/TenantProfile");

// @route POST /api/profile  (create or update tenant profile - upsert)
const upsertProfile = async (req, res) => {
  try {
    const { preferredLocation, budgetMin, budgetMax, moveInDate, preferredRoomType, lifestyleNotes } =
      req.body;

    if (!preferredLocation || budgetMin == null || budgetMax == null || !moveInDate) {
      return res.status(400).json({ message: "Missing required profile fields" });
    }

    if (Number(budgetMin) > Number(budgetMax)) {
      return res.status(400).json({ message: "budgetMin cannot be greater than budgetMax" });
    }

    const profile = await TenantProfile.findOneAndUpdate(
      { tenant: req.user._id },
      {
        tenant: req.user._id,
        preferredLocation,
        budgetMin,
        budgetMax,
        moveInDate,
        preferredRoomType: preferredRoomType || "any",
        lifestyleNotes: lifestyleNotes || "",
      },
      { upsert: true, new: true, runValidators: true }
    );

    res.json({ profile });
  } catch (err) {
    res.status(500).json({ message: "Failed to save profile", error: err.message });
  }
};

// @route GET /api/profile/me
const getMyProfile = async (req, res) => {
  try {
    const profile = await TenantProfile.findOne({ tenant: req.user._id });
    res.json({ profile });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch profile", error: err.message });
  }
};

module.exports = { upsertProfile, getMyProfile };

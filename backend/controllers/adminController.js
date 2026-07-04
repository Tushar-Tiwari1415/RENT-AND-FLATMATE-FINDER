const User = require("../models/User");
const Listing = require("../models/Listing");
const Interest = require("../models/Interest");
const Message = require("../models/Message");

// @route GET /api/admin/users
const getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });
    res.json({ users });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch users", error: err.message });
  }
};

// @route PATCH /api/admin/users/:id/toggle-active
const toggleUserActive = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    user.isActive = !user.isActive;
    await user.save();
    res.json({ user: user.toSafeObject() });
  } catch (err) {
    res.status(500).json({ message: "Failed to update user", error: err.message });
  }
};

// @route GET /api/admin/listings
const getAllListings = async (req, res) => {
  try {
    const listings = await Listing.find().populate("owner", "name email").sort({ createdAt: -1 });
    res.json({ listings });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch listings", error: err.message });
  }
};

// @route DELETE /api/admin/listings/:id
const removeListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: "Listing not found" });
    await listing.deleteOne();
    res.json({ message: "Listing removed" });
  } catch (err) {
    res.status(500).json({ message: "Failed to remove listing", error: err.message });
  }
};

// @route GET /api/admin/activity  (platform activity summary)
const getActivity = async (req, res) => {
  try {
    const [userCount, tenantCount, ownerCount, listingCount, filledCount, interestCount, acceptedCount, messageCount] =
      await Promise.all([
        User.countDocuments(),
        User.countDocuments({ role: "tenant" }),
        User.countDocuments({ role: "owner" }),
        Listing.countDocuments(),
        Listing.countDocuments({ isFilled: true }),
        Interest.countDocuments(),
        Interest.countDocuments({ status: "accepted" }),
        Message.countDocuments(),
      ]);

    const recentInterests = await Interest.find()
      .populate("listing", "title")
      .populate("tenant", "name")
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      stats: {
        userCount,
        tenantCount,
        ownerCount,
        listingCount,
        filledCount,
        interestCount,
        acceptedCount,
        messageCount,
      },
      recentInterests,
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch activity", error: err.message });
  }
};

module.exports = { getAllUsers, toggleUserActive, getAllListings, removeListing, getActivity };

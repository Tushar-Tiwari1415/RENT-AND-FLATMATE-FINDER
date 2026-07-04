const Listing = require("../models/Listing");
const TenantProfile = require("../models/TenantProfile");
const Interest = require("../models/Interest");
const { computeCompatibility } = require("../services/compatibilityService");

// @route POST /api/listings  (owner)
const createListing = async (req, res) => {
  try {
    const { title, location, rent, availableFrom, roomType, furnishingStatus, description, photos } =
      req.body;

    if (!title || !location || !rent || !availableFrom || !roomType || !furnishingStatus) {
      return res.status(400).json({ message: "Missing required listing fields" });
    }

    const listing = await Listing.create({
      owner: req.user._id,
      title,
      location,
      rent,
      availableFrom,
      roomType,
      furnishingStatus,
      description,
      photos: photos || [],
    });

    res.status(201).json({ listing });
  } catch (err) {
    res.status(500).json({ message: "Failed to create listing", error: err.message });
  }
};

// @route GET /api/listings  (public/tenant browse, filter + compatibility ranking)
const getListings = async (req, res) => {
  try {
    const { location, minRent, maxRent, roomType } = req.query;

    const query = { isActive: true, isFilled: false };
    if (location) query.location = { $regex: location, $options: "i" };
    if (roomType) query.roomType = roomType;
    if (minRent || maxRent) {
      query.rent = {};
      if (minRent) query.rent.$gte = Number(minRent);
      if (maxRent) query.rent.$lte = Number(maxRent);
    }

    const listings = await Listing.find(query).populate("owner", "name email").sort({ createdAt: -1 });

    // If requester is a tenant with a profile, attach compatibility score (cached, computed on demand if missing)
    let tenantProfile = null;
    if (req.user && req.user.role === "tenant") {
      tenantProfile = await TenantProfile.findOne({ tenant: req.user._id });
    }

    if (!tenantProfile) {
      return res.json({ listings, ranked: false });
    }

    const listingsWithScores = await Promise.all(
      listings.map(async (listing) => {
        let interest = await Interest.findOne({ tenant: req.user._id, listing: listing._id });

        if (!interest) {
          // Pre-compute a preview score (not yet an actual "interest" record until tenant expresses interest)
          const { score, explanation, source } = await computeCompatibility(listing, tenantProfile);
          return {
            ...listing.toObject(),
            compatibilityScore: score,
            compatibilityExplanation: explanation,
            scoreSource: source,
            interestStatus: null,
          };
        }

        return {
          ...listing.toObject(),
          compatibilityScore: interest.compatibilityScore,
          compatibilityExplanation: interest.compatibilityExplanation,
          scoreSource: interest.scoreSource,
          interestStatus: interest.status,
        };
      })
    );

    listingsWithScores.sort((a, b) => (b.compatibilityScore || 0) - (a.compatibilityScore || 0));

    res.json({ listings: listingsWithScores, ranked: true });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch listings", error: err.message });
  }
};

// @route GET /api/listings/mine  (owner's own listings)
const getMyListings = async (req, res) => {
  try {
    const listings = await Listing.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json({ listings });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch your listings", error: err.message });
  }
};

// @route GET /api/listings/:id
const getListingById = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id).populate("owner", "name email phone");
    if (!listing) return res.status(404).json({ message: "Listing not found" });
    res.json({ listing });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch listing", error: err.message });
  }
};

// @route PUT /api/listings/:id  (owner only, own listing)
const updateListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: "Listing not found" });
    if (String(listing.owner) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only edit your own listings" });
    }

    const fields = [
      "title",
      "location",
      "rent",
      "availableFrom",
      "roomType",
      "furnishingStatus",
      "description",
      "photos",
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) listing[f] = req.body[f];
    });

    await listing.save();
    res.json({ listing });
  } catch (err) {
    res.status(500).json({ message: "Failed to update listing", error: err.message });
  }
};

// @route PATCH /api/listings/:id/mark-filled  (owner only)
const markFilled = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: "Listing not found" });
    if (String(listing.owner) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only update your own listings" });
    }

    listing.isFilled = true;
    await listing.save();
    res.json({ listing });
  } catch (err) {
    res.status(500).json({ message: "Failed to mark listing as filled", error: err.message });
  }
};

// @route DELETE /api/listings/:id (owner only)
const deleteListing = async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ message: "Listing not found" });
    if (String(listing.owner) !== String(req.user._id) && req.user.role !== "admin") {
      return res.status(403).json({ message: "You can only delete your own listings" });
    }
    await listing.deleteOne();
    res.json({ message: "Listing deleted" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete listing", error: err.message });
  }
};

module.exports = {
  createListing,
  getListings,
  getMyListings,
  getListingById,
  updateListing,
  markFilled,
  deleteListing,
};

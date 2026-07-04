const Interest = require("../models/Interest");
const Listing = require("../models/Listing");
const TenantProfile = require("../models/TenantProfile");
const User = require("../models/User");
const { computeCompatibility } = require("../services/compatibilityService");
const { sendEmail, emailTemplates } = require("../services/emailService");

const HIGH_SCORE_THRESHOLD = Number(process.env.HIGH_SCORE_THRESHOLD) || 80;

// @route POST /api/interests  (tenant expresses interest in a listing)
const expressInterest = async (req, res) => {
  try {
    const { listingId } = req.body;
    if (!listingId) return res.status(400).json({ message: "listingId is required" });

    const listing = await Listing.findById(listingId).populate("owner");
    if (!listing) return res.status(404).json({ message: "Listing not found" });
    if (listing.isFilled) return res.status(400).json({ message: "This listing is already filled" });

    const tenantProfile = await TenantProfile.findOne({ tenant: req.user._id });
    if (!tenantProfile) {
      return res
        .status(400)
        .json({ message: "Please complete your tenant profile before expressing interest" });
    }

    const existing = await Interest.findOne({ tenant: req.user._id, listing: listingId });
    if (existing) {
      return res.status(409).json({ message: "You have already expressed interest in this listing", interest: existing });
    }

    // Compute compatibility score once, cache it on the Interest document (not recomputed on every request)
    const { score, explanation, source } = await computeCompatibility(listing, tenantProfile);

    const interest = await Interest.create({
      tenant: req.user._id,
      listing: listingId,
      owner: listing.owner._id,
      compatibilityScore: score,
      compatibilityExplanation: explanation,
      scoreSource: source,
      status: "pending",
    });

    // Email notification to owner if score is high
    if (score > HIGH_SCORE_THRESHOLD) {
      const { subject, html } = emailTemplates.highCompatibilityInterest({
        ownerName: listing.owner.name,
        tenantName: req.user.name,
        listingTitle: listing.title,
        score,
        explanation,
      });
      const result = await sendEmail({ to: listing.owner.email, subject, html });
      interest.highScoreNotificationSent = !!result.sent;
      await interest.save();
    }

    res.status(201).json({ interest });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "You have already expressed interest in this listing" });
    }
    res.status(500).json({ message: "Failed to express interest", error: err.message });
  }
};

// @route GET /api/interests/sent  (tenant's own interests)
const getSentInterests = async (req, res) => {
  try {
    const interests = await Interest.find({ tenant: req.user._id })
      .populate("listing")
      .populate("owner", "name email")
      .sort({ createdAt: -1 });
    res.json({ interests });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch interests", error: err.message });
  }
};

// @route GET /api/interests/received  (owner's incoming interests)
const getReceivedInterests = async (req, res) => {
  try {
    const interests = await Interest.find({ owner: req.user._id })
      .populate("listing")
      .populate("tenant", "name email phone")
      .sort({ compatibilityScore: -1, createdAt: -1 });
    res.json({ interests });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch interests", error: err.message });
  }
};

// @route PATCH /api/interests/:id/decision  (owner accepts/declines)
const decideInterest = async (req, res) => {
  try {
    const { decision } = req.body; // "accepted" | "declined"
    if (!["accepted", "declined"].includes(decision)) {
      return res.status(400).json({ message: "decision must be 'accepted' or 'declined'" });
    }

    const interest = await Interest.findById(req.params.id).populate("listing").populate("tenant");
    if (!interest) return res.status(404).json({ message: "Interest not found" });
    if (String(interest.owner) !== String(req.user._id)) {
      return res.status(403).json({ message: "You can only decide on interests for your own listings" });
    }
    if (interest.status !== "pending") {
      return res.status(400).json({ message: `This interest has already been ${interest.status}` });
    }

    interest.status = decision;
    await interest.save();

    const { subject, html } = emailTemplates.interestDecision({
      tenantName: interest.tenant.name,
      listingTitle: interest.listing.title,
      status: decision,
    });
    const result = await sendEmail({ to: interest.tenant.email, subject, html });
    interest.decisionNotificationSent = !!result.sent;
    await interest.save();

    res.json({ interest });
  } catch (err) {
    res.status(500).json({ message: "Failed to record decision", error: err.message });
  }
};

// @route GET /api/interests/:id  (fetch single interest - used to gate chat access)
const getInterestById = async (req, res) => {
  try {
    const interest = await Interest.findById(req.params.id).populate("listing").populate("tenant", "name email").populate("owner", "name email");
    if (!interest) return res.status(404).json({ message: "Interest not found" });

    const isParticipant =
      String(interest.tenant._id) === String(req.user._id) ||
      String(interest.owner._id) === String(req.user._id);
    if (!isParticipant && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to view this interest" });
    }

    res.json({ interest });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch interest", error: err.message });
  }
};

module.exports = {
  expressInterest,
  getSentInterests,
  getReceivedInterests,
  decideInterest,
  getInterestById,
};

const express = require("express");
const {
  createListing,
  getListings,
  getMyListings,
  getListingById,
  updateListing,
  markFilled,
  deleteListing,
} = require("../controllers/listingController");
const { protect } = require("../middleware/auth");
const { authorize } = require("../middleware/roles");
const upload = require("../middleware/upload");

const router = express.Router();

// Upload listing photos, returns URLs to attach to a listing's photos array
router.post("/upload-photos", protect, authorize("owner"), upload.array("photos", 6), (req, res) => {
  const urls = (req.files || []).map((f) => `/uploads/${f.filename}`);
  res.json({ urls });
});

// Optional-auth middleware: attach user if token present, but don't block if missing
const optionalAuth = async (req, res, next) => {
  if (!req.headers.authorization) return next();
  return protect(req, res, next);
};

router.post("/", protect, authorize("owner"), createListing);
router.get("/", optionalAuth, getListings);
router.get("/mine", protect, authorize("owner"), getMyListings);
router.get("/:id", getListingById);
router.put("/:id", protect, authorize("owner"), updateListing);
router.patch("/:id/mark-filled", protect, authorize("owner"), markFilled);
router.delete("/:id", protect, authorize("owner", "admin"), deleteListing);

module.exports = router;

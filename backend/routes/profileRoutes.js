const express = require("express");
const { upsertProfile, getMyProfile } = require("../controllers/profileController");
const { protect } = require("../middleware/auth");
const { authorize } = require("../middleware/roles");

const router = express.Router();

router.post("/", protect, authorize("tenant"), upsertProfile);
router.get("/me", protect, authorize("tenant"), getMyProfile);

module.exports = router;

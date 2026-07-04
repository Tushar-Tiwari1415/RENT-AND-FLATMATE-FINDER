const express = require("express");
const {
  expressInterest,
  getSentInterests,
  getReceivedInterests,
  decideInterest,
  getInterestById,
} = require("../controllers/interestController");
const { protect } = require("../middleware/auth");
const { authorize } = require("../middleware/roles");

const router = express.Router();

router.post("/", protect, authorize("tenant"), expressInterest);
router.get("/sent", protect, authorize("tenant"), getSentInterests);
router.get("/received", protect, authorize("owner"), getReceivedInterests);
router.get("/:id", protect, getInterestById);
router.patch("/:id/decision", protect, authorize("owner"), decideInterest);

module.exports = router;

const express = require("express");
const {
  getAllUsers,
  toggleUserActive,
  getAllListings,
  removeListing,
  getActivity,
} = require("../controllers/adminController");
const { protect } = require("../middleware/auth");
const { authorize } = require("../middleware/roles");

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/users", getAllUsers);
router.patch("/users/:id/toggle-active", toggleUserActive);
router.get("/listings", getAllListings);
router.delete("/listings/:id", removeListing);
router.get("/activity", getActivity);

module.exports = router;

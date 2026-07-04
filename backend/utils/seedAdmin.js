// Run with: npm run seed:admin
// Creates a default admin account (email: admin@rentfinder.com / password: admin123)
// Change these credentials immediately after first login in a real deployment.
require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const email = "admin@rentfinder.com";
  const existing = await User.findOne({ email });
  if (existing) {
    console.log("Admin already exists:", email);
    process.exit(0);
  }

  await User.create({
    name: "Platform Admin",
    email,
    password: "admin123",
    role: "admin",
  });

  console.log("Admin created:");
  console.log("  email:", email);
  console.log("  password: admin123");
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

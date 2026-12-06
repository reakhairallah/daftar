const express = require("express");
const Instructor = require("../models/Instructor");

const router = express.Router();

// GET /api/instructors
router.get("/", async (req, res) => {
  const instructors = await Instructor.find().sort({
    name: 1,
  });

  res.json(instructors);
});

module.exports = router;

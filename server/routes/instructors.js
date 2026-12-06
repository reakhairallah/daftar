const express = require("express");
const Instructor = require("../models/Instructor");

const router = express.Router();

// GET /api/instructors
router.get("/", async (req, res) => {
  const instructors = await Instructor.find().sort({ name: 1 });
  res.json(instructors);
});

// GET /api/instructors/:id
router.get("/:id", async (req, res) => {
  const instructor = await Instructor.findById(req.params.id);

  if (!instructor) {
    return res.status(404).json({
      message: "Instructor not found",
    });
  }

  // Rea owns the Review model.
  const Review = require("../models/Review");

  const reviews = await Review.find({
    instructorId: instructor._id,
  }).populate("authorId", "fullName");

  const safeReviews = reviews.map((review) => {
    const result = review.toObject();

    if (result.anonymous) {
      result.authorId = null;
    }

    return result;
  });

  res.json({
    instructor,
    reviews: safeReviews,
  });
});

module.exports = router;

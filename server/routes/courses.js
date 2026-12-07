const express = require("express");
const Course = require("../models/Course");
const { buildCourseListPipeline } = require("../lib/courseList");

const router = express.Router();

// GET /api/courses — Cloey's course list and search
router.get("/", async (req, res) => {
  const pipeline = buildCourseListPipeline(req.query);
  const courses = await Course.aggregate(pipeline);
  res.json(courses);
});

// GET /api/courses/:code — Nelly's course detail
router.get("/:code", async (req, res) => {
  const Review = require("../models/Review");

  const course = await Course.findById(req.params.code);

  if (!course) {
    return res.status(404).json({
      message: "Course not found",
    });
  }

  const reviews = await Review.find({
    courseCode: course._id,
  }).populate("authorId", "fullName");

  const safeReviews = reviews.map((review) => {
    const result = review.toObject();

    if (result.anonymous) {
      result.authorId = null;
    }

    return result;
  });

  res.json({
    course,
    reviews: safeReviews,
  });
});

module.exports = router;

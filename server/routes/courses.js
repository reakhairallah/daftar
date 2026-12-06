const express = require('express');
const Course = require('../models/Course');
const { buildCourseListPipeline } = require('../lib/courseList');

const router = express.Router();

router.get('/', async (req, res) => {
  const pipeline = buildCourseListPipeline(req.query);
  const courses = await Course.aggregate(pipeline);
  res.json(courses);
});

// The course-detail GET /:code handler belongs in this router too.
module.exports = router;

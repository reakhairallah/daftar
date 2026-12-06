const express = require('express');
const Review = require('../models/Review');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

const EDITABLE_FIELDS = [
  'courseCode',
  'instructorId',
  'termId',
  'rating',
  'difficulty',
  'hoursPerWeek',
  'wouldTakeAgain',
  'body',
  'anonymous',
];

function pickEditableFields(body) {
  const fields = {};
  for (const name of EDITABLE_FIELDS) {
    if (body[name] !== undefined) {
      fields[name] = body[name];
    }
  }
  return fields;
}

router.get('/reviews', async (req, res) => {
  const reviews = await Review.find();
  res.json(reviews);
});

router.get('/reviews/:id', async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    return res.status(404).json({ message: 'Review not found' });
  }

  res.json(review);
});

router.post('/reviews', requireAuth, async (req, res) => {
  const fields = pickEditableFields(req.body || {});

  const alreadyReviewed = await Review.exists({
    authorId: req.user.id,
    courseCode: fields.courseCode,
    instructorId: fields.instructorId,
    termId: fields.termId,
  });

  if (alreadyReviewed) {
    return res.status(409).json({
      message: 'You already reviewed this course with this instructor in this term. Edit that review instead.',
    });
  }

  const review = await Review.create({ ...fields, authorId: req.user.id });
  res.status(201).json(review);
});

module.exports = router;

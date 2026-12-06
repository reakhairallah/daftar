const express = require('express');
const Review = require('../models/Review');

const router = express.Router();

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

module.exports = router;

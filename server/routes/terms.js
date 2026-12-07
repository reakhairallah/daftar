const express = require("express");
const Term = require("../models/Term");

const router = express.Router();

// GET /api/terms
router.get("/", async (req, res) => {
  const terms = await Term.find().sort({
    year: -1,
    season: 1,
  });

  res.json(terms);
});

module.exports = router;

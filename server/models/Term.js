const mongoose = require("mongoose");

const termSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true,
  },
  season: {
    type: String,
    required: true,
    enum: ["Spring", "Summer", "Fall"],
  },
  year: {
    type: Number,
    required: true,
  },
});

module.exports = mongoose.model("Term", termSchema);

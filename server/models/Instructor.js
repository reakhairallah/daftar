const mongoose = require("mongoose");

const instructorSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  department: {
    type: String,
    required: true,
    trim: true,
  },
});

module.exports = mongoose.model("Instructor", instructorSchema);

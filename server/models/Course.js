const mongoose = require('mongoose');

const courseSchema = new mongoose.Schema({
  // Keep the course code as the database id so existing React links still work.
  _id: {
    type: String,
    required: [true, 'Course code is required'],
    trim: true,
    uppercase: true,
  },
  title: {
    type: String,
    required: [true, 'Course title is required'],
    trim: true,
  },
  department: {
    type: String,
    required: [true, 'Department is required'],
    trim: true,
  },
  credits: {
    type: Number,
    required: [true, 'Credits are required'],
    min: [0, 'Credits cannot be negative'],
  },
  coRequisite: {
    type: String,
    ref: 'Course',
    default: null,
    trim: true,
    uppercase: true,
  },
});

module.exports = mongoose.model('Course', courseSchema);

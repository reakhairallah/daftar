const mongoose = require('mongoose');

const MAX_HOURS = 30;
const MIN_BODY = 40;

const reviewSchema = new mongoose.Schema(
  {
    authorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    courseCode: {
      type: String,
      ref: 'Course',
      required: [true, 'Choose the course you took'],
    },
    instructorId: {
      type: String,
      ref: 'Instructor',
      required: [true, 'Choose who taught it'],
    },
    termId: {
      type: String,
      ref: 'Term',
      required: [true, 'Choose the term you took it'],
    },
    rating: {
      type: Number,
      required: [true, 'Choose a rating from 1 to 5 stars'],
      min: [1, 'Rating must be from 1 to 5'],
      max: [5, 'Rating must be from 1 to 5'],
    },
    difficulty: {
      type: Number,
      required: [true, 'Choose a difficulty from 1 to 5'],
      min: [1, 'Difficulty must be from 1 to 5'],
      max: [5, 'Difficulty must be from 1 to 5'],
    },
    hoursPerWeek: {
      type: Number,
      required: [true, 'Enter the hours a week'],
      min: [0, 'Hours cannot be negative'],
      max: [MAX_HOURS, `Hours a week cannot be more than ${MAX_HOURS}`],
      validate: {
        validator: Number.isInteger,
        message: 'Enter a whole number of hours',
      },
    },
    wouldTakeAgain: {
      type: Boolean,
      required: [true, 'Choose yes or no'],
    },
    body: {
      type: String,
      required: [true, 'Write your review'],
      trim: true,
      minlength: [MIN_BODY, `Write at least ${MIN_BODY} characters`],
    },
    anonymous: {
      type: Boolean,
      default: false,
    },
    updatedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

reviewSchema.index(
  { authorId: 1, courseCode: 1, instructorId: 1, termId: 1 },
  { unique: true }
);

module.exports = mongoose.model('Review', reviewSchema);

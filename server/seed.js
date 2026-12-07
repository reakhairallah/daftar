require("dotenv").config({ quiet: true });

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const connectDB = require("./db");
const User = require("./models/User");
const Instructor = require("./models/Instructor");
const Term = require("./models/Term");

async function seedDatabase() {
  if (process.env.CONFIRM_SEED_RESET !== "YES") {
    throw new Error(
      "Seeding replaces existing data. Set CONFIRM_SEED_RESET=YES to proceed.",
    );
  }

  if (!process.env.SEED_TEST_PASSWORD) {
    throw new Error("SEED_TEST_PASSWORD is missing from server/.env");
  }

  await connectDB();

  try {
    // These models are owned by Cloey and Rea.
    // They must exist before running the seed.
    const Course = require("./models/Course");
    const Review = require("./models/Review");

    // Import the existing Phase 1 data.
    const { courses, homeReviews, seedUsers, seedInstructors, seedTerms } =
      await import("../src/data/mockData.js");

    const passwordHash = await bcrypt.hash(process.env.SEED_TEST_PASSWORD, 12);

    // Prepare users with MongoDB ObjectIds.
    const userIdMap = new Map();

    const usersToInsert = seedUsers.map((user) => {
      const newId = new mongoose.Types.ObjectId();
      userIdMap.set(user.id, newId);

      return {
        _id: newId,
        fullName: user.fullName,
        email: user.email,
        major: user.major,
        passwordHash,
      };
    });

    // Convert review author IDs to MongoDB ObjectIds.
    const reviewsToInsert = homeReviews.map((review) => {
      const authorId = userIdMap.get(review.authorId);

      if (!authorId) {
        throw new Error(`Unknown review author: ${review.authorId}`);
      }

      return {
        authorId,
        courseCode: review.courseCode,
        instructorId: review.instructorId,
        termId: review.termId,
        rating: review.rating,
        difficulty: review.difficulty,
        hoursPerWeek: review.hoursPerWeek,
        wouldTakeAgain: review.wouldTakeAgain,
        body: review.body,
        anonymous: review.anonymous,
        createdAt: new Date(review.createdAt),
        updatedAt: review.updatedAt
          ? new Date(review.updatedAt)
          : new Date(review.createdAt),
      };
    });

    console.log("Preparing database seed...");
    console.log(`Courses: ${courses.length}`);
    console.log(`Instructors: ${seedInstructors.length}`);
    console.log(`Terms: ${seedTerms.length}`);
    console.log(`Users: ${usersToInsert.length}`);
    console.log(`Reviews: ${reviewsToInsert.length}`);

    // Remove old Daftar records before inserting fixtures.
    await Review.deleteMany({});
    await Course.deleteMany({});
    await Instructor.deleteMany({});
    await Term.deleteMany({});
    await User.deleteMany({});

    // Insert related records before reviews.
    await Course.insertMany(
      courses.map((course) => ({
        ...course,
        _id: course.code,
      })),
    );

    await Instructor.insertMany(
      seedInstructors.map((instructor) => ({
        ...instructor,
        _id: instructor.id,
      })),
    );

    await Term.insertMany(
      seedTerms.map((term) => ({
        ...term,
        _id: term.id,
      })),
    );

    await User.insertMany(usersToInsert);
    await Review.insertMany(reviewsToInsert);

    console.log("Database seeded successfully!");
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase().catch((error) => {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
});

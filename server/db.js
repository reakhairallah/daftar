const mongoose = require('mongoose');

mongoose.set('toJSON', { virtuals: true, versionKey: false });

async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB');
}

module.exports = connectDB;

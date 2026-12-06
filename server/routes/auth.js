const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

function signToken(user) {
  return jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
}

function isText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

router.post('/register', async (req, res) => {
  const { fullName, email, major, password } = req.body || {};

  if (!isText(fullName) || !isText(email) || !isText(password)) {
    return res.status(400).json({ message: 'Full name, email and password are required' });
  }
  if (!email.trim().toLowerCase().endsWith('@lau.edu')) {
    return res.status(400).json({ message: 'Use your LAU email, ending with @lau.edu' });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    fullName: fullName.trim(),
    email,
    major: typeof major === 'string' ? major.trim() : undefined,
    passwordHash,
  });

  res.status(201).json({ token: signToken(user), user });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};

  if (!isText(email) || !isText(password)) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() });
  const passwordMatches = user && (await bcrypt.compare(password, user.passwordHash));

  if (!passwordMatches) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  res.json({ token: signToken(user), user });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  res.json({ user });
});

module.exports = router;

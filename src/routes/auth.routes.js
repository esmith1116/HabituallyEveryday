const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const asyncHandler = require('../utils/asyncHandler');
const User = require('../models/User');

const router = express.Router();

const SALT_ROUNDS = 10;

function issueToken(user) {
  return jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

// POST /api/auth/signup · public · body: email, password · returns 201 + { user, token }
router.post(
  '/signup',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'email already in use' });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({ email, passwordHash });

    const token = issueToken(user);
    res.status(201).json({ token, user: { id: user._id, email: user.email } });
  })
);

// POST /api/auth/login · public · body: email, password · returns 200 + { user, token }
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'invalid email or password' });
    }

    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'invalid email or password' });
    }

    const token = issueToken(user);
    res.status(200).json({ token, user: { id: user._id, email: user.email } });
  })
);

module.exports = router;

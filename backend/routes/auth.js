const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const upload = require('../middleware/upload');

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

// Admin Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ message: 'Email and password are required' });
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: 'Invalid credentials' });
    if (user.role !== 'admin')
      return res.status(403).json({ message: 'Access denied: Admins only' });
    if (!user.isActive)
      return res.status(403).json({ message: 'Account is disabled' });
    const match = await user.matchPassword(password);
    if (!match) return res.status(401).json({ message: 'Invalid credentials' });
    res.json({
      token: generateToken(user._id),
      user: { id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Public User Registration
router.post('/register', upload.single('profilePicture'), async (req, res) => {
  try {
    const { name, email, contact, password } = req.body;
    if (!name || !email || !contact || !password)
      return res.status(400).json({ message: 'All fields are required' });
    if (password.length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already registered' });
    const profilePicture = req.file ? `/uploads/${req.file.filename}` : null;
    const user = await User.create({ name, email, contact, password, profilePicture, role: 'user' });
    const userObj = user.toObject();
    delete userObj.password;
    res.status(201).json({ message: 'Account created successfully', user: userObj });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;

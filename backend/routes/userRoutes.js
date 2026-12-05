const express = require('express');

const {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
} = require('../controllers/usercontroller');
const { isAuthenticated } = require('../middleware/auth');

const router = express.Router();

// Register a new user
router.post('/register', registerUser);

// Login a user
router.post('/login', loginUser);

// Logged-in user profile
router.get('/me', isAuthenticated, getProfile);
router.put('/me', isAuthenticated, updateProfile);

module.exports = router;
const express = require('express');
const router = express.Router();
const { register, login, getProfile } = require('../controllers/authController');
const { authMiddleware, requireOrganizer } = require('../middleware/authMiddleware');

// Публичные маршруты
router.post('/register', register);
router.post('/login', login);

// Защищенный маршрут
router.get('/profile', authMiddleware, getProfile);

module.exports = router;
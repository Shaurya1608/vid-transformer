const express = require('express');
const router = express.Router();
const { registerAgency, registerUser, login } = require('../controllers/authController');

router.post('/register-agency', registerAgency);
router.post('/register-user', registerUser);
router.post('/login', login);

module.exports = router;

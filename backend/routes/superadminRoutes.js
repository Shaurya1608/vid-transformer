const express = require('express');
const router = express.Router();
const { getDashboard, rewardEmployee, rewardAgency, getAllAgencies, getAgencyEmployees } = require('../controllers/superadminController');
const { protect } = require('../middleware/authMiddleware');
const { superadmin } = require('../middleware/superadminMiddleware');

// Apply both middlewares: must be logged in, AND must have SUPERADMIN role
router.get('/dashboard', protect, superadmin, getDashboard);
router.post('/reward-employee', protect, superadmin, rewardEmployee);
router.post('/reward-agency', protect, superadmin, rewardAgency);
router.get('/agencies', protect, superadmin, getAllAgencies);
router.get('/agencies/:id/employees', protect, superadmin, getAgencyEmployees);

module.exports = router;

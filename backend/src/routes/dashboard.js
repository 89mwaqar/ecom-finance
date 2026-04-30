const router = require('express').Router();
const auth = require('../middleware/auth');
const { getDashboard, getDailyBreakdown } = require('../controllers/dashboardController');
router.get('/', auth, getDashboard);
router.get('/daily', auth, getDailyBreakdown);
module.exports = router;

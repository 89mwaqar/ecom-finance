const router = require('express').Router();
const auth = require('../middleware/auth');
const { getCouriers, createCourier, updateCourier, deleteCourier, getDeliveryRatios } = require('../controllers/couriersController');
router.get('/', auth, getCouriers);
router.post('/', auth, createCourier);
router.put('/:id', auth, updateCourier);
router.delete('/:id', auth, deleteCourier);
router.get('/delivery-ratios', auth, getDeliveryRatios);
module.exports = router;

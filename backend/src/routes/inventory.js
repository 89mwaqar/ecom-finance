const router = require('express').Router();
const auth = require('../middleware/auth');
const { getInventory, addStock, adjustStock, getStockMovements } = require('../controllers/inventoryController');
router.get('/', auth, getInventory);
router.post('/add-stock', auth, addStock);
router.post('/adjust', auth, adjustStock);
router.get('/movements', auth, getStockMovements);
module.exports = router;

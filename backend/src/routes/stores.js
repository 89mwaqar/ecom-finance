const router = require('express').Router();
const auth = require('../middleware/auth');
const { getStores, createStore, updateStore, deleteStore } = require('../controllers/storesController');

router.get('/', auth, getStores);
router.post('/', auth, createStore);
router.put('/:id', auth, updateStore);
router.delete('/:id', auth, deleteStore);

module.exports = router;
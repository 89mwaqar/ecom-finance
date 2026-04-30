// expenses
const expRouter = require('express').Router();
const auth = require('../middleware/auth');
const { getExpenses, createExpense, updateExpense, deleteExpense } = require('../controllers/expensesController');
expRouter.get('/', auth, getExpenses);
expRouter.post('/', auth, createExpense);
expRouter.put('/:id', auth, updateExpense);
expRouter.delete('/:id', auth, deleteExpense);
module.exports = expRouter;

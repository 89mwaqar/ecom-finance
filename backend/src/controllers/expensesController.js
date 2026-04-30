const supabase = require('../config/db');

exports.getExpenses = async (req, res) => {
  try {
    const { page = 1, limit = 20, date_from, date_to, category } = req.query;
    const offset = (page - 1) * limit;
    let query = supabase
      .from('expenses')
      .select('*, stores(name)', { count: 'exact' })
      .eq('business_id', req.business.id)
      .eq('is_active', true)
      .order('expense_date', { ascending: false })
      .range(offset, offset + limit - 1);
    if (date_from) query = query.gte('expense_date', date_from);
    if (date_to) query = query.lte('expense_date', date_to);
    if (category) query = query.eq('category', category);
    const { data, error, count } = await query;
    if (error) throw error;
    res.json({ success: true, data, pagination: { total: count, page: Number(page), limit: Number(limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createExpense = async (req, res) => {
  try {
    const { store_id, expense_date, category, description, amount, expense_type, per_order_rate, is_recurring, recurrence } = req.body;
    if (!expense_date || !amount) return res.status(400).json({ success: false, message: 'Date and amount required' });
    const { data, error } = await supabase
      .from('expenses')
      .insert([{ business_id: req.business.id, store_id, expense_date, category: category || 'miscellaneous', description, amount, expense_type: expense_type || 'lumpsum', per_order_rate: per_order_rate || 0, is_recurring: is_recurring || false, recurrence }])
      .select()
      .single();
    if (error) throw error;
    res.status(201).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const { expense_date, category, description, amount, expense_type, per_order_rate } = req.body;
    const { data, error } = await supabase
      .from('expenses')
      .update({ expense_date, category, description, amount, expense_type, per_order_rate, updated_at: new Date() })
      .eq('id', id)
      .eq('business_id', req.business.id)
      .select()
      .single();
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('expenses')
      .update({ is_active: false, updated_at: new Date() })
      .eq('id', id)
      .eq('business_id', req.business.id);
    if (error) throw error;
    res.json({ success: true, message: 'Expense deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

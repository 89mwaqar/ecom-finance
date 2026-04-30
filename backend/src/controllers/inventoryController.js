const supabase = require('../config/db');

exports.getInventory = async (req, res) => {
  try {
    const { page = 1, limit = 20, low_stock } = req.query;
    const offset = (page - 1) * limit;
    let query = supabase
      .from('skus')
      .select('id, sku_code, name, category, stock_on_hand, low_stock_threshold, current_cost_price', { count: 'exact' })
      .eq('business_id', req.business.id)
      .eq('is_active', true)
      .order('name')
      .range(offset, offset + limit - 1);
    if (low_stock === 'true') query = query.lte('stock_on_hand', supabase.raw('low_stock_threshold'));
    const { data, error, count } = await query;
    if (error) throw error;
    res.json({ success: true, data, pagination: { total: count, page: Number(page), limit: Number(limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.addStock = async (req, res) => {
  try {
    const { sku_id, quantity, cost_price, note, movement_date } = req.body;
    if (!sku_id || !quantity) return res.status(400).json({ success: false, message: 'SKU and quantity required' });
    const today = movement_date || new Date().toISOString().split('T')[0];
    const { data: sku, error: skuError } = await supabase
      .from('skus')
      .select('stock_on_hand, current_cost_price')
      .eq('id', sku_id)
      .single();
    if (skuError) throw skuError;
    const newStock = (sku.stock_on_hand || 0) + quantity;
    const updates = { stock_on_hand: newStock, updated_at: new Date() };
    if (cost_price && cost_price !== sku.current_cost_price) {
      updates.current_cost_price = cost_price;
      await supabase.from('sku_cost_history').insert([{ sku_id, cost_price, effective_from: today, note: 'Stock added with new price' }]);
    }
    await supabase.from('skus').update(updates).eq('id', sku_id);
    await supabase.from('stock_movements').insert([{ business_id: req.business.id, sku_id, movement_type: 'stock_in', quantity, movement_date: today, note }]);
    res.json({ success: true, data: { new_stock: newStock } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.adjustStock = async (req, res) => {
  try {
    const { sku_id, new_quantity, note } = req.body;
    if (!sku_id || new_quantity === undefined) return res.status(400).json({ success: false, message: 'SKU and quantity required' });
    const today = new Date().toISOString().split('T')[0];
    const { data: sku } = await supabase.from('skus').select('stock_on_hand').eq('id', sku_id).single();
    const diff = new_quantity - (sku.stock_on_hand || 0);
    await supabase.from('skus').update({ stock_on_hand: new_quantity, updated_at: new Date() }).eq('id', sku_id);
    await supabase.from('stock_movements').insert([{ business_id: req.business.id, sku_id, movement_type: 'adjustment', quantity: diff, movement_date: today, note: note || 'Manual adjustment' }]);
    res.json({ success: true, data: { new_stock: new_quantity } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getStockMovements = async (req, res) => {
  try {
    const { sku_id, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    let query = supabase
      .from('stock_movements')
      .select('*, skus(name, sku_code)', { count: 'exact' })
      .eq('business_id', req.business.id)
      .order('movement_date', { ascending: false })
      .range(offset, offset + limit - 1);
    if (sku_id) query = query.eq('sku_id', sku_id);
    const { data, error, count } = await query;
    if (error) throw error;
    res.json({ success: true, data, pagination: { total: count, page: Number(page), limit: Number(limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

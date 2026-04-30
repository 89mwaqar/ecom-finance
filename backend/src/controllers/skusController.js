const supabase = require('../config/db');

exports.getSkus = async (req, res) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const offset = (page - 1) * limit;
    let query = supabase
      .from('skus')
      .select('*, sku_name_mappings(*), sku_cost_history(*)', { count: 'exact' })
      .eq('business_id', req.business.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    if (search) query = query.ilike('name', `%${search}%`);
    const { data, error, count } = await query;
    if (error) throw error;
    res.json({ success: true, data, pagination: { total: count, page: Number(page), limit: Number(limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createSku = async (req, res) => {
  try {
    const { sku_code, name, category, current_cost_price, low_stock_threshold } = req.body;
    if (!sku_code || !name) return res.status(400).json({ success: false, message: 'SKU code and name required' });
    const { data, error } = await supabase
      .from('skus')
      .insert([{ business_id: req.business.id, sku_code, name, category, current_cost_price: current_cost_price || 0, low_stock_threshold: low_stock_threshold || 5 }])
      .select()
      .single();
    if (error) throw error;
    if (current_cost_price) {
      await supabase.from('sku_cost_history').insert([{ sku_id: data.id, cost_price: current_cost_price, effective_from: new Date().toISOString().split('T')[0] }]);
    }
    res.status(201).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateSku = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, category, current_cost_price, low_stock_threshold } = req.body;
    const { data: existing } = await supabase.from('skus').select('current_cost_price').eq('id', id).single();
    const { data, error } = await supabase
      .from('skus')
      .update({ name, category, current_cost_price, low_stock_threshold, updated_at: new Date() })
      .eq('id', id)
      .eq('business_id', req.business.id)
      .select()
      .single();
    if (error) throw error;
    if (existing && current_cost_price && existing.current_cost_price !== current_cost_price) {
      await supabase.from('sku_cost_history').insert([{ sku_id: id, cost_price: current_cost_price, effective_from: new Date().toISOString().split('T')[0], note: 'Price updated' }]);
    }
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteSku = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('skus')
      .update({ is_active: false, updated_at: new Date() })
      .eq('id', id)
      .eq('business_id', req.business.id);
    if (error) throw error;
    res.json({ success: true, message: 'SKU deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.addMapping = async (req, res) => {
  try {
    const { id } = req.params;
    const { source, mapped_name, store_id } = req.body;
    if (!source || !mapped_name) return res.status(400).json({ success: false, message: 'Source and mapped name required' });
    const { data, error } = await supabase
      .from('sku_name_mappings')
      .insert([{ sku_id: id, source, mapped_name, store_id }])
      .select()
      .single();
    if (error) throw error;
    res.status(201).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteMapping = async (req, res) => {
  try {
    const { mappingId } = req.params;
    const { error } = await supabase
      .from('sku_name_mappings')
      .update({ is_active: false })
      .eq('id', mappingId);
    if (error) throw error;
    res.json({ success: true, message: 'Mapping removed' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getCostHistory = async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from('sku_cost_history')
      .select('*')
      .eq('sku_id', id)
      .order('effective_from', { ascending: false });
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.fuzzyMatch = async (req, res) => {
  try {
    const { name } = req.query;
    if (!name) return res.json({ success: true, data: [] });
    const { data, error } = await supabase
      .from('skus')
      .select('id, sku_code, name')
      .eq('business_id', req.business.id)
      .eq('is_active', true)
      .ilike('name', `%${name.substring(0, 5)}%`)
      .limit(5);
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

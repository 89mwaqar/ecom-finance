const supabase = require('../config/db');

exports.getAdsSpend = async (req, res) => {
  try {
    const { date_from, date_to, platform } = req.query;
    let query = supabase
      .from('ads_spend')
      .select('*, stores(name), skus(name, sku_code)')
      .eq('business_id', req.business.id)
      .eq('is_active', true)
      .order('spend_date', { ascending: false });
    if (date_from) query = query.gte('spend_date', date_from);
    if (date_to) query = query.lte('spend_date', date_to);
    if (platform) query = query.eq('platform', platform);
    const { data, error } = await query;
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createAdsSpend = async (req, res) => {
  try {
    const { store_id, sku_id, spend_date, platform, spend_type, amount } = req.body;
    if (!spend_date || !amount) return res.status(400).json({ success: false, message: 'Date and amount required' });
    const { data, error } = await supabase
      .from('ads_spend')
      .insert([{ business_id: req.business.id, store_id, sku_id, spend_date, platform: platform || 'meta', spend_type: spend_type || 'lumpsum', amount }])
      .select()
      .single();
    if (error) throw error;
    res.status(201).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateAdsSpend = async (req, res) => {
  try {
    const { id } = req.params;
    const { spend_date, platform, spend_type, amount, store_id, sku_id } = req.body;
    const { data, error } = await supabase
      .from('ads_spend')
      .update({ spend_date, platform, spend_type, amount, store_id, sku_id, updated_at: new Date() })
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

exports.deleteAdsSpend = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('ads_spend')
      .update({ is_active: false, updated_at: new Date() })
      .eq('id', id)
      .eq('business_id', req.business.id);
    if (error) throw error;
    res.json({ success: true, message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getTopups = async (req, res) => {
  try {
    const { platform } = req.query;
    let query = supabase
      .from('ads_topups')
      .select('*')
      .eq('business_id', req.business.id)
      .eq('is_active', true)
      .order('topup_date', { ascending: false });
    if (platform) query = query.eq('platform', platform);
    const { data, error } = await query;
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createTopup = async (req, res) => {
  try {
    const { platform, topup_date, amount, date_range_start, date_range_end } = req.body;
    if (!topup_date || !amount || !date_range_start || !date_range_end)
      return res.status(400).json({ success: false, message: 'All fields required including date range' });
    const start = new Date(date_range_start);
    const end = new Date(date_range_end);
    const days = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1);
    const daily_amount = parseFloat((amount / days).toFixed(2));
    const { data, error } = await supabase
      .from('ads_topups')
      .insert([{ business_id: req.business.id, platform: platform || 'meta', topup_date, amount, date_range_start, date_range_end, daily_amount }])
      .select()
      .single();
    if (error) throw error;
    res.status(201).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteTopup = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('ads_topups')
      .update({ is_active: false, updated_at: new Date() })
      .eq('id', id)
      .eq('business_id', req.business.id);
    if (error) throw error;
    res.json({ success: true, message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

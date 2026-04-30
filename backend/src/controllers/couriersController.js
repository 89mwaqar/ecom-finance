const supabase = require('../config/db');

exports.getCouriers = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('couriers')
      .select('*')
      .eq('business_id', req.business.id)
      .eq('is_active', true)
      .order('name');
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createCourier = async (req, res) => {
  try {
    const { name, forward_charge, return_charge, avg_delivery_days, remittance_schedule } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Courier name required' });
    const { data, error } = await supabase
      .from('couriers')
      .insert([{ business_id: req.business.id, name, forward_charge: forward_charge || 0, return_charge: return_charge || 0, avg_delivery_days: avg_delivery_days || 3, remittance_schedule: remittance_schedule || 'weekly' }])
      .select()
      .single();
    if (error) throw error;
    res.status(201).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateCourier = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, forward_charge, return_charge, avg_delivery_days, remittance_schedule } = req.body;
    const { data, error } = await supabase
      .from('couriers')
      .update({ name, forward_charge, return_charge, avg_delivery_days, remittance_schedule, updated_at: new Date() })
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

exports.deleteCourier = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('couriers')
      .update({ is_active: false, updated_at: new Date() })
      .eq('id', id)
      .eq('business_id', req.business.id);
    if (error) throw error;
    res.json({ success: true, message: 'Courier deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getDeliveryRatios = async (req, res) => {
  try {
    const { courier_id } = req.query;
    let query = supabase
      .from('delivery_ratios')
      .select('*, couriers(name)')
      .eq('business_id', req.business.id)
      .order('period_end', { ascending: false });
    if (courier_id) query = query.eq('courier_id', courier_id);
    const { data, error } = await query;
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const supabase = require('../config/db');

exports.getStores = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('stores')
      .select('*')
      .eq('business_id', req.business.id)
      .eq('is_active', true)
      .order('created_at', { ascending: true });
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createStore = async (req, res) => {
  try {
    const { name, platform, connection_type, shopify_api_key, shopify_store_url } = req.body;
    if (!name) return res.status(400).json({ success: false, message: 'Store name required' });
    const { data, error } = await supabase
      .from('stores')
      .insert([{ business_id: req.business.id, name, platform: platform || 'shopify', connection_type: connection_type || 'csv', shopify_api_key, shopify_store_url }])
      .select()
      .single();
    if (error) throw error;
    res.status(201).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateStore = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, platform, connection_type, shopify_api_key, shopify_store_url } = req.body;
    const { data, error } = await supabase
      .from('stores')
      .update({ name, platform, connection_type, shopify_api_key, shopify_store_url, updated_at: new Date() })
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

exports.deleteStore = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('stores')
      .update({ is_active: false, updated_at: new Date() })
      .eq('id', id)
      .eq('business_id', req.business.id);
    if (error) throw error;
    res.json({ success: true, message: 'Store deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

const supabase = require('../config/db');
const csv = require('csv-parse/sync');
const fs = require('fs');

exports.getOrders = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, store_id, date_from, date_to } = req.query;
    const offset = (page - 1) * limit;
    let query = supabase
      .from('orders')
      .select('*, stores(name), order_items(*, skus(name, sku_code)), courier_bookings(*, couriers(name))', { count: 'exact' })
      .eq('business_id', req.business.id)
      .eq('is_active', true)
      .order('order_date', { ascending: false })
      .range(offset, offset + limit - 1);
    if (status) query = query.eq('status', status);
    if (store_id) query = query.eq('store_id', store_id);
    if (date_from) query = query.gte('order_date', date_from);
    if (date_to) query = query.lte('order_date', date_to);
    const { data, error, count } = await query;
    if (error) throw error;
    res.json({ success: true, data, pagination: { total: count, page: Number(page), limit: Number(limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.previewCsv = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
    const content = fs.readFileSync(req.file.path, 'utf8');
    const records = csv.parse(content, { columns: true, skip_empty_lines: true, trim: true });
    const { data: existingOrders } = await supabase
      .from('orders')
      .select('shopify_order_id')
      .eq('business_id', req.business.id);
    const existingIds = new Set((existingOrders || []).map(o => o.shopify_order_id));
    const { data: skus } = await supabase
      .from('skus')
      .select('id, name, sku_code, sku_name_mappings(mapped_name)')
      .eq('business_id', req.business.id)
      .eq('is_active', true);
    const preview = records.map(row => {
      const orderId = row['Name'] || row['Order ID'] || row['order_id'] || row['name'];
      const productName = row['Lineitem name'] || row['Product'] || row['product_name'] || '';
      const isDuplicate = existingIds.has(orderId);
      let matchedSku = null;
      let fuzzyMatches = [];
      if (skus) {
        matchedSku = skus.find(s =>
          s.name.toLowerCase() === productName.toLowerCase() ||
          s.sku_name_mappings?.some(m => m.mapped_name.toLowerCase() === productName.toLowerCase())
        );
        if (!matchedSku) {
          fuzzyMatches = skus.filter(s =>
            s.name.toLowerCase().includes(productName.substring(0, 4).toLowerCase()) ||
            productName.toLowerCase().includes(s.name.substring(0, 4).toLowerCase())
          ).slice(0, 3);
        }
      }
      return { raw: row, order_id: orderId, product_name: productName, is_duplicate: isDuplicate, matched_sku: matchedSku, fuzzy_matches: fuzzyMatches };
    });
    fs.unlinkSync(req.file.path);
    res.json({ success: true, data: preview, total: records.length, duplicates: preview.filter(p => p.is_duplicate).length, unmapped: preview.filter(p => !p.matched_sku).length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.importOrders = async (req, res) => {
  try {
    const { store_id, confirmed_rows } = req.body;
    if (!store_id || !confirmed_rows?.length)
      return res.status(400).json({ success: false, message: 'Store and confirmed rows required' });
    let imported = 0;
    let skipped = 0;
    for (const row of confirmed_rows) {
      if (row.skip) { skipped++; continue; }
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert([{
          business_id: req.business.id,
          store_id,
          shopify_order_id: row.order_id,
          order_date: row.order_date,
          customer_name: row.customer_name,
          customer_city: row.customer_city,
          customer_phone: row.customer_phone,
          payment_method: row.payment_method || 'cod',
          gross_amount: row.gross_amount || 0,
          discount_amount: row.discount_amount || 0,
          net_amount: row.net_amount || 0,
          status: 'confirmed'
        }])
        .select()
        .single();
      if (orderError) { skipped++; continue; }
      if (row.items?.length) {
        const items = row.items.map(item => ({
          order_id: order.id,
          sku_id: item.sku_id,
          product_name_raw: item.product_name_raw,
          quantity: item.quantity || 1,
          unit_price: item.unit_price || 0,
          unit_cost: item.unit_cost || 0,
          total_price: (item.unit_price || 0) * (item.quantity || 1),
          total_cost: (item.unit_cost || 0) * (item.quantity || 1)
        }));
        await supabase.from('order_items').insert(items);
      }
      imported++;
    }
    res.json({ success: true, data: { imported, skipped } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, cancel_reason } = req.body;
    const allowed = ['confirmed', 'dispatched', 'delivered', 'return_incoming', 'return_confirmed', 'cancelled'];
    if (!allowed.includes(status)) return res.status(400).json({ success: false, message: 'Invalid status' });
    const { data, error } = await supabase
      .from('orders')
      .update({ status, cancel_reason, updated_at: new Date() })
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

exports.getUndispatchedOrders = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('*, stores(name), order_items(*, skus(name))')
      .eq('business_id', req.business.id)
      .eq('status', 'confirmed')
      .eq('is_active', true)
      .order('order_date', { ascending: true });
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

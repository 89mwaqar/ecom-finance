const supabase = require('../config/db');
const csv = require('csv-parse/sync');
const fs = require('fs');

exports.getBookings = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, courier_id, date_from, date_to } = req.query;
    const offset = (page - 1) * limit;
    let query = supabase
      .from('courier_bookings')
      .select('*, orders(shopify_order_id, customer_name, net_amount), couriers(name)', { count: 'exact' })
      .eq('business_id', req.business.id)
      .eq('is_active', true)
      .order('dispatch_date', { ascending: false })
      .range(offset, offset + limit - 1);
    if (status) query = query.eq('status', status);
    if (courier_id) query = query.eq('courier_id', courier_id);
    if (date_from) query = query.gte('dispatch_date', date_from);
    if (date_to) query = query.lte('dispatch_date', date_to);
    const { data, error, count } = await query;
    if (error) throw error;
    res.json({ success: true, data, pagination: { total: count, page: Number(page), limit: Number(limit) } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createBooking = async (req, res) => {
  try {
    const { order_id, courier_id, tracking_number, dispatch_date, weight, cod_amount } = req.body;
    if (!order_id || !courier_id || !tracking_number)
      return res.status(400).json({ success: false, message: 'Order, courier and tracking number required' });
    const { data: courier } = await supabase.from('couriers').select('forward_charge').eq('id', courier_id).single();
    const { data, error } = await supabase
      .from('courier_bookings')
      .insert([{ business_id: req.business.id, order_id, courier_id, tracking_number, dispatch_date: dispatch_date || new Date().toISOString().split('T')[0], weight, charged_amount: courier?.forward_charge || 0, cod_amount: cod_amount || 0, status: 'dispatched' }])
      .select()
      .single();
    if (error) throw error;
    await supabase.from('orders').update({ status: 'dispatched', updated_at: new Date() }).eq('id', order_id);
    res.status(201).json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.previewCourierCsv = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
    const content = fs.readFileSync(req.file.path, 'utf8');
    const records = csv.parse(content, { columns: true, skip_empty_lines: true, trim: true });
    const { data: orders } = await supabase
      .from('orders')
      .select('id, shopify_order_id, customer_name, net_amount')
      .eq('business_id', req.business.id)
      .eq('status', 'confirmed');
    const orderMap = {};
    (orders || []).forEach(o => { orderMap[o.shopify_order_id] = o; });
    const preview = records.map(row => {
      const trackingNo = row['Tracking No'] || row['tracking_number'] || row['CN'] || '';
      const orderId = row['Order ID'] || row['Reference'] || row['order_id'] || '';
      const status = row['Status'] || row['status'] || '';
      const matchedOrder = orderMap[orderId];
      return { tracking_number: trackingNo, order_id: orderId, status, matched_order: matchedOrder || null, unmatched: !matchedOrder };
    });
    fs.unlinkSync(req.file.path);
    res.json({ success: true, data: preview, unmatched: preview.filter(p => p.unmatched).length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.importCourierCsv = async (req, res) => {
  try {
    const { courier_id, confirmed_rows } = req.body;
    if (!courier_id || !confirmed_rows?.length)
      return res.status(400).json({ success: false, message: 'Courier and rows required' });
    const { data: courier } = await supabase.from('couriers').select('forward_charge').eq('id', courier_id).single();
    let imported = 0;
    for (const row of confirmed_rows) {
      if (!row.order_id) continue;
      const { data: order } = await supabase.from('orders').select('id, net_amount').eq('id', row.order_id).single();
      if (!order) continue;
      await supabase.from('courier_bookings').insert([{
        business_id: req.business.id,
        order_id: order.id,
        courier_id,
        tracking_number: row.tracking_number,
        dispatch_date: row.dispatch_date || new Date().toISOString().split('T')[0],
        charged_amount: courier?.forward_charge || 0,
        cod_amount: order.net_amount,
        status: row.status || 'dispatched'
      }]);
      await supabase.from('orders').update({ status: 'dispatched', updated_at: new Date() }).eq('id', order.id);
      imported++;
    }
    res.json({ success: true, data: { imported } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, delivery_date, return_date } = req.body;
    const allowed = ['dispatched', 'delivered', 'return_incoming', 'returned'];
    if (!allowed.includes(status)) return res.status(400).json({ success: false, message: 'Invalid status' });
    const { data, error } = await supabase
      .from('courier_bookings')
      .update({ status, delivery_date, return_date, updated_at: new Date() })
      .eq('id', id)
      .eq('business_id', req.business.id)
      .select('*, orders(id)')
      .single();
    if (error) throw error;
    if (status === 'delivered') await supabase.from('orders').update({ status: 'delivered', updated_at: new Date() }).eq('id', data.orders.id);
    if (status === 'return_incoming') await supabase.from('orders').update({ status: 'return_incoming', updated_at: new Date() }).eq('id', data.orders.id);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getReturns = async (req, res) => {
  try {
    const { status } = req.query;
    let query = supabase
      .from('returns')
      .select('*, orders(shopify_order_id, customer_name, net_amount), courier_bookings(tracking_number, couriers(name))')
      .eq('business_id', req.business.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    if (status) query = query.eq('condition', status);
    const { data, error } = await query;
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.confirmReturn = async (req, res) => {
  try {
    const { courier_booking_id, order_id, condition, notes } = req.body;
    if (!courier_booking_id || !order_id || !condition)
      return res.status(400).json({ success: false, message: 'Booking, order and condition required' });
    const today = new Date().toISOString().split('T')[0];
    const { data: ret, error } = await supabase
      .from('returns')
      .insert([{ business_id: req.business.id, courier_booking_id, order_id, return_confirmed_date: today, condition, notes, stock_restored: condition === 'good' }])
      .select()
      .single();
    if (error) throw error;
    await supabase.from('orders').update({ status: 'return_confirmed', updated_at: new Date() }).eq('id', order_id);
    if (condition === 'good') {
      const { data: items } = await supabase.from('order_items').select('sku_id, quantity').eq('order_id', order_id);
      for (const item of items || []) {
        await supabase.from('skus').update({ stock_on_hand: supabase.rpc('increment', { x: item.quantity }) }).eq('id', item.sku_id);
        await supabase.from('stock_movements').insert([{ business_id: req.business.id, sku_id: item.sku_id, movement_type: 'return_in', quantity: item.quantity, reference_id: ret.id, reference_type: 'return', movement_date: today }]);
      }
    }
    if (condition === 'damaged' || condition === 'wrong_item') {
      const { data: booking } = await supabase.from('courier_bookings').select('courier_id, cod_amount').eq('id', courier_booking_id).single();
      await supabase.from('courier_claims').insert([{ business_id: req.business.id, return_id: ret.id, courier_id: booking.courier_id, claim_amount: booking.cod_amount, status: 'open', opened_date: today }]);
    }
    res.status(201).json({ success: true, data: ret });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getClaims = async (req, res) => {
  try {
    const { status } = req.query;
    let query = supabase
      .from('courier_claims')
      .select('*, returns(condition, notes), couriers(name)')
      .eq('business_id', req.business.id)
      .eq('is_active', true)
      .order('created_at', { ascending: false });
    if (status) query = query.eq('status', status);
    const { data, error } = await query;
    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateClaim = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, received_amount, notes } = req.body;
    const today = new Date().toISOString().split('T')[0];
    const { data, error } = await supabase
      .from('courier_claims')
      .update({ status, received_amount, notes, closed_date: status === 'closed' ? today : null, updated_at: new Date() })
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

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const supabase = require('../config/db');

exports.register = async (req, res) => {
  try {
    const { name, email, password, currency } = req.body;
    if (!name || !email || !password) 
      return res.status(400).json({ success: false, message: 'All fields required' });

    const { data: existing } = await supabase
      .from('businesses')
      .select('id')
      .eq('email', email)
      .single();

    if (existing) 
      return res.status(400).json({ success: false, message: 'Email already registered' });

    const password_hash = await bcrypt.hash(password, 10);
    const subscription_start = new Date().toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('businesses')
      .insert([{ name, email, password_hash, currency: currency || 'PKR', subscription_start }])
      .select('id, name, email, currency, subscription_status')
      .single();

    if (error) throw error;

    const token = jwt.sign({ id: data.id, email: data.email }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({ success: true, data: { business: data, token } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ success: false, message: 'All fields required' });

    const { data, error } = await supabase
      .from('businesses')
      .select('*')
      .eq('email', email)
      .eq('is_active', true)
      .single();

    if (error || !data)
      return res.status(400).json({ success: false, message: 'Invalid credentials' });

    const valid = await bcrypt.compare(password, data.password_hash);
    if (!valid)
      return res.status(400).json({ success: false, message: 'Invalid credentials' });

    const token = jwt.sign({ id: data.id, email: data.email }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({ success: true, data: { business: { id: data.id, name: data.name, email: data.email, currency: data.currency, subscription_status: data.subscription_status }, token } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.me = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('businesses')
      .select('id, name, email, currency, subscription_status')
      .eq('id', req.business.id)
      .single();

    if (error) throw error;
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
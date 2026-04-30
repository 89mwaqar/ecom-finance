const supabase = require('../config/db');

exports.getDashboard = async (req, res) => {
  try {
    const { date_from, date_to, store_id } = req.query;
    const business_id = req.business.id;
    const from = date_from || new Date().toISOString().split('T')[0];
    const to = date_to || new Date().toISOString().split('T')[0];

    let ordersQuery = supabase
      .from('orders')
      .select('id, order_date, status, gross_amount, net_amount, discount_amount, cancel_reason')
      .eq('business_id', business_id)
      .eq('is_active', true)
      .gte('order_date', from)
      .lte('order_date', to);
    if (store_id) ordersQuery = ordersQuery.eq('store_id', store_id);
    const { data: orders } = await ordersQuery;

    const { data: orderItems } = await supabase
      .from('order_items')
      .select('order_id, quantity, total_price, total_cost')
      .in('order_id', (orders || []).map(o => o.id));

    const { data: bookings } = await supabase
      .from('courier_bookings')
      .select('order_id, charged_amount, status, cod_amount')
      .in('order_id', (orders || []).map(o => o.id));

    const { data: adsSpend } = await supabase
      .from('ads_spend')
      .select('spend_date, amount')
      .eq('business_id', business_id)
      .eq('is_active', true)
      .gte('spend_date', from)
      .lte('spend_date', to);

    const { data: topups } = await supabase
      .from('ads_topups')
      .select('date_range_start, date_range_end, daily_amount, platform')
      .eq('business_id', business_id)
      .eq('is_active', true)
      .lte('date_range_start', to)
      .gte('date_range_end', from);

    const { data: expenses } = await supabase
      .from('expenses')
      .select('expense_date, amount, category')
      .eq('business_id', business_id)
      .eq('is_active', true)
      .gte('expense_date', from)
      .lte('expense_date', to);

    const { data: remittances } = await supabase
      .from('remittances')
      .select('remittance_date, actual_amount, courier_id')
      .eq('business_id', business_id)
      .gte('remittance_date', from)
      .lte('remittance_date', to);

    const itemMap = {};
    (orderItems || []).forEach(i => {
      if (!itemMap[i.order_id]) itemMap[i.order_id] = { total_price: 0, total_cost: 0 };
      itemMap[i.order_id].total_price += i.total_price;
      itemMap[i.order_id].total_cost += i.total_cost;
    });

    const bookingMap = {};
    (bookings || []).forEach(b => { bookingMap[b.order_id] = b; });

    const adsByDate = {};
    (adsSpend || []).forEach(a => {
      adsByDate[a.spend_date] = (adsByDate[a.spend_date] || 0) + Number(a.amount);
    });

    const financialAdsByDate = {};
    const current = new Date(from);
    const end = new Date(to);
    while (current <= end) {
      const dateStr = current.toISOString().split('T')[0];
      (topups || []).forEach(t => {
        if (dateStr >= t.date_range_start && dateStr <= t.date_range_end) {
          financialAdsByDate[dateStr] = (financialAdsByDate[dateStr] || 0) + Number(t.daily_amount);
        }
      });
      current.setDate(current.getDate() + 1);
    }

    const expensesByDate = {};
    (expenses || []).forEach(e => {
      expensesByDate[e.expense_date] = (expensesByDate[e.expense_date] || 0) + Number(e.amount);
    });

    const totalOrders = orders?.length || 0;
    const cancelledOrders = orders?.filter(o => o.status === 'cancelled').length || 0;
    const deliveredOrders = orders?.filter(o => o.status === 'delivered').length || 0;
    const returnedOrders = orders?.filter(o => o.status === 'return_confirmed').length || 0;
    const dispatchedOrders = orders?.filter(o => ['dispatched', 'delivered', 'return_incoming', 'return_confirmed'].includes(o.status)).length || 0;

    const grossSales = orders?.reduce((s, o) => s + Number(o.gross_amount), 0) || 0;
    const salesAfterCancellation = orders?.filter(o => o.status !== 'cancelled').reduce((s, o) => s + Number(o.net_amount), 0) || 0;
    const deliveredValue = orders?.filter(o => o.status === 'delivered').reduce((s, o) => s + Number(o.net_amount), 0) || 0;
    const totalCogs = orders?.filter(o => o.status === 'delivered').reduce((s, o) => s + (itemMap[o.id]?.total_cost || 0), 0) || 0;
    const totalCourierCharges = bookings?.filter(b => ['delivered', 'returned'].includes(b.status)).reduce((s, b) => s + Number(b.charged_amount), 0) || 0;
    const totalAdsSpend = Object.values(adsByDate).reduce((s, v) => s + v, 0);
    const totalFinancialAds = Object.values(financialAdsByDate).reduce((s, v) => s + v, 0);
    const totalExpenses = Object.values(expensesByDate).reduce((s, v) => s + v, 0);
    const totalRemittance = remittances?.reduce((s, r) => s + Number(r.actual_amount), 0) || 0;

    const netProfit = deliveredValue - totalCogs - totalCourierCharges - totalAdsSpend - totalExpenses;
    const cmPercent = salesAfterCancellation > 0 ? ((netProfit / salesAfterCancellation) * 100).toFixed(2) : 0;
    const roas = totalAdsSpend > 0 ? (salesAfterCancellation / totalAdsSpend).toFixed(2) : 0;
    const orderDeliveryRatio = totalOrders > 0 ? ((deliveredOrders / totalOrders) * 100).toFixed(1) : 0;
    const dispatchDeliveryRatio = dispatchedOrders > 0 ? ((deliveredOrders / dispatchedOrders) * 100).toFixed(1) : 0;
    const returnRatio = totalOrders > 0 ? ((returnedOrders / totalOrders) * 100).toFixed(1) : 0;

    const { data: pendingReturns } = await supabase.from('orders').select('id', { count: 'exact' }).eq('business_id', business_id).eq('status', 'return_incoming');
    const { data: openClaims } = await supabase.from('courier_claims').select('id', { count: 'exact' }).eq('business_id', business_id).eq('status', 'open');
    const { data: unmappedSkus } = await supabase.from('order_items').select('id', { count: 'exact' }).is('sku_id', null).in('order_id', (orders || []).map(o => o.id));
    const { data: undispatchedOrders } = await supabase.from('orders').select('id', { count: 'exact' }).eq('business_id', business_id).eq('status', 'confirmed').is('cancel_reason', null);

    res.json({
      success: true,
      data: {
        summary: {
          total_orders: totalOrders,
          cancelled_orders: cancelledOrders,
          dispatched_orders: dispatchedOrders,
          delivered_orders: deliveredOrders,
          returned_orders: returnedOrders,
          orders_not_shipped: undispatchedOrders?.length || 0,
          gross_sales: grossSales,
          sales_after_cancellation: salesAfterCancellation,
          delivered_value: deliveredValue,
          total_cogs: totalCogs,
          cogs_percent: deliveredValue > 0 ? ((totalCogs / deliveredValue) * 100).toFixed(1) : 0,
          total_courier_charges: totalCourierCharges,
          total_ads_spend: totalAdsSpend,
          total_financial_ads: totalFinancialAds,
          ads_variance: (totalFinancialAds - totalAdsSpend).toFixed(2),
          total_expenses: totalExpenses,
          net_profit: netProfit,
          cm_percent: cmPercent,
          roas,
          order_delivery_ratio: orderDeliveryRatio,
          dispatch_delivery_ratio: dispatchDeliveryRatio,
          return_ratio: returnRatio,
          paid_by_courier: totalRemittance,
          final_net: (netProfit - totalAdsSpend + totalRemittance).toFixed(2)
        },
        pending_actions: {
          unconfirmed_returns: pendingReturns?.length || 0,
          open_claims: openClaims?.length || 0,
          unmapped_skus: unmappedSkus?.length || 0,
          undispatched_orders: undispatchedOrders?.length || 0
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getDailyBreakdown = async (req, res) => {
  try {
    const { date_from, date_to, store_id } = req.query;
    const business_id = req.business.id;
    const from = date_from || new Date().toISOString().split('T')[0];
    const to = date_to || new Date().toISOString().split('T')[0];

    let ordersQuery = supabase
      .from('orders')
      .select('id, order_date, status, net_amount, gross_amount')
      .eq('business_id', business_id)
      .eq('is_active', true)
      .gte('order_date', from)
      .lte('order_date', to);
    if (store_id) ordersQuery = ordersQuery.eq('store_id', store_id);
    const { data: orders } = await ordersQuery;

    const { data: orderItems } = await supabase
      .from('order_items')
      .select('order_id, total_cost')
      .in('order_id', (orders || []).map(o => o.id));

    const { data: bookings } = await supabase
      .from('courier_bookings')
      .select('order_id, charged_amount, status')
      .in('order_id', (orders || []).map(o => o.id));

    const { data: adsSpend } = await supabase
      .from('ads_spend')
      .select('spend_date, amount')
      .eq('business_id', business_id)
      .eq('is_active', true)
      .gte('spend_date', from)
      .lte('spend_date', to);

    const { data: expenses } = await supabase
      .from('expenses')
      .select('expense_date, amount')
      .eq('business_id', business_id)
      .eq('is_active', true)
      .gte('expense_date', from)
      .lte('expense_date', to);

    const costMap = {};
    (orderItems || []).forEach(i => { costMap[i.order_id] = (costMap[i.order_id] || 0) + Number(i.total_cost); });
    const bookingMap = {};
    (bookings || []).forEach(b => { bookingMap[b.order_id] = b; });

    const dailyMap = {};
    (orders || []).forEach(o => {
      const d = o.order_date;
      if (!dailyMap[d]) dailyMap[d] = { date: d, orders: 0, cancelled: 0, delivered: 0, returned: 0, gross_sales: 0, net_sales: 0, delivered_value: 0, cogs: 0, courier_charges: 0, ads_spend: 0, expenses: 0, net_profit: 0 };
      dailyMap[d].orders++;
      dailyMap[d].gross_sales += Number(o.gross_amount);
      if (o.status !== 'cancelled') dailyMap[d].net_sales += Number(o.net_amount);
      if (o.status === 'cancelled') dailyMap[d].cancelled++;
      if (o.status === 'delivered') {
        dailyMap[d].delivered++;
        dailyMap[d].delivered_value += Number(o.net_amount);
        dailyMap[d].cogs += costMap[o.id] || 0;
        dailyMap[d].courier_charges += Number(bookingMap[o.id]?.charged_amount || 0);
      }
      if (o.status === 'return_confirmed') dailyMap[d].returned++;
    });

    (adsSpend || []).forEach(a => { if (dailyMap[a.spend_date]) dailyMap[a.spend_date].ads_spend += Number(a.amount); });
    (expenses || []).forEach(e => { if (dailyMap[e.expense_date]) dailyMap[e.expense_date].expenses += Number(e.amount); });

    Object.values(dailyMap).forEach(d => {
      d.net_profit = d.delivered_value - d.cogs - d.courier_charges - d.ads_spend - d.expenses;
      d.cm_percent = d.net_sales > 0 ? ((d.net_profit / d.net_sales) * 100).toFixed(2) : 0;
      d.delivery_ratio = d.orders > 0 ? ((d.delivered / d.orders) * 100).toFixed(1) : 0;
      d.return_ratio = d.orders > 0 ? ((d.returned / d.orders) * 100).toFixed(1) : 0;
      d.roas = d.ads_spend > 0 ? (d.net_sales / d.ads_spend).toFixed(2) : 0;
    });

    const result = Object.values(dailyMap).sort((a, b) => new Date(b.date) - new Date(a.date));
    res.json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

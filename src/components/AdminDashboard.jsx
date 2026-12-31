import React, { useMemo, useState } from 'react';
import {
  TrendingUp,
  UtensilsCrossed,
  Settings,
  Download,
  Plus,
  Trash2,
  Edit3,
  Check,
  X
} from 'lucide-react';
import { getBusinessDate, formatBusinessDayLabel } from '../utils/businessDay';

export default function AdminDashboard({
  orders,
  categories,
  menu,
  settings,
  onAddMenuItem,
  onUpdateMenuItem,
  onDeleteMenuItem,
  onAddCategory,
  onUpdateSettings
}) {
  const [tab, setTab] = useState('SALES'); // 'SALES' | 'MENU' | 'SETTINGS'
  const [dateRange, setDateRange] = useState('TODAY'); // 'TODAY' | 'ALL'

  // Menu form state
  const [editingItem, setEditingItem] = useState(null);
  const [newItem, setNewItem] = useState({
    name: '',
    categoryId: categories[0]?.id || 'shawarma',
    hasVariants: false,
    price: '',
    halfPrice: '',
    fullPrice: '',
    isVeg: false
  });
  const [newCatName, setNewCatName] = useState('');

  // Settings form state
  const [settingsForm, setSettingsForm] = useState(settings);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const todayStr = getBusinessDate();

  const validOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.status === 'VOID') return false;
      const bizDate = o.businessDate || getBusinessDate(o.createdAt);
      if (dateRange === 'TODAY') return bizDate === todayStr;
      return true;
    });
  }, [orders, dateRange, todayStr]);

  const dailySalesLog = useMemo(() => {
    const map = new Map();
    for (const o of orders) {
      if (o.status === 'VOID') continue;
      const bizDate = o.businessDate || getBusinessDate(o.createdAt);
      const entry = map.get(bizDate) || {
        businessDate: bizDate,
        bills: 0,
        total: 0,
        cash: 0,
        upi: 0,
        card: 0,
        minToken: null,
        maxToken: null
      };
      entry.bills += 1;
      entry.total += o.total;
      if (o.paymentMethod === 'CASH') entry.cash += o.total;
      if (o.paymentMethod === 'UPI') entry.upi += o.total;
      if (o.paymentMethod === 'CARD') entry.card += o.total;
      if (o.tokenNo != null) {
        entry.minToken = entry.minToken == null ? o.tokenNo : Math.min(entry.minToken, o.tokenNo);
        entry.maxToken = entry.maxToken == null ? o.tokenNo : Math.max(entry.maxToken, o.tokenNo);
      }
      map.set(bizDate, entry);
    }
    return Array.from(map.values()).sort((a, b) => b.businessDate.localeCompare(a.businessDate));
  }, [orders]);

  const stats = useMemo(() => {
    const totalRevenue = validOrders.reduce((s, o) => s + o.total, 0);
    const totalBills = validOrders.length;
    const avgBill = totalBills > 0 ? totalRevenue / totalBills : 0;

    const byPayment = { CASH: 0, UPI: 0, CARD: 0 };
    const itemMap = new Map();
    const catMap = new Map();

    for (const o of validOrders) {
      byPayment[o.paymentMethod] = (byPayment[o.paymentMethod] || 0) + o.total;
      for (const item of o.items) {
        const key = item.variant ? `${item.name} (${item.variant})` : item.name;
        const prev = itemMap.get(key) || { name: key, qty: 0, revenue: 0 };
        prev.qty += item.qty;
        prev.revenue += item.price * item.qty;
        itemMap.set(key, prev);

        const catId = item.categoryId || 'other';
        catMap.set(catId, (catMap.get(catId) || 0) + item.price * item.qty);
      }
    }

    const topItems = Array.from(itemMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 8);

    return { totalRevenue, totalBills, avgBill, byPayment, topItems, catMap };
  }, [validOrders]);

  const exportCsv = () => {
    const headers = ['Bill No', 'Date', 'Order Type', 'Customer', 'Payment', 'Subtotal', 'Discount', 'Tax', 'Total', 'Status'];
    const rows = orders.map((o) => [
      o.billNo,
      new Date(o.createdAt).toLocaleString('en-IN'),
      o.orderType,
      o.customerName || 'Guest',
      o.paymentMethod,
      o.subtotal.toFixed(2),
      o.discountAmount.toFixed(2),
      o.taxAmount.toFixed(2),
      o.total.toFixed(2),
      o.status
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `og-shawarma-sales-${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateMenuItem = async (e) => {
    e.preventDefault();
    if (!newItem.name.trim()) return;
    const payload = {
      name: newItem.name.trim().toUpperCase(),
      categoryId: newItem.categoryId,
      isVeg: newItem.isVeg,
      available: true
    };
    if (newItem.hasVariants) {
      payload.variants = [
        { label: 'HALF', price: Number(newItem.halfPrice || 0) },
        { label: 'FULL', price: Number(newItem.fullPrice || 0) }
      ];
    } else {
      payload.price = Number(newItem.price || 0);
    }
    await onAddMenuItem(payload);
    setNewItem({
      name: '',
      categoryId: newItem.categoryId,
      hasVariants: false,
      price: '',
      halfPrice: '',
      fullPrice: '',
      isVeg: false
    });
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    await onUpdateSettings({
      ...settingsForm,
      taxRate: Number(settingsForm.taxRate || 0),
      nextBillNumber: Number(settingsForm.nextBillNumber || 1001),
      nextKotNumber: Number(settingsForm.nextKotNumber || 101),
      tokenStartNumber: Number(settingsForm.tokenStartNumber || 160),
      nextTokenNumber: Number(settingsForm.nextTokenNumber || 160)
    });
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Sub-navigation */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        {[
          { id: 'SALES', icon: TrendingUp, label: 'Sales & Reports' },
          { id: 'MENU', icon: UtensilsCrossed, label: 'Menu Manager' },
          { id: 'SETTINGS', icon: Settings, label: 'Restaurant & Print Settings' }
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '7px',
                padding: '9px 16px',
                borderRadius: '9px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '13px',
                background: active ? '#111827' : '#fff',
                color: active ? '#fff' : '#374151',
                boxShadow: '0 1px 2px rgba(0,0,0,0.06)'
              }}
            >
              <Icon size={16} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SALES & REPORTS */}
      {tab === 'SALES' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                onClick={() => setDateRange('TODAY')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '12px',
                  cursor: 'pointer',
                  background: dateRange === 'TODAY' ? '#b91c1c' : '#fff',
                  color: dateRange === 'TODAY' ? '#fff' : '#374151'
                }}
              >
                Today ({formatBusinessDayLabel(todayStr)} • 11 AM–3 AM)
              </button>
              <button
                onClick={() => setDateRange('ALL')}
                style={{
                  padding: '6px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  fontWeight: 700,
                  fontSize: '12px',
                  cursor: 'pointer',
                  background: dateRange === 'ALL' ? '#b91c1c' : '#fff',
                  color: dateRange === 'ALL' ? '#fff' : '#374151'
                }}
              >
                All Time
              </button>
            </div>

            <button
              onClick={exportCsv}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                background: '#fff',
                fontWeight: 700,
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              <Download size={15} /> Export Sales CSV
            </button>
          </div>

          {/* KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            {[
              { label: 'Total Revenue', value: `₹${stats.totalRevenue.toFixed(2)}`, accent: '#b91c1c' },
              { label: 'Total Bills', value: stats.totalBills, accent: '#111827' },
              { label: 'Average Bill Value', value: `₹${stats.avgBill.toFixed(2)}`, accent: '#0369a1' },
              {
                label: 'Cash / UPI / Card',
                value: `₹${stats.byPayment.CASH.toFixed(0)} / ₹${stats.byPayment.UPI.toFixed(0)} / ₹${stats.byPayment.CARD.toFixed(0)}`,
                accent: '#15803d',
                small: true
              }
            ].map((card) => (
              <div
                key={card.label}
                style={{
                  background: '#fff',
                  padding: '16px',
                  borderRadius: '12px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 600, color: '#6b7280', marginBottom: '6px' }}>
                  {card.label}
                </div>
                <div style={{ fontSize: card.small ? '17px' : '24px', fontWeight: 900, color: card.accent }}>
                  {card.value}
                </div>
              </div>
            ))}
          </div>

          {/* Top Items & Category Breakdown */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
            <div style={{ background: '#fff', padding: '16px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800 }}>Top Selling Items</h3>
              {stats.topItems.length === 0 ? (
                <div style={{ color: '#6b7280', fontSize: '13px' }}>No sales data yet.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {stats.topItems.map((it) => (
                    <div
                      key={it.name}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '13px',
                        paddingBottom: '6px',
                        borderBottom: '1px solid #f3f4f6'
                      }}
                    >
                      <span style={{ fontWeight: 600 }}>{it.name}</span>
                      <span>
                        <strong>{it.qty}</strong> sold • <strong style={{ color: '#b91c1c' }}>₹{it.revenue.toFixed(0)}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div style={{ background: '#fff', padding: '16px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800 }}>Category Sales</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {categories.map((cat) => {
                  const val = stats.catMap.get(cat.id) || 0;
                  const pct = stats.totalRevenue > 0 ? Math.round((val / stats.totalRevenue) * 100) : 0;
                  return (
                    <div key={cat.id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700, marginBottom: '4px' }}>
                        <span>[{cat.code}] {cat.name}</span>
                        <span>₹{val.toFixed(0)} ({pct}%)</span>
                      </div>
                      <div style={{ height: '7px', background: '#f3f4f6', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: '#b91c1c' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Daily Sales Log (11:00 AM - 3:00 AM Business Days) */}
          <div style={{ background: '#fff', padding: '16px', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '15px', fontWeight: 800 }}>
              Daily Sales Summary (11:00 AM – 3:00 AM Business Day)
            </h3>
            {dailySalesLog.length === 0 ? (
              <div style={{ color: '#6b7280', fontSize: '13px' }}>No daily sales recorded yet.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                  <thead>
                    <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb', textAlign: 'left' }}>
                      <th style={{ padding: '10px 12px' }}>Business Day</th>
                      <th style={{ padding: '10px 12px' }}>Token Range</th>
                      <th style={{ padding: '10px 12px' }}>Bills</th>
                      <th style={{ padding: '10px 12px', textAlign: 'right' }}>Cash</th>
                      <th style={{ padding: '10px 12px', textAlign: 'right' }}>UPI</th>
                      <th style={{ padding: '10px 12px', textAlign: 'right' }}>Card</th>
                      <th style={{ padding: '10px 12px', textAlign: 'right' }}>Total Sales</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dailySalesLog.map((row) => (
                      <tr key={row.businessDate} style={{ borderBottom: '1px solid #f3f4f6' }}>
                        <td style={{ padding: '10px 12px', fontWeight: 700 }}>
                          {formatBusinessDayLabel(row.businessDate)}
                          {row.businessDate === todayStr && (
                            <span
                              style={{
                                marginLeft: '8px',
                                fontSize: '10px',
                                background: '#dcfce7',
                                color: '#166534',
                                padding: '2px 6px',
                                borderRadius: '999px'
                              }}
                            >
                              ACTIVE
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '10px 12px', color: '#4b5563', fontWeight: 600 }}>
                          {row.minToken != null ? `#${row.minToken} – #${row.maxToken}` : '—'}
                        </td>
                        <td style={{ padding: '10px 12px', fontWeight: 700 }}>{row.bills}</td>
                        <td style={{ padding: '10px 12px', textAlign: 'right' }}>₹{row.cash.toFixed(0)}</td>
                        <td style={{ padding: '10px 12px', textAlign: 'right' }}>₹{row.upi.toFixed(0)}</td>
                        <td style={{ padding: '10px 12px', textAlign: 'right' }}>₹{row.card.toFixed(0)}</td>
                        <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 800, color: '#b91c1c' }}>
                          ₹{row.total.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MENU MANAGER */}
      {tab === 'MENU' && (
        <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: '16px', alignItems: 'start' }}>
          {/* Add Item & Add Category */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <form
              onSubmit={handleCreateMenuItem}
              style={{
                background: '#fff',
                padding: '16px',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}
            >
              <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 800 }}>Add Menu Item</h3>
              <input
                type="text"
                required
                placeholder="Item Name (e.g. CLASSIC SHAWARMA)"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
              />
              <select
                value={newItem.categoryId}
                onChange={(e) => setNewItem({ ...newItem, categoryId: e.target.value })}
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    [{c.code}] {c.name}
                  </option>
                ))}
              </select>

              <div style={{ display: 'flex', gap: '14px', fontSize: '13px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={newItem.hasVariants}
                    onChange={(e) => setNewItem({ ...newItem, hasVariants: e.target.checked })}
                  />
                  Half / Full Pricing
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={newItem.isVeg}
                    onChange={(e) => setNewItem({ ...newItem, isVeg: e.target.checked })}
                  />
                  Veg Item
                </label>
              </div>

              {newItem.hasVariants ? (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <input
                    type="number"
                    required
                    placeholder="Half Price (₹)"
                    value={newItem.halfPrice}
                    onChange={(e) => setNewItem({ ...newItem, halfPrice: e.target.value })}
                    style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
                  />
                  <input
                    type="number"
                    required
                    placeholder="Full Price (₹)"
                    value={newItem.fullPrice}
                    onChange={(e) => setNewItem({ ...newItem, fullPrice: e.target.value })}
                    style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
                  />
                </div>
              ) : (
                <input
                  type="number"
                  required
                  placeholder="Price (₹)"
                  value={newItem.price}
                  onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
                />
              )}

              <button
                type="submit"
                style={{
                  padding: '9px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#b91c1c',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <Plus size={16} /> Add to Menu
              </button>
            </form>

            <div
              style={{
                background: '#fff',
                padding: '16px',
                borderRadius: '12px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}
            >
              <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 800 }}>Add Category</h3>
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type="text"
                  placeholder="e.g. BEVERAGES"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  style={{ flex: 1, padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
                />
                <button
                  onClick={async () => {
                    if (!newCatName.trim()) return;
                    await onAddCategory({ name: newCatName.trim().toUpperCase() });
                    setNewCatName('');
                  }}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    background: '#111827',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: '12px',
                    cursor: 'pointer'
                  }}
                >
                  Add
                </button>
              </div>
            </div>
          </div>

          {/* Menu List */}
          <div style={{ background: '#fff', borderRadius: '12px', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb', textAlign: 'left' }}>
                  <th style={{ padding: '11px 14px' }}>Item</th>
                  <th style={{ padding: '11px 14px' }}>Category</th>
                  <th style={{ padding: '11px 14px' }}>Price</th>
                  <th style={{ padding: '11px 14px' }}>Status</th>
                  <th style={{ padding: '11px 14px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {menu.map((item) => {
                  const cat = categories.find((c) => c.id === item.categoryId);
                  const isEditing = editingItem?.id === item.id;
                  return (
                    <tr key={item.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                      <td style={{ padding: '10px 14px', fontWeight: 700 }}>
                        {isEditing ? (
                          <input
                            type="text"
                            value={editingItem.name}
                            onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                            style={{ padding: '4px 8px', borderRadius: '6px', border: '1px solid #d1d5db', width: '100%' }}
                          />
                        ) : (
                          item.name
                        )}
                      </td>
                      <td style={{ padding: '10px 14px', color: '#6b7280', fontSize: '12px' }}>
                        {cat?.name || item.categoryId}
                      </td>
                      <td style={{ padding: '10px 14px', fontWeight: 700 }}>
                        {isEditing ? (
                          item.variants ? (
                            <div style={{ display: 'flex', gap: '4px' }}>
                              {editingItem.variants.map((v, idx) => (
                                <input
                                  key={v.label}
                                  type="number"
                                  value={v.price}
                                  onChange={(e) => {
                                    const next = [...editingItem.variants];
                                    next[idx] = { ...v, price: Number(e.target.value) };
                                    setEditingItem({ ...editingItem, variants: next });
                                  }}
                                  style={{ width: '60px', padding: '4px', borderRadius: '6px', border: '1px solid #d1d5db' }}
                                />
                              ))}
                            </div>
                          ) : (
                            <input
                              type="number"
                              value={editingItem.price}
                              onChange={(e) => setEditingItem({ ...editingItem, price: Number(e.target.value) })}
                              style={{ width: '70px', padding: '4px', borderRadius: '6px', border: '1px solid #d1d5db' }}
                            />
                          )
                        ) : item.variants ? (
                          item.variants.map((v) => `${v.label} ₹${v.price}`).join(' / ')
                        ) : (
                          `₹${item.price}`
                        )}
                      </td>
                      <td style={{ padding: '10px 14px' }}>
                        <button
                          onClick={() => onUpdateMenuItem(item.id, { available: !item.available })}
                          style={{
                            padding: '3px 10px',
                            borderRadius: '999px',
                            border: 'none',
                            fontSize: '11px',
                            fontWeight: 700,
                            cursor: 'pointer',
                            background: item.available ? '#dcfce7' : '#fee2e2',
                            color: item.available ? '#166534' : '#991b1b'
                          }}
                        >
                          {item.available ? 'In Stock' : 'Out of Stock'}
                        </button>
                      </td>
                      <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                        {isEditing ? (
                          <div style={{ display: 'inline-flex', gap: '4px' }}>
                            <button
                              onClick={async () => {
                                await onUpdateMenuItem(item.id, editingItem);
                                setEditingItem(null);
                              }}
                              style={{
                                padding: '5px 8px',
                                borderRadius: '6px',
                                border: 'none',
                                background: '#16a34a',
                                color: '#fff',
                                cursor: 'pointer'
                              }}
                            >
                              <Check size={14} />
                            </button>
                            <button
                              onClick={() => setEditingItem(null)}
                              style={{
                                padding: '5px 8px',
                                borderRadius: '6px',
                                border: '1px solid #d1d5db',
                                background: '#fff',
                                cursor: 'pointer'
                              }}
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: 'inline-flex', gap: '4px' }}>
                            <button
                              onClick={() => setEditingItem(JSON.parse(JSON.stringify(item)))}
                              style={{
                                padding: '5px 8px',
                                borderRadius: '6px',
                                border: '1px solid #d1d5db',
                                background: '#fff',
                                cursor: 'pointer'
                              }}
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              onClick={() => {
                                if (window.confirm(`Delete ${item.name}?`)) {
                                  onDeleteMenuItem(item.id);
                                }
                              }}
                              style={{
                                padding: '5px 8px',
                                borderRadius: '6px',
                                border: '1px solid #fecaca',
                                background: '#fff',
                                color: '#dc2626',
                                cursor: 'pointer'
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: SETTINGS */}
      {tab === 'SETTINGS' && (
        <form
          onSubmit={handleSaveSettings}
          style={{
            background: '#fff',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            maxWidth: '680px',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '12px'
          }}
        >
          <h3 style={{ gridColumn: '1 / -1', margin: '0 0 4px', fontSize: '16px', fontWeight: 800 }}>
            Restaurant &amp; Thermal Receipt Settings
          </h3>

          {[
            { key: 'restaurantName', label: 'Restaurant Name (Receipt Header)' },
            { key: 'shortName', label: 'Short Name (Top Bar)' },
            { key: 'tagline', label: 'Tagline' },
            { key: 'footerNote', label: 'Receipt Footer Note' },
            { key: 'address', label: 'Address' },
            { key: 'phone', label: 'Phone Number' },
            { key: 'gstin', label: 'GSTIN (Optional)' },
            { key: 'instagram', label: 'Instagram Handle' },
            { key: 'billPrefix', label: 'Bill Number Prefix' }
          ].map((f) => (
            <label key={f.key} style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600 }}>
              {f.label}
              <input
                type="text"
                value={settingsForm[f.key] || ''}
                onChange={(e) => setSettingsForm({ ...settingsForm, [f.key]: e.target.value })}
                style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
              />
            </label>
          ))}

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600 }}>
            Default Tax / GST % (0 for no tax)
            <input
              type="number"
              min="0"
              step="0.5"
              value={settingsForm.taxRate ?? 0}
              onChange={(e) => setSettingsForm({ ...settingsForm, taxRate: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600 }}>
            Thermal Paper Width
            <select
              value={settingsForm.paperWidth || '80mm'}
              onChange={(e) => setSettingsForm({ ...settingsForm, paperWidth: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
            >
              <option value="80mm">80mm (Standard POS Printer)</option>
              <option value="58mm">58mm (Compact Mini Printer)</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600 }}>
            Next Bill Number
            <input
              type="number"
              value={settingsForm.nextBillNumber ?? 1001}
              onChange={(e) => setSettingsForm({ ...settingsForm, nextBillNumber: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600 }}>
            Daily Token Start # (Refreshes daily)
            <input
              type="number"
              value={settingsForm.tokenStartNumber ?? 160}
              onChange={(e) => setSettingsForm({ ...settingsForm, tokenStartNumber: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12px', fontWeight: 600 }}>
            Current Next Token #
            <input
              type="number"
              value={settingsForm.nextTokenNumber ?? 160}
              onChange={(e) => setSettingsForm({ ...settingsForm, nextTokenNumber: e.target.value })}
              style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
            />
          </label>

          <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: '12px', marginTop: '6px' }}>
            <button
              type="submit"
              style={{
                padding: '10px 20px',
                borderRadius: '8px',
                border: 'none',
                background: '#b91c1c',
                color: '#fff',
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer'
              }}
            >
              Save Settings
            </button>
            {settingsSaved && (
              <span style={{ color: '#16a34a', fontWeight: 700, fontSize: '13px' }}>
                Settings saved!
              </span>
            )}
          </div>
        </form>
      )}
    </div>
  );
}

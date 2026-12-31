import React, { useEffect, useMemo, useState } from 'react';
import { Monitor, Receipt, ShieldCheck, RefreshCw } from 'lucide-react';
import { api } from './api';
import { getBusinessDate } from './utils/businessDay';
import PosScreen from './components/PosScreen';
import BillsHistory from './components/BillsHistory';
import AdminDashboard from './components/AdminDashboard';
import ReceiptModal from './components/ReceiptModal';

export default function App() {
  const [view, setView] = useState('POS'); // 'POS' | 'BILLS' | 'ADMIN'
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [receiptModal, setReceiptModal] = useState(null); // { order, mode }

  const loadState = async () => {
    try {
      setError('');
      const data = await api.getState();
      setState(data);
    } catch (err) {
      setError(err.message || 'Failed to connect to POS server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadState();
  }, []);

  const todaySummary = useMemo(() => {
    if (!state?.orders) return { count: 0, total: 0 };
    const todayBiz = getBusinessDate();
    const todays = state.orders.filter(
      (o) => o.status !== 'VOID' && (o.businessDate || getBusinessDate(o.createdAt)) === todayBiz
    );
    return {
      count: todays.length,
      total: todays.reduce((s, o) => s + o.total, 0)
    };
  }, [state]);

  const handleCreateOrder = async (payload) => {
    const res = await api.createOrder(payload);
    setState((prev) => ({
      ...prev,
      orders: [res.order, ...prev.orders],
      settings: res.settings
    }));
    return res.order;
  };

  const handleVoidOrder = async (id) => {
    const res = await api.voidOrder(id);
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === id ? res.order : o))
    }));
  };

  const handleHoldOrder = async (payload) => {
    const res = await api.holdOrder(payload);
    setState((prev) => ({ ...prev, heldOrders: res.heldOrders }));
  };

  const handleDeleteHeldOrder = async (id) => {
    const res = await api.deleteHeldOrder(id);
    setState((prev) => ({ ...prev, heldOrders: res.heldOrders }));
  };

  const handleAddMenuItem = async (payload) => {
    const res = await api.addMenuItem(payload);
    setState((prev) => ({ ...prev, menu: res.menu }));
  };

  const handleUpdateMenuItem = async (id, payload) => {
    const res = await api.updateMenuItem(id, payload);
    setState((prev) => ({ ...prev, menu: res.menu }));
  };

  const handleDeleteMenuItem = async (id) => {
    const res = await api.deleteMenuItem(id);
    setState((prev) => ({ ...prev, menu: res.menu }));
  };

  const handleAddCategory = async (payload) => {
    const res = await api.addCategory(payload);
    setState((prev) => ({ ...prev, categories: res.categories }));
  };

  const handleUpdateSettings = async (payload) => {
    const res = await api.updateSettings(payload);
    setState((prev) => ({ ...prev, settings: res.settings }));
  };

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>
        Loading 2BRO'S OG SHAWARMA POS...
      </div>
    );
  }

  if (error || !state) {
    return (
      <div style={{ height: '100vh', display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ fontWeight: 800, color: '#dc2626', fontSize: '16px' }}>{error || 'Unable to load POS'}</div>
        <button
          onClick={loadState}
          style={{
            padding: '8px 16px',
            borderRadius: '8px',
            border: 'none',
            background: '#111827',
            color: '#fff',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <RefreshCw size={15} /> Retry
        </button>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top Navbar (hidden on print) */}
      <header
        className="no-print"
        style={{
          background: '#111827',
          color: '#fff',
          padding: '10px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          boxShadow: '0 2px 6px rgba(0,0,0,0.15)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div
            style={{
              background: '#b91c1c',
              color: '#fff',
              fontWeight: 900,
              fontSize: '15px',
              padding: '6px 12px',
              borderRadius: '8px',
              letterSpacing: '0.6px'
            }}
          >
            {state.settings?.shortName || 'OG SHAWARMA'}
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '14px', letterSpacing: '0.3px' }}>
              {state.settings?.restaurantName || "2BRO'S OG SHAWARMA"}
            </div>
            <div style={{ fontSize: '11px', color: '#9ca3af' }}>
              {state.settings?.tagline || 'ROLL • BITE • REPEAT'}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav style={{ display: 'flex', gap: '6px' }}>
          {[
            { id: 'POS', icon: Monitor, label: 'POS Billing' },
            { id: 'BILLS', icon: Receipt, label: `Bills (${state.orders.length})` },
            { id: 'ADMIN', icon: ShieldCheck, label: 'Admin' }
          ].map((nav) => {
            const Icon = nav.icon;
            const active = view === nav.id;
            return (
              <button
                key={nav.id}
                onClick={() => setView(nav.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: '13px',
                  background: active ? '#b91c1c' : '#1f2937',
                  color: active ? '#fff' : '#d1d5db'
                }}
              >
                <Icon size={16} /> {nav.label}
              </button>
            );
          })}
        </nav>

        {/* Today's Live Counter Pill */}
        <div
          title="Daily sales window: 11:00 AM to 3:00 AM"
          style={{
            background: '#1f2937',
            padding: '6px 12px',
            borderRadius: '8px',
            fontSize: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <span
            style={{
              background: '#b91c1c',
              color: '#fff',
              padding: '2px 8px',
              borderRadius: '6px',
              fontWeight: 800
            }}
          >
            Token #{state.settings?.nextTokenNumber ?? 160}
          </span>
          <span style={{ color: '#9ca3af' }}>Today (11AM–3AM):</span>
          <span style={{ fontWeight: 800, color: '#fff' }}>{todaySummary.count} Bills</span>
          <span style={{ fontWeight: 800, color: '#4ade80' }}>₹{todaySummary.total.toFixed(0)}</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="no-print" style={{ flex: 1, padding: '14px 18px' }}>
        {view === 'POS' && (
          <PosScreen
            categories={state.categories}
            menu={state.menu}
            settings={state.settings}
            heldOrders={state.heldOrders || []}
            isModalOpen={Boolean(receiptModal)}
            onCreateOrder={handleCreateOrder}
            onHoldOrder={handleHoldOrder}
            onDeleteHeldOrder={handleDeleteHeldOrder}
            onPrintPreview={(order, mode) => setReceiptModal({ order, mode })}
          />
        )}

        {view === 'BILLS' && (
          <BillsHistory
            orders={state.orders}
            onPrintPreview={(order, mode) => setReceiptModal({ order, mode })}
            onVoidOrder={handleVoidOrder}
          />
        )}

        {view === 'ADMIN' && (
          <AdminDashboard
            orders={state.orders}
            categories={state.categories}
            menu={state.menu}
            settings={state.settings}
            onAddMenuItem={handleAddMenuItem}
            onUpdateMenuItem={handleUpdateMenuItem}
            onDeleteMenuItem={handleDeleteMenuItem}
            onAddCategory={handleAddCategory}
            onUpdateSettings={handleUpdateSettings}
          />
        )}
      </main>

      {/* Receipt / KOT Print Modal */}
      {receiptModal && (
        <ReceiptModal
          order={receiptModal.order}
          settings={state.settings}
          initialMode={receiptModal.mode}
          onClose={() => setReceiptModal(null)}
        />
      )}
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Search, Printer, ChefHat, Ban, Receipt, Layers } from 'lucide-react';
import { getBusinessDate } from '../utils/businessDay';

export default function BillsHistory({ orders, onPrintPreview, onVoidOrder }) {
  const [query, setQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      const matchQuery =
        !q ||
        o.billNo.toLowerCase().includes(q) ||
        String(o.tokenNo || '').includes(q) ||
        (o.customerName || '').toLowerCase().includes(q) ||
        (o.customerPhone || '').toLowerCase().includes(q) ||
        (o.tableNo || '').toLowerCase().includes(q);
      const bizDate = o.businessDate || getBusinessDate(o.createdAt);
      const matchDate = !dateFilter || bizDate === dateFilter;
      const matchStatus = statusFilter === 'ALL' || o.status === statusFilter;
      return matchQuery && matchDate && matchStatus;
    });
  }, [orders, query, dateFilter, statusFilter]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Filters */}
      <div
        style={{
          background: '#fff',
          padding: '14px',
          borderRadius: '12px',
          display: 'flex',
          gap: '10px',
          flexWrap: 'wrap',
          alignItems: 'center',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
        }}
      >
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Bill #, Customer Name, Phone, Table..."
            style={{
              width: '100%',
              padding: '8px 12px 8px 34px',
              borderRadius: '8px',
              border: '1px solid #d1d5db',
              fontSize: '13px'
            }}
          />
        </div>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          style={{
            padding: '8px 10px',
            borderRadius: '8px',
            border: '1px solid #d1d5db',
            fontSize: '13px'
          }}
        />

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{
            padding: '8px 10px',
            borderRadius: '8px',
            border: '1px solid #d1d5db',
            fontSize: '13px'
          }}
        >
          <option value="ALL">All Status</option>
          <option value="PAID">Paid</option>
          <option value="VOID">Voided</option>
        </select>

        {(query || dateFilter || statusFilter !== 'ALL') && (
          <button
            onClick={() => {
              setQuery('');
              setDateFilter('');
              setStatusFilter('ALL');
            }}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #d1d5db',
              background: '#f9fafb',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Reset
          </button>
        )}
      </div>

      {/* Bills Table */}
      <div
        style={{
          background: '#fff',
          borderRadius: '12px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          overflow: 'hidden'
        }}
      >
        {filtered.length === 0 ? (
          <div style={{ padding: '48px 20px', textAlign: 'center', color: '#6b7280' }}>
            <Receipt size={36} strokeWidth={1.5} style={{ marginBottom: '8px', color: '#9ca3af' }} />
            <div style={{ fontWeight: 700, fontSize: '15px' }}>No bills found</div>
            <div style={{ fontSize: '13px', marginTop: '4px' }}>
              Bills generated from the POS screen will appear here for reprinting.
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#f9fafb', borderBottom: '1px solid #e5e7eb', textAlign: 'left' }}>
                  <th style={{ padding: '12px 14px' }}>Token #</th>
                  <th style={{ padding: '12px 14px' }}>Bill #</th>
                  <th style={{ padding: '12px 14px' }}>Date &amp; Time</th>
                  <th style={{ padding: '12px 14px' }}>Type / Table</th>
                  <th style={{ padding: '12px 14px' }}>Customer</th>
                  <th style={{ padding: '12px 14px' }}>Items</th>
                  <th style={{ padding: '12px 14px' }}>Payment</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Total</th>
                  <th style={{ padding: '12px 14px' }}>Status</th>
                  <th style={{ padding: '12px 14px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o) => (
                  <tr key={o.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <td style={{ padding: '12px 14px' }}>
                      {o.tokenNo != null ? (
                        <span
                          style={{
                            background: '#fee2e2',
                            color: '#991b1b',
                            fontWeight: 800,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '12px'
                          }}
                        >
                          #{o.tokenNo}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 800, color: '#111827' }}>{o.billNo}</td>
                    <td style={{ padding: '12px 14px', color: '#4b5563' }}>
                      {new Date(o.createdAt).toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true
                      })}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{ fontWeight: 600 }}>{o.orderType}</span>
                      {o.tableNo ? ` • T${o.tableNo}` : ''}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      {o.customerName || 'Guest'}
                      {o.customerPhone ? <div style={{ fontSize: '11px', color: '#6b7280' }}>{o.customerPhone}</div> : null}
                    </td>
                    <td style={{ padding: '12px 14px', maxWidth: '240px' }}>
                      <div style={{ fontSize: '12px', color: '#374151', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {o.items.map((i) => `${i.qty}x ${i.name}${i.variant ? ` (${i.variant})` : ''}`).join(', ')}
                      </div>
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 600 }}>{o.paymentMethod}</td>
                    <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 800, color: '#b91c1c' }}>
                      ₹{o.total.toFixed(2)}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: o.status === 'VOID' ? '#fee2e2' : '#dcfce7',
                          color: o.status === 'VOID' ? '#991b1b' : '#166534'
                        }}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                        <button
                          onClick={() => onPrintPreview(o, 'BOTH')}
                          title="Reprint KOT + Bill"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '5px 10px',
                            borderRadius: '6px',
                            border: 'none',
                            background: '#111827',
                            color: '#fff',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          <Layers size={13} /> KOT+Bill
                        </button>
                        <button
                          onClick={() => onPrintPreview(o, 'BILL')}
                          title="Reprint Bill"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '5px 10px',
                            borderRadius: '6px',
                            border: '1px solid #d1d5db',
                            background: '#fff',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          <Printer size={13} /> Bill
                        </button>
                        <button
                          onClick={() => onPrintPreview(o, 'KOT')}
                          title="Reprint KOT"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            padding: '5px 10px',
                            borderRadius: '6px',
                            border: '1px solid #d1d5db',
                            background: '#fff',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          <ChefHat size={13} /> KOT
                        </button>
                        {o.status !== 'VOID' && (
                          <button
                            onClick={() => {
                              if (window.confirm(`Void bill ${o.billNo}?`)) {
                                onVoidOrder(o.id);
                              }
                            }}
                            title="Void Bill"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              padding: '5px 8px',
                              borderRadius: '6px',
                              border: '1px solid #fecaca',
                              background: '#fff',
                              color: '#dc2626',
                              cursor: 'pointer'
                            }}
                          >
                            <Ban size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

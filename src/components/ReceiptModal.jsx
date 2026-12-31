import React, { useEffect, useRef, useState } from 'react';
import { Printer, X, FileText, ChefHat, Layers } from 'lucide-react';

export default function ReceiptModal({ order, settings, initialMode = 'BOTH', onClose }) {
  const [mode, setMode] = useState(initialMode); // 'BOTH' | 'BILL' | 'KOT'
  const paperWidth = settings?.paperWidth || '80mm';
  const altTapRef = useRef({ count: 0, lastAt: 0 });

  useEffect(() => {
    if (!order) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      // Track double-tap Alt sequence (Alt, Alt, then A)
      if (e.key === 'Alt' && !e.repeat) {
        const now = Date.now();
        if (now - altTapRef.current.lastAt < 1200) {
          altTapRef.current.count += 1;
        } else {
          altTapRef.current.count = 1;
        }
        altTapRef.current.lastAt = now;
        return;
      }

      // Trigger print on Alt+A OR after double-tap Alt + A
      if (e.key.toLowerCase() === 'a') {
        const now = Date.now();
        const doubleAltReady = altTapRef.current.count >= 2 && now - altTapRef.current.lastAt < 1500;
        if (e.altKey || doubleAltReady) {
          e.preventDefault();
          altTapRef.current = { count: 0, lastAt: 0 };
          window.print();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const formatDateTime = (iso) => {
    const d = new Date(iso);
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const totalQty = order.items.reduce((sum, item) => sum + item.qty, 0);

  const renderKotSection = () => (
    <div>
      <div style={{ textAlign: 'center', marginBottom: '6px' }}>
        <div style={{ fontSize: '14px', fontWeight: 900 }}>KITCHEN ORDER TICKET (KOT)</div>
        <div style={{ fontSize: '11px', fontWeight: 700 }}>
          {settings?.shortName || 'OG SHAWARMA'}
        </div>
        {order.tokenNo != null && (
          <div
            style={{
              marginTop: '6px',
              padding: '4px 10px',
              border: '2px solid #000',
              display: 'inline-block',
              fontSize: '20px',
              fontWeight: 900,
              letterSpacing: '0.5px'
            }}
          >
            TOKEN #{order.tokenNo}
          </div>
        )}
      </div>

      <div style={{ borderTop: '1px dashed #000', margin: '6px 0' }} />

      <div style={{ fontSize: '11px', fontWeight: 700 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>{order.kotNo || 'KOT'}</span>
          <span>{order.orderType}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 400 }}>
          <span>{formatDateTime(order.createdAt)}</span>
          {order.tableNo && <span><strong>Tbl: {order.tableNo}</strong></span>}
        </div>
      </div>

      <div style={{ borderTop: '1px dashed #000', margin: '6px 0' }} />

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontWeight: 700,
          borderBottom: '1px dashed #000',
          paddingBottom: '4px',
          fontSize: '11px'
        }}
      >
        <span>ITEM</span>
        <span>QTY</span>
      </div>

      <div style={{ padding: '6px 0' }}>
        {order.items.map((item, idx) => (
          <div key={idx} style={{ marginBottom: '6px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 700 }}>
              <span style={{ paddingRight: '8px' }}>
                {item.name}
                {item.variant ? ` (${item.variant})` : ''}
              </span>
              <span>x{item.qty}</span>
            </div>
            {item.note && (
              <div style={{ fontSize: '11px', fontWeight: 700 }}>
                &gt;&gt; NOTE: {item.note}
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ borderTop: '1px dashed #000', margin: '6px 0' }} />
      <div style={{ textAlign: 'center', fontWeight: 700, fontSize: '12px' }}>
        TOTAL ITEMS: {totalQty}
      </div>
    </div>
  );

  const renderBillSection = () => (
    <div>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '8px' }}>
        <div style={{ fontSize: '16px', fontWeight: 900, letterSpacing: '0.5px' }}>
          {settings?.restaurantName || "2BRO'S OG SHAWARMA"}
        </div>
        {settings?.tagline && (
          <div style={{ fontSize: '10px', fontWeight: 700, marginTop: '2px' }}>
            {settings.tagline}
          </div>
        )}
        {settings?.address && (
          <div style={{ fontSize: '10px', marginTop: '2px' }}>{settings.address}</div>
        )}
        {settings?.phone && (
          <div style={{ fontSize: '10px' }}>Ph: {settings.phone}</div>
        )}
        {settings?.gstin && (
          <div style={{ fontSize: '10px' }}>GSTIN: {settings.gstin}</div>
        )}
        {order.tokenNo != null && (
          <div
            style={{
              marginTop: '6px',
              padding: '3px 10px',
              border: '2px solid #000',
              display: 'inline-block',
              fontSize: '18px',
              fontWeight: 900
            }}
          >
            TOKEN #{order.tokenNo}
          </div>
        )}
      </div>

      <div style={{ borderTop: '1px dashed #000', margin: '6px 0' }} />

      {/* Bill Meta */}
      <div style={{ fontSize: '11px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span><strong>Bill:</strong> {order.billNo}</span>
          <span><strong>{order.orderType}</strong></span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>{formatDateTime(order.createdAt)}</span>
          {order.tableNo && <span>Tbl: {order.tableNo}</span>}
        </div>
        {(order.customerName || order.customerPhone) && (
          <div style={{ marginTop: '2px' }}>
            Cust: {order.customerName || 'Guest'} {order.customerPhone ? `(${order.customerPhone})` : ''}
          </div>
        )}
        {order.status === 'VOID' && (
          <div
            style={{
              textAlign: 'center',
              fontWeight: 900,
              border: '1px solid #000',
              marginTop: '4px',
              padding: '2px'
            }}
          >
            *** VOID / CANCELLED ***
          </div>
        )}
      </div>

      <div style={{ borderTop: '1px dashed #000', margin: '6px 0' }} />

      {/* Items Table */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 34px 48px 54px',
          fontWeight: 700,
          fontSize: '11px',
          paddingBottom: '4px',
          borderBottom: '1px dashed #000'
        }}
      >
        <span>ITEM</span>
        <span style={{ textAlign: 'center' }}>QTY</span>
        <span style={{ textAlign: 'right' }}>RATE</span>
        <span style={{ textAlign: 'right' }}>AMT</span>
      </div>

      <div style={{ padding: '4px 0' }}>
        {order.items.map((item, idx) => (
          <div key={idx} style={{ marginBottom: '4px' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 34px 48px 54px',
                alignItems: 'start',
                fontSize: '11px'
              }}
            >
              <span style={{ paddingRight: '4px', wordBreak: 'break-word' }}>
                {item.name}
                {item.variant ? ` (${item.variant})` : ''}
              </span>
              <span style={{ textAlign: 'center' }}>{item.qty}</span>
              <span style={{ textAlign: 'right' }}>{item.price}</span>
              <span style={{ textAlign: 'right', fontWeight: 700 }}>
                {(item.price * item.qty).toFixed(0)}
              </span>
            </div>
            {item.note && (
              <div style={{ fontSize: '10px', fontStyle: 'italic', paddingLeft: '6px' }}>
                * {item.note}
              </div>
            )}
          </div>
        ))}
      </div>

      <div style={{ borderTop: '1px dashed #000', margin: '6px 0' }} />

      {/* Totals */}
      <div style={{ fontSize: '11px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Items: {order.items.length} | Qty: {totalQty}</span>
          <span>Sub: ₹{order.subtotal.toFixed(2)}</span>
        </div>
        {order.discountAmount > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>
              Discount {order.discountType === 'PERCENT' ? `(${order.discountValue}%)` : ''}
            </span>
            <span>-₹{order.discountAmount.toFixed(2)}</span>
          </div>
        )}
        {order.taxAmount > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>{settings?.taxLabel || 'GST'} ({order.taxRate}%)</span>
            <span>₹{order.taxAmount.toFixed(2)}</span>
          </div>
        )}
      </div>

      <div style={{ borderTop: '1px solid #000', margin: '6px 0' }} />

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '15px',
          fontWeight: 900
        }}
      >
        <span>TOTAL</span>
        <span>₹{order.total.toFixed(2)}</span>
      </div>

      <div style={{ borderTop: '1px solid #000', margin: '6px 0' }} />

      {/* Payment Info */}
      <div style={{ fontSize: '11px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span>Paid via: <strong>{order.paymentMethod}</strong></span>
          {order.paymentMethod === 'CASH' && order.cashTendered > 0 && (
            <span>Recd: ₹{order.cashTendered.toFixed(0)}</span>
          )}
        </div>
        {order.paymentMethod === 'CASH' && order.changeDue > 0 && (
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>Change Due:</span>
            <span>₹{order.changeDue.toFixed(2)}</span>
          </div>
        )}
      </div>

      <div style={{ borderTop: '1px dashed #000', margin: '8px 0' }} />

      {/* Footer */}
      <div style={{ textAlign: 'center', fontSize: '10px' }}>
        <div style={{ fontWeight: 700 }}>THANK YOU! VISIT AGAIN</div>
        {settings?.footerNote && (
          <div style={{ marginTop: '3px', fontWeight: 700 }}>{settings.footerNote}</div>
        )}
        {(settings?.instagram || '@ogshawarma.nagpur') && (
          <div style={{ marginTop: '4px', fontWeight: 700 }}>
            Instagram: {settings?.instagram || '@ogshawarma.nagpur'}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div
      className="print-only-container"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(17, 24, 39, 0.7)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: '16px',
        overflowY: 'auto'
      }}
    >
      {/* Controls bar (hidden on print) */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: '#1f2937',
          color: '#fff',
          padding: '10px 16px',
          borderRadius: '12px',
          marginBottom: '12px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.3)',
          flexWrap: 'wrap'
        }}
      >
        <button
          onClick={() => setMode('BOTH')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 13px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '13px',
            background: mode === 'BOTH' ? '#b91c1c' : '#374151',
            color: '#fff'
          }}
        >
          <Layers size={15} /> KOT + Bill
        </button>
        <button
          onClick={() => setMode('BILL')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 13px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '13px',
            background: mode === 'BILL' ? '#b91c1c' : '#374151',
            color: '#fff'
          }}
        >
          <FileText size={15} /> Bill Only
        </button>
        <button
          onClick={() => setMode('KOT')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '7px 13px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '13px',
            background: mode === 'KOT' ? '#b91c1c' : '#374151',
            color: '#fff'
          }}
        >
          <ChefHat size={15} /> KOT Only
        </button>

        <div style={{ width: '1px', height: '24px', background: '#4b5563', margin: '0 4px' }} />

        <button
          onClick={() => window.print()}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '8px 18px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            fontWeight: 700,
            fontSize: '13px',
            background: '#16a34a',
            color: '#fff'
          }}
        >
          <Printer size={16} /> Print {mode === 'BOTH' ? 'KOT + Bill' : mode === 'KOT' ? 'KOT' : 'Bill'} (Alt+A)
        </button>

        <button
          onClick={onClose}
          title="Close"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '7px',
            borderRadius: '8px',
            border: 'none',
            cursor: 'pointer',
            background: '#374151',
            color: '#d1d5db'
          }}
        >
          <X size={18} />
        </button>
      </div>

      {/* Thermal Receipt Paper */}
      <div
        className={`thermal-receipt width-${paperWidth}`}
        style={{
          width: paperWidth === '58mm' ? '260px' : '330px',
          background: '#fff',
          color: '#111',
          fontFamily: "'Courier New', Courier, monospace",
          fontSize: paperWidth === '58mm' ? '11px' : '12px',
          lineHeight: 1.4,
          padding: '18px 14px',
          borderRadius: '4px',
          boxShadow: '0 20px 40px rgba(0,0,0,0.35)',
          maxHeight: '80vh',
          overflowY: 'auto'
        }}
      >
        {mode === 'BOTH' && (
          <>
            {renderKotSection()}
            <div
              className="receipt-page-break"
              style={{
                borderTop: '2px dashed #9ca3af',
                margin: '16px 0',
                textAlign: 'center',
                fontSize: '10px',
                color: '#6b7280',
                paddingTop: '4px'
              }}
            >
              ✂ --- CUT HERE (CUSTOMER BILL) --- ✂
            </div>
            {renderBillSection()}
          </>
        )}
        {mode === 'KOT' && renderKotSection()}
        {mode === 'BILL' && renderBillSection()}
      </div>
    </div>
  );
}

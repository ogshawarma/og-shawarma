import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Printer,
  ChefHat,
  PauseCircle,
  PlayCircle,
  ShoppingBag,
  Utensils,
  Bike,
  Banknote,
  Smartphone,
  CreditCard,
  StickyNote,
  Keyboard,
  X
} from 'lucide-react';

export default function PosScreen({
  categories,
  menu,
  settings,
  heldOrders,
  isModalOpen = false,
  onCreateOrder,
  onHoldOrder,
  onDeleteHeldOrder,
  onPrintPreview
}) {
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [orderType, setOrderType] = useState('DINE-IN');
  const [tableNo, setTableNo] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discountType, setDiscountType] = useState('FLAT'); // 'FLAT' | 'PERCENT'
  const [discountValue, setDiscountValue] = useState('');
  const [applyTax, setApplyTax] = useState(Number(settings?.taxRate || 0) > 0);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [cashTendered, setCashTendered] = useState('');
  const [editingNoteKey, setEditingNoteKey] = useState(null);
  const [showHeldDrawer, setShowHeldDrawer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [awaitingQty, setAwaitingQty] = useState(null); // { key, shortcutKey, name, variant, qtyTyped }
  const [awaitingVariant, setAwaitingVariant] = useState(null); // menu item with variants

  const handleSaveRef = useRef(null);

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menu.filter((item) => {
      const catMatch = selectedCategory === 'ALL' || item.categoryId === selectedCategory;
      const searchMatch = !q || item.name.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [menu, selectedCategory, search]);

  const addToCart = (item, variant = null) => {
    if (!item.available) return;
    const price = variant ? variant.price : item.price;
    const variantLabel = variant ? variant.label : null;
    const key = variantLabel ? `${item.id}__${variantLabel}` : item.id;

    setCart((prev) => {
      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) => (c.key === key ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          key,
          id: item.id,
          name: item.name,
          categoryId: item.categoryId,
          variant: variantLabel,
          price,
          qty: 1,
          note: ''
        }
      ];
    });
  };

  const updateQty = (key, delta) => {
    setCart((prev) =>
      prev
        .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const setItemQty = (key, newQty) => {
    setCart((prev) => {
      if (newQty <= 0) return prev.filter((c) => c.key !== key);
      return prev.map((c) => (c.key === key ? { ...c, qty: newQty } : c));
    });
  };

  const updateNote = (key, note) => {
    setCart((prev) => prev.map((c) => (c.key === key ? { ...c, note } : c)));
  };

  const clearCart = () => {
    setCart([]);
    setTableNo('');
    setCustomerName('');
    setCustomerPhone('');
    setDiscountValue('');
    setCashTendered('');
    setEditingNoteKey(null);
    setAwaitingQty(null);
    setAwaitingVariant(null);
  };

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );

  const discountNum = Number(discountValue) || 0;
  const discountAmount = useMemo(() => {
    if (discountNum <= 0) return 0;
    if (discountType === 'PERCENT') {
      return Math.min(subtotal, (subtotal * Math.min(discountNum, 100)) / 100);
    }
    return Math.min(subtotal, discountNum);
  }, [subtotal, discountType, discountNum]);

  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxRate = applyTax ? Number(settings?.taxRate || 0) : 0;
  const taxAmount = (taxableAmount * taxRate) / 100;
  const total = Math.round((taxableAmount + taxAmount) * 100) / 100;

  const cashNum = Number(cashTendered) || 0;
  const changeDue = paymentMethod === 'CASH' && cashNum > total ? cashNum - total : 0;

  const handleSaveAndPrint = async (mode = 'BOTH') => {
    if (cart.length === 0 || submitting) return;
    setSubmitting(true);
    try {
      const payload = {
        orderType,
        tableNo: tableNo.trim(),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        items: cart,
        subtotal,
        discountType,
        discountValue: discountNum,
        discountAmount,
        taxRate,
        taxAmount,
        total,
        paymentMethod,
        cashTendered: paymentMethod === 'CASH' ? (cashNum || total) : 0,
        changeDue
      };
      const savedOrder = await onCreateOrder(payload);
      clearCart();
      onPrintPreview(savedOrder, mode);
    } finally {
      setSubmitting(false);
    }
  };

  handleSaveRef.current = () => handleSaveAndPrint('BOTH');

  useEffect(() => {
    const onKeyDown = (e) => {
      if (isModalOpen || showHeldDrawer) return;

      // Alt + Space => Confirm & Print Bill
      if (e.altKey && (e.code === 'Space' || e.key === ' ')) {
        e.preventDefault();
        e.stopPropagation();
        if (cart.length > 0 && handleSaveRef.current) {
          handleSaveRef.current();
        }
        return;
      }

      const tag = document.activeElement?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (isTyping) {
        if (e.key === 'Escape') {
          document.activeElement.blur();
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      // Waiting for Half/Full variant on Biryani
      if (awaitingVariant) {
        const k = e.key.toUpperCase();
        if (k === 'H' || k === '1') {
          e.preventDefault();
          const v = awaitingVariant.variants.find((vr) => vr.label === 'HALF') || awaitingVariant.variants[0];
          addToCart(awaitingVariant, v);
          setAwaitingQty({
            key: `${awaitingVariant.id}__${v.label}`,
            shortcutKey: awaitingVariant.shortcutKey,
            name: awaitingVariant.name,
            variant: v.label,
            qtyTyped: ''
          });
          setAwaitingVariant(null);
          return;
        }
        if (k === 'F' || k === '2') {
          e.preventDefault();
          const v = awaitingVariant.variants.find((vr) => vr.label === 'FULL') || awaitingVariant.variants[1];
          addToCart(awaitingVariant, v);
          setAwaitingQty({
            key: `${awaitingVariant.id}__${v.label}`,
            shortcutKey: awaitingVariant.shortcutKey,
            name: awaitingVariant.name,
            variant: v.label,
            qtyTyped: ''
          });
          setAwaitingVariant(null);
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          setAwaitingVariant(null);
          return;
        }
      }

      // Waiting for numeric quantity for the just-added item
      if (awaitingQty) {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          const nextTyped = awaitingQty.qtyTyped + e.key;
          const num = parseInt(nextTyped, 10);
          setItemQty(awaitingQty.key, num);
          if (num <= 0) {
            setAwaitingQty(null);
          } else {
            setAwaitingQty({ ...awaitingQty, qtyTyped: nextTyped });
          }
          return;
        }
        if (e.key === 'Enter' || e.key === 'Escape') {
          e.preventDefault();
          setAwaitingQty(null);
          return;
        }
      }

      // Alphabet shortcut key for menu items
      if (/^[a-zA-Z]$/.test(e.key)) {
        const letter = e.key.toUpperCase();
        const item = menu.find((m) => m.available && (m.shortcutKey || '').toUpperCase() === letter);
        if (item) {
          e.preventDefault();
          if (Array.isArray(item.variants) && item.variants.length > 0) {
            setAwaitingQty(null);
            setAwaitingVariant(item);
          } else {
            setAwaitingVariant(null);
            addToCart(item);
            setAwaitingQty({
              key: item.id,
              shortcutKey: item.shortcutKey,
              name: item.name,
              variant: null,
              qtyTyped: ''
            });
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, showHeldDrawer, cart.length, awaitingQty, awaitingVariant, menu]);

  const handleQuickKot = () => {
    if (cart.length === 0) return;
    const tempKot = {
      billNo: 'DRAFT',
      kotNo: `KOT-${settings?.nextKotNumber || 101}`,
      createdAt: new Date().toISOString(),
      orderType,
      tableNo: tableNo.trim(),
      items: cart,
      subtotal,
      discountAmount,
      taxRate,
      taxAmount,
      total,
      paymentMethod
    };
    onPrintPreview(tempKot, 'KOT');
  };

  const handleHold = async () => {
    if (cart.length === 0) return;
    await onHoldOrder({
      orderType,
      tableNo: tableNo.trim(),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      items: cart
    });
    clearCart();
  };

  const handleRecall = async (held) => {
    setCart(held.items || []);
    setOrderType(held.orderType || 'DINE-IN');
    setTableNo(held.tableNo || '');
    setCustomerName(held.customerName || '');
    setCustomerPhone(held.customerPhone || '');
    await onDeleteHeldOrder(held.id);
    setShowHeldDrawer(false);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '16px', height: 'calc(100vh - 76px)' }}>
      {/* LEFT: MENU SELECTION */}
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0, gap: '12px' }}>
        {/* Search + Category Filter Bar */}
        <div
          style={{
            background: '#fff',
            padding: '12px',
            borderRadius: '12px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px'
          }}
        >
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search
                size={17}
                style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search shawarma, sandwich, fries, biryani..."
                style={{
                  width: '100%',
                  padding: '9px 12px 9px 36px',
                  borderRadius: '8px',
                  border: '1px solid #d1d5db',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  style={{
                    position: 'absolute',
                    right: '8px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    border: 'none',
                    background: 'transparent',
                    cursor: 'pointer',
                    color: '#6b7280'
                  }}
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <button
              onClick={() => setShowHeldDrawer(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '9px 14px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                background: heldOrders.length > 0 ? '#fef3c7' : '#fff',
                color: heldOrders.length > 0 ? '#92400e' : '#374151',
                fontWeight: 600,
                fontSize: '13px',
                cursor: 'pointer',
                whiteSpace: 'nowrap'
              }}
            >
              <PlayCircle size={16} />
              Held ({heldOrders.length})
            </button>
          </div>

          {/* Category Tabs */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setSelectedCategory('ALL')}
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '12px',
                letterSpacing: '0.3px',
                background: selectedCategory === 'ALL' ? '#111827' : '#f3f4f6',
                color: selectedCategory === 'ALL' ? '#fff' : '#374151'
              }}
            >
              ALL ITEMS ({menu.length})
            </button>
            {categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '8px',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: 700,
                    fontSize: '12px',
                    letterSpacing: '0.3px',
                    background: active ? '#b91c1c' : '#f3f4f6',
                    color: active ? '#fff' : '#374151'
                  }}
                >
                  [{cat.code}] {cat.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Keyboard Fast-Billing Status Bar */}
        <div
          style={{
            background: awaitingVariant || awaitingQty ? '#fef3c7' : '#111827',
            color: awaitingVariant || awaitingQty ? '#92400e' : '#e5e7eb',
            padding: '8px 14px',
            borderRadius: '10px',
            fontSize: '12px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            border: awaitingVariant || awaitingQty ? '1.5px solid #f59e0b' : 'none'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Keyboard size={16} />
            {awaitingVariant ? (
              <span>
                Selected <strong>[{awaitingVariant.shortcutKey}] {awaitingVariant.name}</strong> — Press{' '}
                <strong>H</strong> (HALF) or <strong>F</strong> (FULL) • Esc to cancel
              </span>
            ) : awaitingQty ? (
              <span>
                Added <strong>[{awaitingQty.shortcutKey}] {awaitingQty.name}{awaitingQty.variant ? ` (${awaitingQty.variant})` : ''}</strong> — Press{' '}
                <strong>1–9</strong> for quantity{awaitingQty.qtyTyped ? ` (Qty: ${awaitingQty.qtyTyped})` : ' (default 1)'} • Enter or next item key to continue
              </span>
            ) : (
              <span>
                Fast Keys: Press <strong>[A–T]</strong> to add item → <strong>[1–9]</strong> for qty → <strong>Alt + Space</strong> to confirm bill
              </span>
            )}
          </div>
          {(awaitingQty || awaitingVariant) && (
            <button
              onClick={() => {
                setAwaitingQty(null);
                setAwaitingVariant(null);
              }}
              style={{
                border: 'none',
                background: '#92400e',
                color: '#fff',
                borderRadius: '6px',
                padding: '3px 8px',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Done (Esc)
            </button>
          )}
        </div>

        {/* Menu Grid */}
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
            gap: '12px',
            alignContent: 'start',
            paddingRight: '4px'
          }}
        >
          {filteredMenu.map((item) => {
            const hasVariants = Array.isArray(item.variants) && item.variants.length > 0;
            const cat = categories.find((c) => c.id === item.categoryId);

            return (
              <div
                key={item.id}
                onClick={() => {
                  if (!hasVariants && item.available) addToCart(item);
                }}
                style={{
                  background: '#fff',
                  borderRadius: '12px',
                  padding: '14px',
                  border: '1px solid #e5e7eb',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                  cursor: !hasVariants && item.available ? 'pointer' : 'default',
                  opacity: item.available ? 1 : 0.5,
                  transition: 'transform 0.1s, border-color 0.1s'
                }}
                onMouseEnter={(e) => {
                  if (item.available) e.currentTarget.style.borderColor = '#b91c1c';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#e5e7eb';
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', gap: '6px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                      {item.shortcutKey && (
                        <span
                          style={{
                            background: '#111827',
                            color: '#fff',
                            fontSize: '11px',
                            fontWeight: 900,
                            padding: '2px 7px',
                            borderRadius: '5px',
                            flexShrink: 0
                          }}
                        >
                          {item.shortcutKey}
                        </span>
                      )}
                      <span
                        style={{
                          fontSize: '10px',
                          fontWeight: 700,
                          color: '#6b7280',
                          textTransform: 'uppercase',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}
                      >
                        {cat?.name || ''}
                      </span>
                    </div>
                    {/* Veg / Non-Veg Square Indicator */}
                    <span
                      title={item.isVeg ? 'Veg' : 'Non-Veg'}
                      style={{
                        width: '14px',
                        height: '14px',
                        borderRadius: '3px',
                        border: `1.5px solid ${item.isVeg ? '#16a34a' : '#dc2626'}`,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <span
                        style={{
                          width: '7px',
                          height: '7px',
                          borderRadius: '50%',
                          background: item.isVeg ? '#16a34a' : '#dc2626'
                        }}
                      />
                    </span>
                  </div>

                  <div style={{ fontWeight: 700, fontSize: '14px', color: '#111827', lineHeight: 1.3 }}>
                    {item.name}
                  </div>
                </div>

                {!item.available ? (
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#dc2626' }}>OUT OF STOCK</div>
                ) : hasVariants ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                    {item.variants.map((v) => (
                      <button
                        key={v.label}
                        onClick={(e) => {
                          e.stopPropagation();
                          addToCart(item, v);
                        }}
                        style={{
                          padding: '7px 6px',
                          borderRadius: '8px',
                          border: '1px solid #fecaca',
                          background: '#fef2f2',
                          color: '#991b1b',
                          fontWeight: 700,
                          fontSize: '12px',
                          cursor: 'pointer'
                        }}
                      >
                        {v.label} ₹{v.price}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 800, fontSize: '16px', color: '#b91c1c' }}>
                      ₹{item.price}
                    </span>
                    <span
                      style={{
                        background: '#111827',
                        color: '#fff',
                        borderRadius: '6px',
                        padding: '4px 10px',
                        fontSize: '12px',
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Plus size={13} /> ADD
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT: BILLING CART */}
      <div
        style={{
          background: '#fff',
          borderRadius: '12px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          overflow: 'hidden'
        }}
      >
        {/* Order Type & Customer Bar */}
        <div style={{ padding: '12px', borderBottom: '1px solid #e5e7eb', background: '#f9fafb' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontSize: '12px', fontWeight: 800, color: '#111827' }}>CURRENT ORDER</span>
            <span
              style={{
                fontSize: '12px',
                fontWeight: 800,
                background: '#fee2e2',
                color: '#991b1b',
                padding: '2px 9px',
                borderRadius: '6px'
              }}
            >
              Token #{settings?.nextTokenNumber ?? 160}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginBottom: '8px' }}>
            {[
              { id: 'DINE-IN', icon: Utensils, label: 'Dine-In' },
              { id: 'TAKEAWAY', icon: ShoppingBag, label: 'Takeaway' },
              { id: 'DELIVERY', icon: Bike, label: 'Delivery' }
            ].map((t) => {
              const Icon = t.icon;
              const active = orderType === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setOrderType(t.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '5px',
                    padding: '7px 6px',
                    borderRadius: '8px',
                    border: active ? '1.5px solid #b91c1c' : '1px solid #d1d5db',
                    background: active ? '#fef2f2' : '#fff',
                    color: active ? '#b91c1c' : '#374151',
                    fontWeight: 700,
                    fontSize: '12px',
                    cursor: 'pointer'
                  }}
                >
                  <Icon size={14} /> {t.label}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: orderType === 'DINE-IN' ? '80px 1fr 1fr' : '1fr 1fr', gap: '6px' }}>
            {orderType === 'DINE-IN' && (
              <input
                type="text"
                placeholder="Table #"
                value={tableNo}
                onChange={(e) => setTableNo(e.target.value)}
                style={{
                  padding: '6px 8px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  fontSize: '12px'
                }}
              />
            )}
            <input
              type="text"
              placeholder="Customer Name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              style={{
                padding: '6px 8px',
                borderRadius: '6px',
                border: '1px solid #d1d5db',
                fontSize: '12px'
              }}
            />
            <input
              type="text"
              placeholder="Phone (opt.)"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              style={{
                padding: '6px 8px',
                borderRadius: '6px',
                border: '1px solid #d1d5db',
                fontSize: '12px'
              }}
            />
          </div>
        </div>

        {/* Cart Items */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px' }}>
          {cart.length === 0 ? (
            <div
              style={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#9ca3af',
                textAlign: 'center',
                padding: '20px'
              }}
            >
              <ShoppingBag size={38} strokeWidth={1.5} style={{ marginBottom: '8px' }} />
              <div style={{ fontWeight: 600, fontSize: '14px', color: '#6b7280' }}>No items in bill</div>
              <div style={{ fontSize: '12px', marginTop: '4px' }}>
                Click any item on the left to start billing
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {cart.map((item) => (
                <div
                  key={item.key}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid #e5e7eb',
                    background: '#fafafa'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, fontSize: '13px', color: '#111827' }}>
                        {item.name}
                        {item.variant && (
                          <span
                            style={{
                              marginLeft: '6px',
                              fontSize: '10px',
                              background: '#fee2e2',
                              color: '#991b1b',
                              padding: '1px 6px',
                              borderRadius: '4px'
                            }}
                          >
                            {item.variant}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
                        ₹{item.price} × {item.qty} = <strong style={{ color: '#111827' }}>₹{item.price * item.qty}</strong>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button
                        onClick={() => setEditingNoteKey(editingNoteKey === item.key ? null : item.key)}
                        title="Add kitchen note"
                        style={{
                          padding: '4px',
                          borderRadius: '6px',
                          border: '1px solid #d1d5db',
                          background: item.note ? '#fef3c7' : '#fff',
                          cursor: 'pointer',
                          color: '#4b5563'
                        }}
                      >
                        <StickyNote size={13} />
                      </button>
                      <button
                        onClick={() => updateQty(item.key, -1)}
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '6px',
                          border: '1px solid #d1d5db',
                          background: '#fff',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Minus size={13} />
                      </button>
                      <span style={{ minWidth: '20px', textAlign: 'center', fontWeight: 700, fontSize: '13px' }}>
                        {item.qty}
                      </span>
                      <button
                        onClick={() => updateQty(item.key, 1)}
                        style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '6px',
                          border: 'none',
                          background: '#111827',
                          color: '#fff',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>

                  {(editingNoteKey === item.key || item.note) && (
                    <input
                      type="text"
                      value={item.note}
                      onChange={(e) => updateNote(item.key, e.target.value)}
                      placeholder="Kitchen note (e.g. extra spicy, less mayo)"
                      style={{
                        marginTop: '6px',
                        width: '100%',
                        padding: '5px 8px',
                        borderRadius: '6px',
                        border: '1px solid #d1d5db',
                        fontSize: '11px',
                        background: '#fff'
                      }}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Summary, Discount, Payment & Print */}
        <div style={{ padding: '12px', borderTop: '1px solid #e5e7eb', background: '#f9fafb' }}>
          {/* Discount & Tax row */}
          <div style={{ display: 'flex', gap: '6px', marginBottom: '8px', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#4b5563' }}>Disc:</span>
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value)}
              style={{ padding: '4px 6px', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '12px' }}
            >
              <option value="FLAT">₹ Flat</option>
              <option value="PERCENT">% Off</option>
            </select>
            <input
              type="number"
              min="0"
              placeholder="0"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              style={{
                width: '70px',
                padding: '4px 8px',
                borderRadius: '6px',
                border: '1px solid #d1d5db',
                fontSize: '12px'
              }}
            />

            {Number(settings?.taxRate || 0) > 0 && (
              <label style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={applyTax}
                  onChange={(e) => setApplyTax(e.target.checked)}
                />
                {settings.taxLabel} ({settings.taxRate}%)
              </label>
            )}
          </div>

          {/* Totals */}
          <div style={{ fontSize: '13px', display: 'flex', flexDirection: 'column', gap: '3px', marginBottom: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4b5563' }}>
              <span>Subtotal</span>
              <span>₹{subtotal.toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#16a34a' }}>
                <span>Discount</span>
                <span>-₹{discountAmount.toFixed(2)}</span>
              </div>
            )}
            {taxAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#4b5563' }}>
                <span>{settings?.taxLabel || 'GST'} ({taxRate}%)</span>
                <span>₹{taxAmount.toFixed(2)}</span>
              </div>
            )}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '18px',
                fontWeight: 900,
                color: '#111827',
                paddingTop: '4px',
                borderTop: '1px dashed #d1d5db'
              }}
            >
              <span>TOTAL</span>
              <span style={{ color: '#b91c1c' }}>₹{total.toFixed(2)}</span>
            </div>
          </div>

          {/* Payment Method */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', marginBottom: '8px' }}>
            {[
              { id: 'CASH', icon: Banknote, label: 'Cash' },
              { id: 'UPI', icon: Smartphone, label: 'UPI' },
              { id: 'CARD', icon: CreditCard, label: 'Card' }
            ].map((p) => {
              const Icon = p.icon;
              const active = paymentMethod === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setPaymentMethod(p.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '5px',
                    padding: '6px',
                    borderRadius: '7px',
                    border: active ? '1.5px solid #111827' : '1px solid #d1d5db',
                    background: active ? '#111827' : '#fff',
                    color: active ? '#fff' : '#374151',
                    fontWeight: 700,
                    fontSize: '12px',
                    cursor: 'pointer'
                  }}
                >
                  <Icon size={14} /> {p.label}
                </button>
              );
            })}
          </div>

          {paymentMethod === 'CASH' && total > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
              <input
                type="number"
                placeholder={`Cash Recd (₹${total})`}
                value={cashTendered}
                onChange={(e) => setCashTendered(e.target.value)}
                style={{
                  flex: 1,
                  padding: '6px 8px',
                  borderRadius: '6px',
                  border: '1px solid #d1d5db',
                  fontSize: '12px'
                }}
              />
              {[100, 200, 500].map((amt) => (
                <button
                  key={amt}
                  onClick={() => setCashTendered(String(amt))}
                  style={{
                    padding: '6px 8px',
                    borderRadius: '6px',
                    border: '1px solid #d1d5db',
                    background: '#fff',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  ₹{amt}
                </button>
              ))}
              {changeDue > 0 && (
                <span style={{ fontSize: '12px', fontWeight: 800, color: '#16a34a', whiteSpace: 'nowrap' }}>
                  Chg: ₹{changeDue.toFixed(0)}
                </span>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: 'auto auto auto 1fr', gap: '6px' }}>
            <button
              onClick={clearCart}
              disabled={cart.length === 0}
              title="Clear Cart"
              style={{
                padding: '10px',
                borderRadius: '8px',
                border: '1px solid #fecaca',
                background: '#fff',
                color: '#dc2626',
                cursor: cart.length ? 'pointer' : 'not-allowed',
                opacity: cart.length ? 1 : 0.5
              }}
            >
              <Trash2 size={17} />
            </button>
            <button
              onClick={handleHold}
              disabled={cart.length === 0}
              title="Hold Order"
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #d1d5db',
                background: '#fff',
                color: '#374151',
                fontWeight: 700,
                fontSize: '12px',
                cursor: cart.length ? 'pointer' : 'not-allowed',
                opacity: cart.length ? 1 : 0.5,
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <PauseCircle size={15} /> Hold
            </button>
            <button
              onClick={handleQuickKot}
              disabled={cart.length === 0}
              title="Print Kitchen Order Ticket"
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #111827',
                background: '#fff',
                color: '#111827',
                fontWeight: 700,
                fontSize: '12px',
                cursor: cart.length ? 'pointer' : 'not-allowed',
                opacity: cart.length ? 1 : 0.5,
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <ChefHat size={15} /> KOT
            </button>
            <button
              onClick={() => handleSaveAndPrint('BOTH')}
              disabled={cart.length === 0 || submitting}
              style={{
                padding: '10px 14px',
                borderRadius: '8px',
                border: 'none',
                background: cart.length ? '#b91c1c' : '#d1d5db',
                color: '#fff',
                fontWeight: 800,
                fontSize: '13px',
                cursor: cart.length ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px'
              }}
            >
              <Printer size={16} /> {submitting ? 'Saving...' : 'Print KOT + Bill'}
            </button>
          </div>
        </div>
      </div>

      {/* Held Orders Drawer Modal */}
      {showHeldDrawer && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 900
          }}
        >
          <div
            style={{
              width: '440px',
              maxWidth: '92vw',
              maxHeight: '80vh',
              background: '#fff',
              borderRadius: '14px',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}>Held Orders ({heldOrders.length})</h3>
              <button
                onClick={() => setShowHeldDrawer(false)}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {heldOrders.length === 0 ? (
                <div style={{ color: '#6b7280', fontSize: '13px', padding: '20px', textAlign: 'center' }}>
                  No held orders.
                </div>
              ) : (
                heldOrders.map((h) => (
                  <div
                    key={h.id}
                    style={{
                      border: '1px solid #e5e7eb',
                      borderRadius: '10px',
                      padding: '10px 12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '13px' }}>
                        {h.orderType} {h.tableNo ? `• Table ${h.tableNo}` : ''} {h.customerName ? `• ${h.customerName}` : ''}
                      </div>
                      <div style={{ fontSize: '12px', color: '#6b7280' }}>
                        {h.items?.length || 0} items • {new Date(h.createdAt).toLocaleTimeString()}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button
                        onClick={() => handleRecall(h)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: 'none',
                          background: '#b91c1c',
                          color: '#fff',
                          fontWeight: 700,
                          fontSize: '12px',
                          cursor: 'pointer'
                        }}
                      >
                        Recall
                      </button>
                      <button
                        onClick={() => onDeleteHeldOrder(h.id)}
                        style={{
                          padding: '6px 8px',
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
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

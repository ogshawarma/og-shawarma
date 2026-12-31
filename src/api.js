import { DEFAULT_POS_DATA } from './defaultData';
import { getBusinessDate } from './utils/businessDay';

const API_BASE = '/api';
const STORAGE_KEY = 'og_shawarma_pos_data_v1';

let useLocalMode = false;

function syncLocalToken(data) {
  const todayBiz = getBusinessDate();
  if (data.settings.tokenStartNumber == null) data.settings.tokenStartNumber = 160;
  if (data.settings.nextTokenNumber == null) data.settings.nextTokenNumber = data.settings.tokenStartNumber;
  if (data.settings.lastTokenBusinessDate !== todayBiz) {
    data.settings.nextTokenNumber = Number(data.settings.tokenStartNumber || 160);
    data.settings.lastTokenBusinessDate = todayBiz;
  }
  return todayBiz;
}

function readLocal() {
  const raw = localStorage.getItem(STORAGE_KEY);
  const data = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(DEFAULT_POS_DATA));
  syncLocalToken(data);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  return data;
}

function writeLocal(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

async function request(path, options = {}) {
  if (useLocalMode) {
    throw new Error('LOCAL_MODE');
  }
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options
  });
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok || !contentType.includes('application/json')) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  getState: async () => {
    try {
      return await request('/state');
    } catch {
      useLocalMode = true;
      return readLocal();
    }
  },
  createOrder: async (payload) => {
    if (!useLocalMode) {
      try {
        return await request('/orders', { method: 'POST', body: JSON.stringify(payload) });
      } catch {
        useLocalMode = true;
      }
    }
    const data = readLocal();
    const todayBiz = syncLocalToken(data);
    const billNo = `${data.settings.billPrefix || 'OG-'}${data.settings.nextBillNumber}`;
    const kotNo = `KOT-${data.settings.nextKotNumber}`;
    const tokenNo = Number(data.settings.nextTokenNumber || data.settings.tokenStartNumber || 160);
    const order = {
      id: `ord-${Date.now()}`,
      billNo,
      kotNo,
      tokenNo,
      businessDate: todayBiz,
      createdAt: new Date().toISOString(),
      status: 'PAID',
      orderType: payload.orderType || 'DINE-IN',
      tableNo: payload.tableNo || '',
      customerName: payload.customerName || '',
      customerPhone: payload.customerPhone || '',
      items: payload.items || [],
      subtotal: Number(payload.subtotal || 0),
      discountType: payload.discountType || 'FLAT',
      discountValue: Number(payload.discountValue || 0),
      discountAmount: Number(payload.discountAmount || 0),
      taxRate: Number(payload.taxRate || 0),
      taxAmount: Number(payload.taxAmount || 0),
      total: Number(payload.total || 0),
      paymentMethod: payload.paymentMethod || 'CASH',
      cashTendered: Number(payload.cashTendered || 0),
      changeDue: Number(payload.changeDue || 0),
      notes: payload.notes || ''
    };
    data.orders.unshift(order);
    data.settings.nextBillNumber += 1;
    data.settings.nextKotNumber += 1;
    data.settings.nextTokenNumber = tokenNo + 1;
    data.settings.lastTokenBusinessDate = todayBiz;
    writeLocal(data);
    return { order, settings: data.settings };
  },
  voidOrder: async (id) => {
    if (!useLocalMode) {
      try {
        return await request(`/orders/${id}/void`, { method: 'PATCH' });
      } catch {
        useLocalMode = true;
      }
    }
    const data = readLocal();
    const order = data.orders.find((o) => o.id === id);
    if (order) {
      order.status = 'VOID';
      order.voidedAt = new Date().toISOString();
      writeLocal(data);
    }
    return { order };
  },
  holdOrder: async (payload) => {
    if (!useLocalMode) {
      try {
        return await request('/held-orders', { method: 'POST', body: JSON.stringify(payload) });
      } catch {
        useLocalMode = true;
      }
    }
    const data = readLocal();
    data.heldOrders.unshift({ id: `hold-${Date.now()}`, createdAt: new Date().toISOString(), ...payload });
    writeLocal(data);
    return { heldOrders: data.heldOrders };
  },
  deleteHeldOrder: async (id) => {
    if (!useLocalMode) {
      try {
        return await request(`/held-orders/${id}`, { method: 'DELETE' });
      } catch {
        useLocalMode = true;
      }
    }
    const data = readLocal();
    data.heldOrders = data.heldOrders.filter((h) => h.id !== id);
    writeLocal(data);
    return { heldOrders: data.heldOrders };
  },
  addMenuItem: async (payload) => {
    if (!useLocalMode) {
      try {
        return await request('/menu', { method: 'POST', body: JSON.stringify(payload) });
      } catch {
        useLocalMode = true;
      }
    }
    const data = readLocal();
    const used = new Set(data.menu.map((m) => m.shortcutKey).filter(Boolean));
    const nextKey = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').find((ch) => !used.has(ch)) || '';
    const item = { id: `item-${Date.now()}`, shortcutKey: nextKey, available: true, isVeg: false, ...payload };
    data.menu.push(item);
    writeLocal(data);
    return { menu: data.menu, item };
  },
  updateMenuItem: async (id, payload) => {
    if (!useLocalMode) {
      try {
        return await request(`/menu/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
      } catch {
        useLocalMode = true;
      }
    }
    const data = readLocal();
    const idx = data.menu.findIndex((m) => m.id === id);
    if (idx !== -1) {
      data.menu[idx] = { ...data.menu[idx], ...payload };
      writeLocal(data);
    }
    return { menu: data.menu, item: data.menu[idx] };
  },
  deleteMenuItem: async (id) => {
    if (!useLocalMode) {
      try {
        return await request(`/menu/${id}`, { method: 'DELETE' });
      } catch {
        useLocalMode = true;
      }
    }
    const data = readLocal();
    data.menu = data.menu.filter((m) => m.id !== id);
    writeLocal(data);
    return { menu: data.menu };
  },
  addCategory: async (payload) => {
    if (!useLocalMode) {
      try {
        return await request('/categories', { method: 'POST', body: JSON.stringify(payload) });
      } catch {
        useLocalMode = true;
      }
    }
    const data = readLocal();
    const cat = {
      id: payload.id || `cat-${Date.now()}`,
      code: payload.code || String(data.categories.length + 1).padStart(2, '0'),
      name: String(payload.name || 'NEW CATEGORY').toUpperCase()
    };
    data.categories.push(cat);
    writeLocal(data);
    return { categories: data.categories };
  },
  updateSettings: async (payload) => {
    if (!useLocalMode) {
      try {
        return await request('/settings', { method: 'PUT', body: JSON.stringify(payload) });
      } catch {
        useLocalMode = true;
      }
    }
    const data = readLocal();
    data.settings = { ...data.settings, ...payload };
    writeLocal(data);
    return { settings: data.settings };
  }
};

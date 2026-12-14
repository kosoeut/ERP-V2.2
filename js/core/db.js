import { USE_FIREBASE, firestore } from '../config/firebase-config.js';
import { collection, getDocs, doc, setDoc, deleteDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Essential baseline setup only (no fake demo products/sales/customers auto-respawning)
const BASE_DEFAULTS = {
  settings: [{
    id: 'main',
    companyName: 'SmartBiz ERP',
    phone: '',
    email: '',
    address: '',
    taxId: '',
    bankInfo: '',
    logoUrl: '',
    baseCurrency: 'MMK',
    currencies: [
      { code: 'MMK', symbol: 'Ks', rate: 1 },
      { code: 'USD', symbol: '$', rate: 4500 },
      { code: 'THB', symbol: '฿', rate: 130 }
    ],
    loyaltyConfig: {
      enabled: true,
      earnPerAmount: 1000,
      earnPoints: 1,
      pointValue: 10,
      minRedeemPoints: 10,
      maxRedeemPct: 50,
      tiers: [
        { id: 'mt_bronze', name: 'Bronze', minPoints: 0, multiplier: 1, color: '#b45309' },
        { id: 'mt_silver', name: 'Silver', minPoints: 500, multiplier: 1.25, color: '#475569' },
        { id: 'mt_gold', name: 'Gold', minPoints: 2000, multiplier: 1.5, color: '#ca8a04' },
        { id: 'mt_platinum', name: 'Platinum', minPoints: 5000, multiplier: 2, color: '#4f46e5' }
      ]
    },
    printConfig: {
      layout: 'a4_modern',
      accentColor: '#1e40af',
      fontSize: 12,
      logoHeight: 54,
      logoAlign: 'left',
      showLogo: true,
      showTaxId: true,
      showBankInfo: true,
      showSignatures: true,
      headerNote: 'Thank you for your business!',
      footerNote: 'Goods sold are subject to company return policy.',
      termsText: '1. Please verify items upon delivery.\n2. Payment is due as per agreed payment terms.'
    }
  }],
  warehouses: [
    { id: 'wh_main', code: 'MWH', name: 'Main Warehouse', location: '', phone: '' }
  ],
  paymentMethods: [
    { id: 'pm_cash', name: 'Cash', type: 'Cash', accountNo: '-', active: true },
    { id: 'pm_kpay', name: 'KBZPay', type: 'Mobile Wallet', accountNo: '', active: true },
    { id: 'pm_bank', name: 'Bank Transfer', type: 'Bank', accountNo: '', active: true },
    { id: 'pm_cred', name: 'Credit Account', type: 'Credit', accountNo: 'A/R-A/P', active: true }
  ],
  taxTiers: [
    { id: 'tx_0', name: 'Tax Exempt (0%)', rate: 0, inclusive: false, active: true },
    { id: 'tx_5', name: 'Commercial Tax (5%)', rate: 5, inclusive: false, active: true }
  ],
  paymentTerms: [
    { id: 'pt_cod', name: 'Due on Receipt / COD', days: 0, note: '' },
    { id: 'pt_n15', name: 'Net 15 Days', days: 15, note: '' },
    { id: 'pt_n30', name: 'Net 30 Days', days: 30, note: '' }
  ],
  customerTiers: [
    { id: 'ct_reg', name: 'Regular', discountPct: 0, minSpend: 0 },
    { id: 'ct_vip', name: 'VIP Wholesale', discountPct: 10, minSpend: 0 }
  ]
};

const _cache = new Map();
let _readsCount = 0;

function updateReadsBadge() {
  const el = document.getElementById('sync-reads-count');
  if (el) el.textContent = String(_readsCount);
}

export const DB = {
  get readsCount() { return _readsCount; },

  updateSyncBadge() {
    updateReadsBadge();
  },

  clearCache(colName = null) {
    if (colName) _cache.delete(colName);
    else _cache.clear();
  },

  async forceSyncAll() {
    _cache.clear();
    await Promise.all(['settings', 'warehouses', 'products', 'customers'].map(c => this.getAll(c, true).catch(() => [])));
    updateReadsBadge();
  },

  async getAll(colName, forceRefresh = false) {
    if (!forceRefresh && _cache.has(colName)) {
      return JSON.parse(JSON.stringify(_cache.get(colName)));
    }

    if (USE_FIREBASE) {
      const snap = await getDocs(collection(firestore, colName));
      _readsCount += Math.max(1, snap.size);
      updateReadsBadge();
      let docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      if (docs.length === 0 && BASE_DEFAULTS[colName]?.length) {
        docs = JSON.parse(JSON.stringify(BASE_DEFAULTS[colName]));
      }
      _cache.set(colName, docs);
      return JSON.parse(JSON.stringify(docs));
    }

    const key = `erp_v2_${colName}`;
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify(BASE_DEFAULTS[colName] || []));
    }
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    _cache.set(colName, list);
    return JSON.parse(JSON.stringify(list));
  },

  async save(colName, item) {
    const clean = { ...item };
    if (!clean.id) clean.id = `${colName.slice(0, 3)}_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

    if (USE_FIREBASE) {
      await setDoc(doc(firestore, colName, clean.id), clean, { merge: true });
    } else {
      const list = await this.getAll(colName);
      const idx = list.findIndex(x => x.id === clean.id);
      if (idx >= 0) list[idx] = clean; else list.push(clean);
      localStorage.setItem(`erp_v2_${colName}`, JSON.stringify(list));
    }

    if (_cache.has(colName)) {
      const cached = _cache.get(colName);
      const idx = cached.findIndex(x => x.id === clean.id);
      if (idx >= 0) cached[idx] = clean; else cached.push(clean);
    }
    return clean;
  },

  async remove(colName, id) {
    if (USE_FIREBASE) {
      await deleteDoc(doc(firestore, colName, id));
    } else {
      const list = (await this.getAll(colName)).filter(x => x.id !== id);
      localStorage.setItem(`erp_v2_${colName}`, JSON.stringify(list));
    }

    if (_cache.has(colName)) {
      _cache.set(colName, _cache.get(colName).filter(x => x.id !== id));
    }
  }
};
// === END OF db.js ===
const BRAND_CACHE_KEY = 'smartbiz_brand_cache';
const MODAL_SIZES = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl'
};

export const Utils = {
  currencies: [
    { code: 'MMK', symbol: 'Ks', rate: 1 },
    { code: 'USD', symbol: '$', rate: 4500 },
    { code: 'THB', symbol: '฿', rate: 130 }
  ],
  activeCurrency: { code: 'MMK', symbol: 'Ks', rate: 1 },

  setCurrencies(list = [], baseCode = 'MMK') {
    if (Array.isArray(list) && list.length) {
      this.currencies = list.map(c => ({
        code: String(c.code || 'MMK').toUpperCase(),
        symbol: c.symbol || (c.code === 'MMK' ? 'Ks' : c.code),
        rate: Number(c.rate) || 1
      }));
    }
    const keep = this.currencies.find(c => c.code === this.activeCurrency?.code)
      || this.currencies.find(c => c.code === String(baseCode || '').toUpperCase())
      || this.currencies[0];
    if (keep) this.activeCurrency = keep;
  },

  setActiveCurrency(code) {
    const hit = this.currencies.find(c => c.code === String(code || '').toUpperCase());
    if (hit) this.activeCurrency = hit;
  },

  formatMoney(amountInBase) {
    const cur = this.activeCurrency || { code: 'MMK', symbol: 'Ks', rate: 1 };
    const val = (Number(amountInBase) || 0) / (Number(cur.rate) || 1);
    const formatted = val.toLocaleString('en-US', {
      minimumFractionDigits: cur.code === 'MMK' ? 0 : 2,
      maximumFractionDigits: cur.code === 'MMK' ? 0 : 2
    });
    return cur.code === 'MMK'
      ? `${formatted} ${cur.symbol || 'Ks'}`
      : `${cur.symbol || cur.code}${formatted}`;
  },

  today() { return new Date().toISOString().split('T')[0]; },

  addDays(dateStr, days) {
    const d = new Date(dateStr || this.today());
    d.setDate(d.getDate() + (Number(days) || 0));
    return d.toISOString().split('T')[0];
  },

  genDocNo(prefix) {
    const d = new Date();
    const stamp = `${d.getFullYear().toString().slice(-2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    return `${prefix}-${stamp}-${Math.floor(1000 + Math.random() * 9000)}`;
  },

  nl2br(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br/>');
  },

  calcDiscount(gross, val, type = 'amt') {
    const g = Math.max(0, Number(gross) || 0);
    const v = Math.max(0, Number(val) || 0);
    if (!g || !v) return 0;
    const disc = type === 'pct' ? g * (Math.min(100, v) / 100) : v;
    return Math.min(g, Math.round(disc));
  },

  enableTableSort(root = document) {
    if (!root) return;
    root.querySelectorAll('table').forEach(table => {
      const thead = table.querySelector('thead');
      const tbody = table.querySelector('tbody');
      if (!thead || !tbody) return;

      thead.querySelectorAll('th').forEach((th, colIdx) => {
        if (th.dataset.sortable === '1' || /action/i.test(th.textContent || '')) return;
        th.dataset.sortable = '1';
        th.onclick = () => {
          const rows = [...tbody.querySelectorAll('tr')];
          if (rows.length <= 1) return;
          const asc = th.dataset.sortDir !== 'asc';
          th.dataset.sortDir = asc ? 'asc' : 'desc';

          rows.sort((a, b) => {
            const cA = a.children[colIdx];
            const cB = b.children[colIdx];
            const vA = cA?.dataset.sort ?? (cA?.textContent || '').trim();
            const vB = cB?.dataset.sort ?? (cB?.textContent || '').trim();
            const nA = Number(String(vA).replace(/[^0-9.-]/g, ''));
            const nB = Number(String(vB).replace(/[^0-9.-]/g, ''));
            if (!Number.isNaN(nA) && !Number.isNaN(nB) && String(vA) !== '' && String(vB) !== '') {
              return asc ? nA - nB : nB - nA;
            }
            return asc ? String(vA).localeCompare(String(vB)) : String(vB).localeCompare(String(vA));
          });
          rows.forEach(r => tbody.appendChild(r));
        };
      });
    });
  },

  compressImage(file, maxWidth = 420, quality = 0.78) {
    return new Promise((resolve, reject) => {
      if (!file) return resolve('');
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const scale = Math.min(1, maxWidth / img.width);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          resolve(canvas.toDataURL(mime, quality));
        };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  applyBrandIdentity(settings) {
    if (!settings) return;
    const brand = { companyName: settings.companyName || 'SmartBiz ERP', logoUrl: settings.logoUrl || '' };
    try {
      localStorage.setItem(BRAND_CACHE_KEY, JSON.stringify(brand));
      localStorage.setItem('erp_brand_cache', JSON.stringify(brand));
    } catch (_) {}

    const authName = document.getElementById('auth-company-name');
    const sideName = document.getElementById('sidebar-company-name');
    const mobTitle = document.getElementById('mobile-drawer-title');
    if (authName) authName.textContent = brand.companyName;
    if (sideName) sideName.textContent = brand.companyName;
    if (mobTitle) mobTitle.textContent = brand.companyName;

    const authLogo = document.getElementById('auth-logo-wrap');
    const sideLogo = document.getElementById('sidebar-logo-wrap');
    const mobLogo = document.getElementById('mobile-header-logo');

    if (brand.logoUrl) {
      if (authLogo) authLogo.innerHTML = `<img src="${brand.logoUrl}" alt="Logo" class="w-full h-full object-contain" />`;
      if (sideLogo) sideLogo.innerHTML = `<img src="${brand.logoUrl}" alt="Logo" class="w-full h-full object-contain" />`;
      if (mobLogo) {
        mobLogo.classList.remove('hidden');
        mobLogo.classList.add('flex');
        mobLogo.innerHTML = `<img src="${brand.logoUrl}" alt="Logo" class="w-full h-full object-contain" />`;
      }
    }
  },

  loadCachedBrand() {
    try {
      const cached = JSON.parse(localStorage.getItem(BRAND_CACHE_KEY) || localStorage.getItem('erp_brand_cache') || 'null');
      if (cached) this.applyBrandIdentity(cached);
    } catch (_) {}
  },

  printDocument({ title, docNo, date, dueDate, statusBadge = '', partyTitle, partyName, partyMeta = '', bodyHTML, totalsHTML = '', settings = {}, forceA4 = false }) {
    const pc = settings.printConfig || {};
    const layout = forceA4 ? 'a4_modern' : (pc.layout || 'a4_modern');
    const accent = pc.accentColor || '#1e40af';
    const fontSize = pc.fontSize || 12;
    const logoH = pc.logoHeight || 52;
    const isThermal = layout === 'thermal';
    const area = document.getElementById('print-area');
    if (!area) return;

    if (isThermal) {
      area.innerHTML = `
        <div class="print-thermal">
          <div style="text-align:center; margin-bottom:8px;">
            ${pc.showLogo !== false && settings.logoUrl ? `<img src="${settings.logoUrl}" style="max-height:42px; max-width:140px; margin:0 auto 4px; object-fit:contain;">` : ''}
            <div style="font-weight:700; font-size:14px;">${settings.companyName || 'SmartBiz ERP'}</div>
            <div>${settings.address || ''}</div>
            <div>Tel: ${settings.phone || ''}</div>
            ${pc.showTaxId && settings.taxId ? `<div>Tax ID: ${settings.taxId}</div>` : ''}
          </div>
          <div style="border-top:1px dashed #000; border-bottom:1px dashed #000; padding:4px 0; margin-bottom:6px;">
            <div><strong>${title}:</strong> ${docNo}</div>
            <div><strong>Date:</strong> ${date}</div>
            <div><strong>${partyTitle}:</strong> ${partyName}</div>
          </div>
          ${bodyHTML}
          <div style="margin-top:8px; text-align:right;">${totalsHTML}</div>
          <p style="text-align:center; margin-top:10px; font-size:10px;">${pc.footerNote || ''}</p>
        </div>`;
    } else {
      const logoImg = pc.showLogo !== false && settings.logoUrl
        ? `<img src="${settings.logoUrl}" class="print-logo" style="max-height:${logoH}px; ${pc.logoAlign === 'center' ? 'margin:0 auto 6px;' : ''}">` : '';

      area.innerHTML = `
        <div class="print-a4" style="font-size:${fontSize}px;">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:3px solid ${accent}; padding-bottom:12px; margin-bottom:14px;">
            <div style="${pc.logoAlign === 'center' ? 'text-align:center;' : 'display:flex; gap:12px; align-items:center;'}">
              ${logoImg}
              <div>
                <h1 style="font-size:20px; font-weight:800; color:${accent}; margin:0;">${settings.companyName || 'SmartBiz ERP'}</h1>
                <p style="font-size:11px; color:#475569; margin:2px 0;">${this.nl2br(settings.address || '')}</p>
                <p style="font-size:11px; color:#475569; margin:0;">Tel: ${settings.phone || ''} ${settings.email ? '| ' + settings.email : ''}</p>
                ${pc.showTaxId && settings.taxId ? `<p style="font-size:11px; color:#334155; margin:2px 0;"><strong>Tax ID:</strong> ${settings.taxId}</p>` : ''}
              </div>
            </div>
            <div style="text-align:right;">
              <h2 style="font-size:18px; font-weight:800; color:#0f172a; margin:0; text-transform:uppercase;">${title}</h2>
              <p style="font-size:12px; font-weight:700; color:${accent}; margin:3px 0;">${docNo}</p>
              ${statusBadge ? `<div style="display:inline-block; font-size:10px; font-weight:700; padding:2px 8px; border:1px solid ${accent}; color:${accent}; border-radius:4px; margin-bottom:3px;">${statusBadge}</div>` : ''}
              <p style="font-size:11px; margin:2px 0;"><strong>Date:</strong> ${date}</p>
              ${dueDate ? `<p style="font-size:11px; margin:2px 0;"><strong>Due Date:</strong> ${dueDate}</p>` : ''}
            </div>
          </div>

          <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:6px; padding:10px 12px; margin-bottom:12px; font-size:11.5px;">
            <div><strong>${partyTitle}:</strong> <span style="font-size:13px; font-weight:700;">${partyName}</span></div>
            ${partyMeta ? `<div style="color:#475569; margin-top:2px;">${partyMeta}</div>` : ''}
          </div>

          ${bodyHTML}

          <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-top:14px; gap:16px; page-break-inside:avoid;">
            <div style="flex:1; font-size:10.5px; color:#475569;">
              ${pc.showBankInfo && settings.bankInfo ? `<div style="margin-bottom:6px;"><strong>Payment Details:</strong><br/>${this.nl2br(settings.bankInfo)}</div>` : ''}
              ${pc.termsText ? `<div><strong>Terms &amp; Conditions:</strong><br/>${this.nl2br(pc.termsText)}</div>` : ''}
            </div>
            <div style="min-width:230px; text-align:right; font-size:12px;">${totalsHTML}</div>
          </div>

          ${pc.showSignatures !== false ? `
            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:24px; margin-top:34px; text-align:center; font-size:11px; page-break-inside:avoid;">
              <div style="border-top:1px solid #475569; padding-top:5px;">Prepared By</div>
              <div style="border-top:1px solid #475569; padding-top:5px;">Approved By</div>
              <div style="border-top:1px solid #475569; padding-top:5px;">Received / Customer Sign</div>
            </div>` : ''}

          <p style="text-align:center; margin-top:16px; font-size:10.5px; color:#64748b;">${pc.footerNote || ''}</p>
        </div>`;
    }
    setTimeout(() => window.print(), 150);
  },

  printDHLWaybill(delivery, settings = {}) {
    if (!delivery) return;
    const awb = delivery.trackingNo || delivery.deliveryNo || 'AWB-0000';
    const area = document.getElementById('print-area');
    if (!area) return;

    area.innerHTML = `
      <div class="print-a4" style="border:2px solid #0f172a; padding:16px; font-size:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:3px solid #f59e0b; padding-bottom:10px; margin-bottom:12px;">
          <div>
            <div style="font-size:20px; font-weight:800; color:#0f172a;">DELIVERY WAYBILL</div>
            <div style="font-size:12px; color:#475569;">${settings.companyName || 'SmartBiz ERP'} • ${settings.phone || ''}</div>
          </div>
          <div style="text-align:right;">
            <svg id="wb-print-bc"></svg>
            <div style="font-family:monospace; font-weight:700; font-size:12px;">${awb}</div>
          </div>
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-bottom:12px;">
          <div style="border:1px solid #cbd5e1; padding:10px; border-radius:6px;">
            <div style="font-size:10px; font-weight:700; color:#64748b; text-transform:uppercase;">Consignee / Ship To</div>
            <div style="font-size:14px; font-weight:800; margin-top:2px;">${delivery.customerName || '-'}</div>
            <div>${delivery.customerPhone || ''}</div>
            <div style="margin-top:4px;">${this.nl2br(delivery.address || 'Showroom Pickup')}</div>
          </div>
          <div style="border:1px solid #cbd5e1; padding:10px; border-radius:6px;">
            <div><strong>DO No:</strong> ${delivery.deliveryNo || '-'}</div>
            <div><strong>Ref Invoice:</strong> ${delivery.refDocNo || 'Standalone'}</div>
            <div><strong>Date:</strong> ${delivery.date || this.today()}</div>
            <div><strong>Method:</strong> ${delivery.method || '-'} | <strong>Driver:</strong> ${delivery.driverName || '-'}</div>
            <div><strong>Pieces:</strong> ${delivery.pieces || 1} | <strong>COD:</strong> ${this.formatMoney(delivery.codAmount || 0)}</div>
          </div>
        </div>
        <table>
          <thead><tr><th>#</th><th>Item Description</th><th>Pickup Location</th><th style="text-align:right;">Qty</th></tr></thead>
          <tbody>
            ${(delivery.items || []).map((i, idx) => `<tr><td>${idx + 1}</td><td><strong>${i.name || ''}</strong></td><td>${i.warehouseName || '-'}</td><td style="text-align:right; font-weight:700;">${i.qty || 0}</td></tr>`).join('') || '<tr><td colspan="4" style="text-align:center;">Package / Parcel</td></tr>'}
          </tbody>
        </table>
        ${delivery.signatureData ? `<div style="margin-top:16px; text-align:right;"><img src="${delivery.signatureData}" style="max-height:60px; display:inline-block;" /><div style="font-size:11px;">Signed by: ${delivery.receiverName || '-'} (${delivery.deliveredAt || ''})</div></div>` : ''}
      </div>`;

    if (window.JsBarcode) {
      try { JsBarcode('#wb-print-bc', awb, { format: 'CODE128', width: 1.5, height: 38, displayValue: false }); } catch (_) {}
    }
    setTimeout(() => window.print(), 180);
  },

  toast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const colors = { success: 'bg-emerald-600 text-white', error: 'bg-rose-600 text-white', info: 'bg-blue-600 text-white', warning: 'bg-amber-500 text-white' };
    const el = document.createElement('div');
    el.className = `${colors[type] || colors.info} px-4 py-2.5 rounded-xl shadow-lg text-xs md:text-sm font-semibold transition-opacity`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 3000);
  },

  openModal(title, htmlContent, size = 'lg') {
    const titleEl = document.getElementById('modal-title');
    const bodyEl = document.getElementById('modal-body');
    const modal = document.getElementById('app-modal');
    const box = document.getElementById('modal-box');
    if (!modal || !bodyEl) return;

    if (box) {
      box.classList.remove('max-w-md', 'max-w-xl', 'max-w-3xl', 'max-w-5xl');
      box.classList.add(MODAL_SIZES[size] || 'max-w-3xl');
    }
    if (titleEl) titleEl.textContent = title;
    bodyEl.classList.remove('hidden');
    bodyEl.innerHTML = htmlContent;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  },

  closeModal() {
    const modal = document.getElementById('app-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  }
};
// === END OF utils.js ===
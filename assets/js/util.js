/* ============================================================
   青途 · utilities
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util = {};

  U.uid = function (prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  };
  U.esc = function (v) {
    if (v === null || v === undefined) return '';
    return String(v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  U.attr = U.esc;
  U.$ = function (sel, root) { return (root || document).querySelector(sel); };
  U.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  U.icon = function (name, cls) { return '<svg class="ic ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; };
  U.iconHTML = U.icon;

  U.clamp = function (n, min, max) { return Math.max(min, Math.min(max, n)); };
  U.pct = function (n, d) { return d ? Math.round((n / d) * 100) : 0; };
  U.sum = function (arr, fn) { return arr.reduce(function (a, b) { return a + (fn ? fn(b) : b); }, 0); };
  U.uniq = function (arr) { return Array.from(new Set(arr)); };
  U.groupBy = function (arr, fn) {
    return arr.reduce(function (acc, item) {
      const k = fn(item);
      (acc[k] = acc[k] || []).push(item);
      return acc;
    }, {});
  };
  U.sortBy = function (arr, fn, dir) {
    return arr.slice().sort(function (a, b) {
      const va = fn(a), vb = fn(b);
      if (va === vb) return 0;
      return (va > vb ? 1 : -1) * (dir === 'desc' ? -1 : 1);
    });
  };
  U.chunk = function (arr, n) {
    const out = [];
    for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
    return out;
  };
  U.debounce = function (fn, wait) {
    let t;
    return function () {
      const args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(ctx, args); }, wait || 280);
    };
  };
  U.throttle = function (fn, wait) {
    let last = 0, timer;
    return function () {
      const args = arguments, ctx = this, now = Date.now();
      if (now - last >= wait) { last = now; fn.apply(ctx, args); }
      else { clearTimeout(timer); timer = setTimeout(function () { last = Date.now(); fn.apply(ctx, args); }, wait - (now - last)); }
    };
  };
  U.escapeReg = function (s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  U.highlight = function (text, q) {
    const src = U.esc(text);
    if (!q) return src;
    try {
      return src.replace(new RegExp('(' + U.escapeReg(U.esc(q)) + ')', 'gi'), '<mark class="hl">$1</mark>');
    } catch (e) { return src; }
  };

  /* ---------------- date / term ---------------- */
  U.pad = function (n) { return (n < 10 ? '0' : '') + n; };
  U.todayISO = function () {
    const d = new Date();
    return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate());
  };
  U.nowISO = function () { return new Date().toISOString(); };
  U.parseDate = function (iso) {
    if (!iso) return null;
    const m = String(iso).match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3] || 1));
  };
  U.fmtDate = function (iso, style) {
    const d = U.parseDate(iso);
    if (!d) return iso || '';
    const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
    if (style === 'dot') return y + '.' + U.pad(m) + '.' + U.pad(day);
    if (style === 'short') return m + '月' + day + '日';
    if (style === 'month') return y + '年' + m + '月';
    if (style === 'ym') return y + '.' + U.pad(m);
    if (style === 'md') return U.pad(m) + '.' + U.pad(day);
    if (style === 'long') return y + '年' + m + '月' + day + '日';
    return iso;
  };
  U.parseDateParts = function (iso) {
    const d = U.parseDate(iso);
    return d ? { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() } : null;
  };
  U.MONTHS = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
  U.TERM_SHORT = ['大一上', '大一下', '大二上', '大二下', '大三上', '大三下', '大四上', '大四下', '大五上', '大五下'];
  U.TERM_LONG = ['大一 · 上学期', '大一 · 下学期', '大二 · 上学期', '大二 · 下学期', '大三 · 上学期', '大三 · 下学期', '大四 · 上学期', '大四 · 下学期', '大五 · 上学期', '大五 · 下学期'];

  U.semesterOf = function (dateStr, enrollYear) {
    const d = U.parseDate(dateStr);
    if (!d || !enrollYear) return null;
    const y = d.getFullYear(), m = d.getMonth() + 1;
    const ay = m >= 9 ? y : y - 1;
    const half = (m >= 9 || m === 1) ? 1 : 2;
    const idx = (ay - enrollYear) * 2 + half;
    return U.clamp(idx, 1, 8);
  };
  U.semesterInfo = function (idx, enrollYear) {
    const i = U.clamp(Number(idx) || 1, 1, 8);
    const ay = enrollYear + Math.floor((i - 1) / 2);
    return {
      index: i,
      short: U.TERM_SHORT[i - 1],
      long: U.TERM_LONG[i - 1],
      year: Math.ceil(i / 2),
      half: i % 2 === 1 ? 1 : 2,
      academicYear: ay + '-' + (ay + 1),
      termName: (i % 2 === 1 ? '第一学期' : '第二学期'),
      label: U.TERM_SHORT[i - 1] + ' · ' + ay + '-' + (ay + 1) + ' ' + (i % 2 === 1 ? '秋' : '春')
    };
  };
  U.currentSemester = function (enrollYear) {
    const idx = U.semesterOf(U.todayISO(), enrollYear);
    return idx || 1;
  };
  U.termRange = function (idx, enrollYear) {
    const i = U.clamp(Number(idx) || 1, 1, 8);
    const ay = enrollYear + Math.floor((i - 1) / 2);
    const startYear = i % 2 === 1 ? ay : ay + 1;
    return i % 2 === 1
      ? { start: startYear + '-09-01', end: (startYear + 1) + '-01-31' }
      : { start: startYear + '-02-01', end: startYear + '-08-31' };
  };
  U.termLabel = function (idx) {
    const i = Number(idx);
    return i ? (U.TERM_SHORT[i - 1] || ('第' + i + '学期')) : '全部学期';
  };
  U.dateToTerm = function (iso, enrollYear) { return U.semesterOf(iso, enrollYear); };
  U.monthsBetween = function (a, b) {
    const da = U.parseDate(a), db = U.parseDate(b);
    if (!da || !db) return 0;
    return (db.getFullYear() - da.getFullYear()) * 12 + (db.getMonth() - da.getMonth());
  };
  U.relative = function (iso) {
    const d = U.parseDate(iso);
    if (!d) return '';
    const days = Math.floor((Date.now() - d.getTime()) / 86400000);
    if (days <= 0) return '今天';
    if (days === 1) return '昨天';
    if (days < 7) return days + ' 天前';
    if (days < 30) return Math.floor(days / 7) + ' 周前';
    if (days < 365) return Math.floor(days / 30) + ' 个月前';
    return Math.floor(days / 365) + ' 年前';
  };

  /* ---------------- levels ---------------- */
  U.LEVELS = ['国家级特等奖', '国家级一等奖', '国家级二等奖', '国家级三等奖', '国家级优秀奖', '省级特等奖', '省级一等奖', '省级二等奖', '省级三等奖', '市级一等奖', '市级二等奖', '校级特等奖', '校级一等奖', '校级二等奖', '校级三等奖', '院级一等奖', '院级二等奖', '院级三等奖', '优秀奖', '入围奖'];
  U.levelRank = function (level) {
    if (!level) return 0;
    let base = 1;
    if (/国家|全国/.test(level)) base = 5;
    else if (/省|赛区/.test(level)) base = 4;
    else if (/市/.test(level)) base = 3;
    else if (/校/.test(level)) base = 2;
    else if (/院/.test(level)) base = 1.4;
    let bonus = 0;
    if (/特等/.test(level)) bonus = 1.4;
    else if (/一等|金奖/.test(level)) bonus = 1.1;
    else if (/二等|银奖/.test(level)) bonus = .8;
    else if (/三等|铜奖/.test(level)) bonus = .5;
    else if (/优秀|入围|提名/.test(level)) bonus = .3;
    return base + bonus;
  };
  U.levelClass = function (level) {
    if (!level) return 'lv-college';
    if (/国家|全国/.test(level)) return 'lv-national';
    if (/省|赛区/.test(level)) return 'lv-provincial';
    if (/校/.test(level)) return 'lv-school';
    return 'lv-college';
  };
  U.levelShort = function (level) {
    if (!level) return '';
    return String(level).replace(/级/, '');
  };

  /* ---------------- text / files ---------------- */
  U.bytes = function (n) {
    if (!n && n !== 0) return '—';
    if (n < 1024) return n + ' B';
    if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
    if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
    return (n / 1073741824).toFixed(2) + ' GB';
  };
  U.truncate = function (s, n) {
    s = String(s || '');
    return s.length > n ? s.slice(0, n) + '…' : s;
  };
  U.initials = function (name) {
    name = String(name || '同学').trim();
    return name.slice(-2);
  };
  U.readFile = function (file, mode) {
    return new Promise(function (resolve, reject) {
      const r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { reject(r.error); };
      if (mode === 'buffer') r.readAsArrayBuffer(file); else r.readAsDataURL(file);
    });
  };
  U.compressImage = function (file, max, quality, mime) {
    max = max || 1600; quality = quality || .84; mime = mime || 'image/jpeg';
    return new Promise(function (resolve, reject) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        let w = img.naturalWidth, h = img.naturalHeight;
        const scale = Math.min(1, max / Math.max(w, h));
        w = Math.round(w * scale); h = Math.round(h * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        if (mime === 'image/jpeg') ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        try { resolve({ dataUrl: canvas.toDataURL(mime, quality), width: w, height: h, size: Math.round(canvas.toDataURL(mime, quality).length * 0.75) }); }
        catch (e) { reject(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('图片读取失败')); };
      img.src = url;
    });
  };
  U.download = function (blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  };
  U.downloadText = function (text, filename, mime) {
    U.download(new Blob([text], { type: (mime || 'text/plain') + ';charset=utf-8' }), filename);
  };
  U.copyText = async function (text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      ta.remove();
      return ok;
    }
  };
  U.csvCell = function (v) {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  U.filename = function (base, ext) {
    const d = new Date();
    const stamp = d.getFullYear() + U.pad(d.getMonth() + 1) + U.pad(d.getDate());
    return base + '_' + stamp + '.' + ext;
  };

  /* ---------------- overlays ---------------- */
  const overlayStack = [];
  function pushOverlay(api) {
    overlayStack.push(api);
    document.body.style.overflow = 'hidden';
  }
  U.closeTopOverlay = function () {
    const top = overlayStack[overlayStack.length - 1];
    if (top) top.close();
  };
  U.hasOverlay = function () { return overlayStack.length > 0; };
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && overlayStack.length) {
      e.stopPropagation();
      U.closeTopOverlay();
    }
  }, true);

  U.modal = function (opts) {
    opts = opts || {};
    const root = document.getElementById('overlay-root');
    const wrap = document.createElement('div');
    wrap.className = 'overlay';
    wrap.innerHTML =
      '<div class="modal ' + (opts.wide ? 'wide' : '') + '" role="dialog" aria-modal="true">' +
      '<div class="modal-head"><div><h2>' + U.esc(opts.title || '') + '</h2>' +
      (opts.subtitle ? '<p>' + U.esc(opts.subtitle) + '</p>' : '') + '</div>' +
      '<button class="icon-btn" data-x aria-label="关闭">' + U.icon('x') + '</button></div>' +
      '<div class="modal-body">' + (opts.body || '') + '</div>' +
      (opts.footer === null ? '' : '<div class="modal-foot">' + (opts.footer || '') + '</div>') +
      '</div>';
    root.appendChild(wrap);
    let closed = false;
    const api = {
      el: wrap,
      body: wrap.querySelector('.modal-body'),
      close: function () {
        if (closed) return;
        closed = true;
        wrap.remove();
        const i = overlayStack.indexOf(api); if (i >= 0) overlayStack.splice(i, 1);
        if (!overlayStack.length) document.body.style.overflow = '';
        if (opts.onClose) opts.onClose();
      }
    };
    wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) api.close(); });
    wrap.querySelector('[data-x]').addEventListener('click', api.close);
    wrap.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', api.close); });
    pushOverlay(api);
    if (opts.onMount) opts.onMount(api);
    const focusable = wrap.querySelector('input, textarea, select, button.primary');
    if (focusable) setTimeout(function () { focusable.focus(); }, 40);
    return api;
  };

  U.confirm = function (opts) {
    return new Promise(function (resolve) {
      let done = false;
      const api = U.modal({
        title: opts.title || '确认操作',
        subtitle: opts.subtitle || '',
        body: '<p class="muted" style="font-size:12.5px;line-height:1.75">' + (opts.message || '') + '</p>',
        footer: '<button class="btn" data-no>取消</button><button class="btn ' + (opts.danger === false ? 'primary' : 'danger') + '" data-yes>' + U.esc(opts.confirmText || '确认') + '</button>',
        onClose: function () { if (!done) resolve(false); }
      });
      api.el.querySelector('[data-no]').addEventListener('click', function () { done = true; resolve(false); api.close(); });
      api.el.querySelector('[data-yes]').addEventListener('click', function () { done = true; resolve(true); api.close(); });
    });
  };

  U.drawer = function (opts) {
    opts = opts || {};
    const root = document.getElementById('overlay-root');
    const scrim = document.createElement('div');
    scrim.className = 'scrim';
    const drawer = document.createElement('div');
    drawer.className = 'drawer ' + (opts.wide ? 'wide' : '');
    drawer.innerHTML =
      '<div class="drawer-head"><div style="flex:1;min-width:0"><h2>' + (opts.title || '') + '</h2>' +
      (opts.subtitle ? '<p class="muted small" style="margin-top:2px">' + opts.subtitle + '</p>' : '') + '</div>' +
      '<button class="icon-btn" data-x aria-label="关闭">' + U.icon('x') + '</button></div>' +
      '<div class="drawer-body">' + (opts.body || '') + '</div>' +
      (opts.footer ? '<div class="drawer-foot">' + opts.footer + '</div>' : '') +
      '</div>';
    root.appendChild(scrim);
    root.appendChild(drawer);
    let closed = false;
    const api = {
      el: drawer,
      body: drawer.querySelector('.drawer-body'),
      foot: drawer.querySelector('.drawer-foot'),
      close: function () {
        if (closed) return;
        closed = true;
        drawer.remove(); scrim.remove();
        const i = overlayStack.indexOf(api); if (i >= 0) overlayStack.splice(i, 1);
        if (!overlayStack.length) document.body.style.overflow = '';
        if (opts.onClose) opts.onClose();
      }
    };
    scrim.addEventListener('click', api.close);
    drawer.querySelector('[data-x]').addEventListener('click', api.close);
    pushOverlay(api);
    if (opts.onMount) opts.onMount(api);
    return api;
  };

  U.toast = function (msg, type) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast';
    const icon = type === 'error' ? 'info' : type === 'warn' ? 'info' : 'check';
    el.innerHTML = U.icon(icon) + '<span>' + U.esc(msg) + '</span>';
    root.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { el.remove(); }, 220);
    }, type === 'error' ? 3600 : 2400);
  };

  /* ---------------- tooltip ---------------- */
  let tipEl;
  U.bindTips = function () {
    tipEl = document.getElementById('tip');
    if (!tipEl || tipEl.dataset.bound) return;
    tipEl.dataset.bound = '1';
    function show(target, ev) {
      const html = target.getAttribute('data-tip');
      if (!html) return;
      tipEl.innerHTML = html;
      tipEl.classList.add('show');
      move(ev);
    }
    function move(ev) {
      if (!tipEl.classList.contains('show')) return;
      const pad = 12;
      let x = ev.clientX, y = ev.clientY;
      const w = tipEl.offsetWidth;
      x = Math.max(w / 2 + pad, Math.min(window.innerWidth - w / 2 - pad, x));
      y = Math.max(tipEl.offsetHeight + pad, y);
      tipEl.style.left = x + 'px';
      tipEl.style.top = y + 'px';
    }
    document.addEventListener('mouseover', function (e) {
      const t = e.target.closest('[data-tip]');
      if (t) show(t, e);
    });
    document.addEventListener('mousemove', function (e) {
      if (tipEl.classList.contains('show')) move(e);
    });
    document.addEventListener('mouseout', function (e) {
      const t = e.target.closest('[data-tip]');
      if (t) tipEl.classList.remove('show');
    });
    document.addEventListener('scroll', function () { tipEl.classList.remove('show'); }, true);
  };

  /* ---------------- misc ---------------- */
  U.colorFor = function (cat) { return cat && cat.color ? cat.color : 'var(--brand)'; };
  U.pad2 = U.pad;
  U.byDateDesc = function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); };
  U.uniqBy = function (arr, fn) {
    const seen = new Set(), out = [];
    arr.forEach(function (x) { const k = fn(x); if (!seen.has(k)) { seen.add(k); out.push(x); } });
    return out;
  };
  U.niceMax = function (n) {
    if (n <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(n)));
    const v = n / p;
    return (v <= 1 ? 1 : v <= 2 ? 2 : v <= 5 ? 5 : 10) * p;
  };
  U.ellipsis = function (s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n) + '…' : s; };
  U.storage = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
    remove: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
})(window.KB);

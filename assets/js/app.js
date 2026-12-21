/* ============================================================
   青途 · app shell, router, theme, command palette
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;
  const store = KB.store;

  const ROUTES = {
    dashboard: { crumb: '成长空间', title: '总览', view: 'dashboard' },
    events: { crumb: '记录', title: '事件库', view: 'events' },
    trash: { crumb: '记录', title: '回收站', view: 'trash' },
    tables: { crumb: '沉淀', title: '成长总表', view: 'tables' },
    viz: { crumb: '看见', title: '可视化', view: 'viz' },
    graph: { crumb: '关联', title: '关系网络', view: 'graph' },
    goals: { crumb: '前行', title: '目标管理', view: 'goals' },
    assistant: { crumb: '助手', title: 'AI 成长助手', view: 'assistant' },
    settings: { crumb: '系统', title: '设置', view: 'settings' }
  };

  const app = KB.app = {
    current: null,
    params: {},

    start: async function () {
      try {
        await store.init();
        if (KB.folder) {
          try { await KB.folder.init(); } catch (e) { console.warn('附件文件夹初始化失败', e); }
        }
      } catch (e) {
        console.error(e);
        document.getElementById('view').innerHTML = '<div class="empty"><h3>数据初始化失败</h3><p>' + U.esc(e.message) + '</p></div>';
        return;
      }
      this.applyTheme();
      this.bindShell();
      this.bindGlobal();
      U.bindTips();
      this.render();
      if (store.state.meta.demo && !U.storage.get('zhiji.demo.toast')) {
        U.storage.set('zhiji.demo.toast', '1');
        setTimeout(function () { U.toast('已载入示例数据 · 可在「设置」中清空并开始记录'); }, 900);
      }
      document.addEventListener('kb:save', function (e) {
        const meta = document.getElementById('foot-meta');
        if (meta) meta.textContent = e.detail.ok ? '已保存到本地 · ' + new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '保存失败';
      });
    },

    /* ---------------- theme ---------------- */
    resolvedTheme: function () {
      const pref = store.state.settings.theme || 'auto';
      if (pref === 'auto') {
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      }
      return pref;
    },
    applyTheme: function () {
      const theme = this.resolvedTheme();
      document.documentElement.setAttribute('data-theme', theme);
      U.$$('#theme-toggle use, #theme-toggle-top use').forEach(function (use) {
        use.setAttribute('href', theme === 'dark' ? '#i-sun' : '#i-moon');
      });
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', theme === 'dark' ? '#0f1512' : '#f2f0e9');
    },
    toggleTheme: function () {
      const next = this.resolvedTheme() === 'dark' ? 'light' : 'dark';
      store.state.settings.theme = next;
      store.save();
      this.applyTheme();
      this.render();
      U.toast(next === 'dark' ? '已切换到深色模式' : '已切换到浅色模式');
    },

    /* ---------------- routing ---------------- */
    parse: function () {
      const raw = location.hash.replace(/^#\/?/, '') || 'dashboard';
      const [path, qs] = raw.split('?');
      const name = (path.split('/')[0] || 'dashboard');
      const params = {};
      if (qs) new URLSearchParams(qs).forEach(function (v, k) { params[k] = v; });
      return { name: ROUTES[name] ? name : 'dashboard', params: params };
    },
    go: function (hash) {
      if (location.hash === hash) { this.render(); return; }
      location.hash = hash;
    },
    render: function () {
      const { name, params } = this.parse();
      this.current = name;
      this.params = params;
      const cfg = ROUTES[name];
      const view = KB.views[cfg.view];
      const el = document.getElementById('view');
      document.getElementById('page-title').textContent = cfg.title;
      document.getElementById('crumb').textContent = cfg.crumb;
      U.$$('.nav-item').forEach(function (a) {
        a.classList.toggle('active', a.getAttribute('data-route') === name);
      });
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebar-scrim').classList.remove('show');
      if (!view) { el.innerHTML = '<div class="empty"><h3>页面开发中</h3></div>'; return; }
      try {
        el.innerHTML = view.render(params);
        el.classList.remove('fade-in');
        void el.offsetWidth;
        el.classList.add('fade-in');
        if (view.mount) view.mount(el, params);
        this.updateShell();
        U.bindTips();
        window.scrollTo(0, 0);
      } catch (e) {
        console.error(e);
        el.innerHTML = '<div class="empty"><h3>页面渲染出错</h3><p>' + U.esc(e.message) + '</p><button class="btn" onclick="location.reload()">重新加载</button></div>';
        U.toast('页面渲染出错：' + e.message, 'error');
      }
    },
    refresh: function (keepScroll) {
      const y = window.scrollY;
      this.render();
      if (keepScroll) window.scrollTo(0, y);
    },

    updateShell: function () {
      const st = store.stats();
      const countEl = document.getElementById('nav-event-count');
      if (countEl) countEl.textContent = st.total;
      const trashEl = document.getElementById('nav-trash-count');
      if (trashEl) trashEl.textContent = st.trash || '';
      const name = store.state.profile.name || '同学';
      const avatar = document.getElementById('side-avatar');
      if (avatar) avatar.textContent = name.slice(0, 1);
      const sideName = document.getElementById('side-name');
      if (sideName) sideName.textContent = name;
      const sideSub = document.getElementById('side-sub');
      if (sideSub) sideSub.textContent = U.termLabel(store.currentTerm()) + ' · ' + st.total + ' 段经历';
      const atts = U.sum(store.state.events, function (e) { return (e.attachments || []).length; });
      const used = new Blob([JSON.stringify(store.state)]).size + U.sum(store.state.events, function (e) {
        return U.sum(e.attachments || [], function (a) { return a.size || 0; });
      });
      const cap = store.mode === 'local' ? 5 * 1024 * 1024 : 50 * 1024 * 1024;
      const pct = U.clamp(Math.round(used / cap * 100), 0, 100);
      const bar = document.getElementById('storage-bar');
      if (bar) bar.style.width = Math.max(2, pct) + '%';
      const pctEl = document.getElementById('storage-pct');
      if (pctEl) pctEl.textContent = U.bytes(used);
      const note = document.getElementById('storage-note');
      if (note) note.textContent = (store.mode === 'idb' ? 'IndexedDB' : store.mode === 'local' ? '浏览器存储' : '内存模式') + ' · ' + atts + ' 个附件';
      const meta = document.getElementById('foot-meta');
      if (meta) meta.textContent = '本地优先 · ' + st.total + ' 条记录 · v1.0.3';
    },

    /* ---------------- shell bindings ---------------- */
    bindShell: function () {
      const self = this;
      document.getElementById('theme-toggle').addEventListener('click', function () { self.toggleTheme(); });
      document.getElementById('theme-toggle-top').addEventListener('click', function () { self.toggleTheme(); });
      document.getElementById('quick-add').addEventListener('click', function () {
        if (KB.views.events) KB.views.events.openEditor({});
      });
      document.getElementById('search-trigger').addEventListener('click', function () { self.openPalette(); });
      document.getElementById('menu-btn').addEventListener('click', function () {
        document.getElementById('sidebar').classList.toggle('open');
        document.getElementById('sidebar-scrim').classList.toggle('show', document.getElementById('sidebar').classList.contains('open'));
      });
      document.getElementById('sidebar-scrim').addEventListener('click', function () {
        document.getElementById('sidebar').classList.remove('open');
        this.classList.remove('show');
      });
      window.addEventListener('hashchange', function () { self.render(); });
      if (window.matchMedia) {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        const onChange = function () {
          if ((store.state.settings.theme || 'auto') === 'auto') {
            self.applyTheme();
            self.render();
          }
        };
        if (mq.addEventListener) mq.addEventListener('change', onChange);
        else if (mq.addListener) mq.addListener(onChange);
      }
    },

    bindGlobal: function () {
      const self = this;
      document.addEventListener('click', function (e) {
        const evNode = e.target.closest('[data-event]');
        if (evNode) {
          e.preventDefault();
          self.openEvent(evNode.getAttribute('data-event'));
          return;
        }
        const goNode = e.target.closest('[data-go]');
        if (goNode) {
          e.preventDefault();
          self.go(goNode.getAttribute('data-go'));
          return;
        }
        if (!e.target.closest('.dropdown')) {
          U.$$('.menu').forEach(function (m) { m.remove(); });
        }
      });
      document.addEventListener('keydown', function (e) {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault();
          self.openPalette();
        }
      });
      window.addEventListener('error', function (e) {
        if (e.message && /Script error/.test(e.message)) return;
        console.error(e.error || e.message);
      });
    },

    /* ---------------- overlays ---------------- */
    openEvent: function (id) {
      if (KB.views.events) KB.views.events.openDetail(id);
    },
    closeOverlays: function () {
      const root = document.getElementById('overlay-root');
      root.innerHTML = '';
      document.body.style.overflow = '';
    },

    /* ---------------- command palette ---------------- */
    openPalette: function () {
      if (document.querySelector('.palette-overlay')) return;
      const self = this;
      const wrap = document.createElement('div');
      wrap.className = 'palette-overlay';
      wrap.innerHTML = '<div class="palette" role="dialog" aria-label="快速搜索">' +
        '<div class="palette-input">' + U.icon('search') +
        '<input type="text" placeholder="搜索经历、标签，或输入命令…" autocomplete="off" spellcheck="false">' +
        '<kbd>Esc</kbd></div><div class="palette-list"></div></div>';
      document.body.appendChild(wrap);
      const input = wrap.querySelector('input');
      const list = wrap.querySelector('.palette-list');
      let items = [], active = 0;
      const navItems = [
        { label: '总览', route: 'dashboard', icon: 'home' },
        { label: '事件库', route: 'events', icon: 'book' },
        { label: '回收站', route: 'trash', icon: 'trash' },
        { label: '成长总表', route: 'tables', icon: 'table' },
        { label: '可视化', route: 'viz', icon: 'chart' },
        { label: '关联网络', route: 'graph', icon: 'network' },
        { label: '目标管理', route: 'goals', icon: 'target' },
        { label: 'AI 成长助手', route: 'assistant', icon: 'spark' },
        { label: '设置', route: 'settings', icon: 'sliders' }
      ];
      function build(q) {
        const query = q.trim();
        const groups = [];
        if (!query) {
          groups.push({ label: '快速跳转', items: navItems.map(function (n) {
            return { label: n.label, icon: n.icon, meta: '页面', run: function () { self.go('#/' + n.route); } };
          }) });
          groups.push({ label: '操作', items: [
            { label: '记录一段新经历', icon: 'plus', meta: 'N', run: function () { self.closePalette(wrap); setTimeout(function () { KB.views.events.openEditor({}); }, 30); } },
            { label: '生成本学期成长总结', icon: 'spark', meta: 'AI', run: function () { self.go('#/assistant?tab=summary'); } },
            { label: '导出全部数据（JSON）', icon: 'download', meta: '备份', run: function () { self.closePalette(wrap); KB.views.settings.exportJSON(); } },
            { label: '切换深色 / 浅色', icon: 'moon', meta: '主题', run: function () { self.closePalette(wrap); self.toggleTheme(); } }
          ] });
        } else {
          const hits = store.search(query, 7);
          if (hits.length) {
            groups.push({ label: '经历', items: hits.map(function (h) {
              const cat = store.category(h.event.categoryId);
              return { label: h.event.title, icon: 'file', cat: cat, meta: U.fmtDate(h.event.date, 'ym'), run: function () { self.closePalette(wrap); setTimeout(function () { self.openEvent(h.event.id); }, 40); } };
            }) });
          }
          const pages = navItems.filter(function (n) { return n.label.indexOf(query) >= 0 || n.route.indexOf(query.toLowerCase()) >= 0; });
          if (pages.length) {
            groups.push({ label: '页面', items: pages.map(function (n) {
              return { label: n.label, icon: n.icon, meta: '跳转', run: function () { self.go('#/' + n.route); } };
            }) });
          }
          const tags = store.state.tags.filter(function (t) { return t.name.indexOf(query) >= 0; }).slice(0, 5);
          if (tags.length) {
            groups.push({ label: '标签', items: tags.map(function (t) {
              return { label: '#' + t.name, icon: 'tag', meta: store.tagUsage(t.id) + ' 条', run: function () { self.closePalette(wrap); self.go('#/events?tag=' + encodeURIComponent(t.id)); } };
            }) });
          }
          if (!groups.length) groups.push({ label: '', items: [] });
        }
        items = [];
        list.innerHTML = groups.map(function (grp) {
          let h = grp.label ? '<div class="palette-group">' + grp.label + '</div>' : '';
          grp.items.forEach(function (it) {
            const idx = items.length;
            items.push(it);
            h += '<button class="palette-item" data-idx="' + idx + '">' + U.icon(it.icon || 'file') +
              '<span' + (it.cat ? ' style="display:flex;align-items:center;gap:7px"' : '') + '>' +
              (it.cat ? '<i class="dot" style="background:' + it.cat.color + '"></i>' : '') + U.esc(it.label) + '</span>' +
              '<span class="meta">' + U.esc(it.meta || '') + (it.meta ? '' : '') + '</span></button>';
          });
          return h;
        }).join('') || '<div class="palette-empty">没有找到匹配内容</div>';
        active = 0;
        paint();
      }
      function paint() {
        U.$$('.palette-item', list).forEach(function (b, i) {
          b.classList.toggle('active', i === active);
          if (i === active && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' });
        });
      }
      function close() { self.closePalette(wrap); }
      function onDocKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); close(); }
      }
      this._paletteKeyHandler = onDocKey;
      document.addEventListener('keydown', onDocKey);
      list.addEventListener('click', function (e) {
        const b = e.target.closest('.palette-item');
        if (!b) return;
        const it = items[Number(b.getAttribute('data-idx'))];
        if (it) { close(); it.run(); }
      });
      input.addEventListener('input', function () { build(input.value); });
      wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) close(); });
      wrap.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { close(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(items.length - 1, active + 1); paint(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); paint(); }
        else if (e.key === 'Enter') {
          e.preventDefault();
          const it = items[active];
          if (it) { close(); it.run(); }
        }
      });
      build('');
      setTimeout(function () { input.focus(); }, 30);
      this._palette = wrap;
    },
    closePalette: function (wrap) {
      if (this._paletteKeyHandler) {
        document.removeEventListener('keydown', this._paletteKeyHandler);
        this._paletteKeyHandler = null;
      }
      if (wrap) wrap.remove();
      if (this._palette) { this._palette.remove(); this._palette = null; }
    }
  };

  document.addEventListener('DOMContentLoaded', function () { app.start(); });
})(window.KB);

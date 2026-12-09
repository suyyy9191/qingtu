/* ============================================================
   青途 · growth master table + scenario exports
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;
  const S = function () { return KB.store; };
  const V = KB.views = KB.views || {};
  const esc = U.esc;

  const BASE_COLS = [
    { key: 'date', label: '时间', width: 12 },
    { key: 'category', label: '分类', width: 12 },
    { key: 'title', label: '经历', width: 38 },
    { key: 'level', label: '级别', width: 16 },
    { key: 'role', label: '角色', width: 16 },
    { key: 'tags', label: '标签', width: 20 },
    { key: 'links', label: '关联', width: 8 },
    { key: 'attachments', label: '附件', width: 8 }
  ];

  const TEMPLATES = {
    zongce: {
      id: 'zongce', name: '综测加分表', icon: 'award',
      desc: '按学年学期整理竞赛、荣誉与证书，附建议加分与佐证材料，可直接提交班级综测小组。',
      filter: function (e) { return ['competition', 'honor', 'skill', 'research'].indexOf(e.categoryId) >= 0; },
      columns: ['序号', '学年', '学期', '类别', '项目 / 荣誉名称', '级别', '角色', '建议加分', '佐证材料', '备注'],
      widths: [6, 13, 7, 12, 40, 15, 16, 9, 22, 24],
      row: function (e, i) {
        const store = S();
        const info = U.semesterInfo(store.eventTerm(e), store.state.profile.enrollYear);
        const lv = (e.fields && e.fields.level) || '';
        let score = '';
        if (e.categoryId === 'competition' || e.categoryId === 'honor') {
          if (/国家/.test(lv)) score = '8';
          else if (/省/.test(lv)) score = '5';
          else if (/市/.test(lv)) score = '3';
          else if (/校/.test(lv)) score = '2';
          else if (/院/.test(lv)) score = '1';
          else score = '1';
        } else if (e.categoryId === 'skill') score = '1';
        const proof = (e.attachments || []).map(function (a) { return a.name; }).join('；') || (e.fields && (e.fields.proof || '')) || '待补充';
        return [String(i + 1), info.academicYear, info.short, store.category(e.categoryId).name, e.title, lv, (e.fields && (e.fields.role || e.fields.position)) || '', score, proof, U.truncate(KB.md.plain((e.fields && (e.fields.output || e.fields.result)) || e.summary || ''), 50)];
      }
    },
    resume: {
      id: 'resume', name: '简历经历表', icon: 'file',
      desc: '把经历压缩成「角色 + 动作 + 量化结果」的简历素材，适合投递研发、设计、产品类岗位。',
      columns: ['时间', '经历 / 项目', '角色', '核心动作', '量化成果', '关键词'],
      widths: [12, 34, 16, 44, 40, 22],
      row: function (e, i) {
        const f = e.fields || {};
        const role = f.role || f.position || '核心成员';
        const action = f.duty || f.output || f.knowledge || f.gains || KB.md.plain(e.summary);
        const result = f.result || f.outcome || f.impact || f.output || '';
        return [U.fmtDate(e.date, 'dot'), e.title, role, U.truncate(KB.md.plain(action), 80), U.truncate(KB.md.plain(result), 70), S().tagNames(e).slice(0, 4).join('、')];
      }
    },
    party: {
      id: 'party', name: '入党评优材料表', icon: 'star',
      desc: '按时间线汇总思想、学业、实践与服务表现，附佐证材料，适配入党积极分子考察与评优申报。',
      columns: ['时间', '类别', '事迹 / 荣誉', '主要内容', '佐证材料', '备注'],
      widths: [12, 12, 34, 56, 26, 16],
      row: function (e, i) {
        const f = e.fields || {};
        const content = f.output || f.duty || f.knowledge || f.gains || KB.md.plain(e.summary) || '';
        const proof = (e.attachments || []).map(function (a) { return a.name; }).join('；') || f.proof || '待补充';
        return [U.fmtDate(e.date, 'dot'), S().category(e.categoryId).name, e.title, U.truncate(KB.md.plain(content), 110), proof, f.level || ''];
      }
    }
  };

  V.tables = {
    state: null,

    render: function (params) {
      params = params || {};
      this.state = {
        cat: params.cat || 'all',
        q: params.q || '',
        term: params.term || 'all',
        tag: params.tag || '',
        level: '',
        sortKey: 'date',
        sortDir: 'desc',
        selected: new Set(),
        cols: null,
        template: 'zongce'
      };
      this.state.cols = this.defaultCols(this.state.cat);
      const store = S();
      const tagOptions = (function () {
        let h = '<option value="">全部标签</option>';
        store.tagTree().forEach(function (node) {
          h += '<optgroup label="' + esc(node.tag.name) + '">';
          node.children.forEach(function (t) { h += '<option value="' + t.id + '">' + esc(t.name) + '</option>'; });
          h += '</optgroup>';
        });
        return h;
      })();

      let html = '<div class="page-intro"><div><h2>成长总表</h2><p>所有经历自动汇成一张可筛选、可排序、可导出的表。选好范围，一键生成综测、简历、评优材料。</p></div>' +
        '<div class="actions"><button class="btn primary" id="tbl-tpl">' + U.icon('layers') + '场景化导出</button>' +
        '<div class="dropdown" id="tbl-export-wrap"><button class="btn" id="tbl-export">' + U.icon('download') + '导出' + U.icon('chev', 'sm') + '</button></div></div></div>';

      html += '<div class="card tbl-controls">' +
        '<div class="row wrap" style="gap:8px">' +
        '<select class="select mini" id="tbl-cat" style="width:132px"><option value="all">全部分类</option>' +
        store.state.categories.map(function (c) { return '<option value="' + c.id + '"' + (V.tables.state.cat === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('') + '</select>' +
        '<div class="ev-search" style="max-width:280px;flex:1"><svg class="ic"><use href="#i-search"/></svg><input class="input mini" id="tbl-search" placeholder="搜索表格内容…" value="' + esc(this.state.q) + '"></div>' +
        '<select class="select mini" id="tbl-term" style="width:126px">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (t) {
          return '<option value="' + t + '"' + (String(V.tables.state.term) === String(t) ? ' selected' : '') + '>' + U.termLabel(t) + '</option>';
        }).join('') + '<option value="all"' + (this.state.term === 'all' ? ' selected' : '') + '>全部学期</option></select>' +
        '<select class="select mini" id="tbl-tag" style="width:136px">' + tagOptions + '</select>' +
        '<select class="select mini" id="tbl-level" style="width:118px"><option value="">全部级别</option>' +
        ['国家级', '省级', '市级', '校级', '院级'].map(function (l) { return '<option value="' + l + '">' + l + '</option>'; }).join('') + '</select>' +
        '<span class="spacer"></span>' +
        '<button class="btn sm" id="tbl-cols">' + U.icon('grid', 'sm') + '列设置</button>' +
        '</div>' +
        '<div class="tbl-meta"><span id="tbl-summary"></span><span class="spacer" style="flex:1"></span><span id="tbl-selection" class="muted"></span></div>' +
        '</div>';

      html += '<div id="tbl-area"></div>';
      html += '<div class="tbl-foot"><span id="tbl-foot-count"></span><span class="spacer"></span>' +
        '<span class="muted">点击行查看详情 · 勾选后可只导出选中项</span></div>';

      setTimeout(function () {
        const s = document.getElementById('tbl-tag'); if (s) s.value = V.tables.state.tag;
        if (params.export === '1') V.tables.openTemplates();
      }, 0);
      return html;
    },

    defaultCols: function (catId) {
      if (catId === 'all') return ['date', 'category', 'title', 'level', 'role', 'tags', 'attachments'];
      const cat = S().category(catId);
      const keys = ['date', 'title'];
      (cat.fields || []).forEach(function (f) {
        if (['output', 'duty', 'knowledge', 'gains', 'outcome', 'result'].indexOf(f.key) >= 0) return;
        keys.push('f:' + f.key);
      });
      keys.push('tags', 'links');
      return keys;
    },

    allCols: function () {
      const catId = this.state.cat;
      if (catId === 'all') return BASE_COLS.slice();
      const cat = S().category(catId);
      const cols = [
        { key: 'date', label: '时间', width: 12 },
        { key: 'title', label: '经历', width: 34 }
      ];
      (cat.fields || []).forEach(function (f) {
        cols.push({ key: 'f:' + f.key, label: f.label, width: f.type === 'textarea' ? 32 : 16 });
      });
      cols.push({ key: 'tags', label: '标签', width: 18 }, { key: 'links', label: '关联', width: 8 }, { key: 'attachments', label: '附件', width: 8 });
      return cols;
    },

    cols: function () {
      const all = this.allCols();
      return this.state.cols.map(function (k) { return all.find(function (c) { return c.key === k; }); }).filter(Boolean);
    },

    filtered: function () {
      const s = this.state;
      let list = S().events({ categoryId: s.cat, term: s.term, tag: s.tag || null, q: s.q });
      if (s.level) {
        list = list.filter(function (e) { return (e.fields.level || '').indexOf(s.level.replace('级', '')) >= 0; });
      }
      const key = s.sortKey, dir = s.sortDir === 'asc' ? 1 : -1;
      list.sort(function (a, b) {
        let va = '', vb = '';
        if (key === 'date') { va = a.date; vb = b.date; }
        else if (key === 'title') { va = a.title; vb = b.title; }
        else if (key === 'level') { va = U.levelRank(a.fields.level); vb = U.levelRank(b.fields.level); }
        else if (key === 'category') { va = S().category(a.categoryId).name; vb = S().category(b.categoryId).name; }
        else if (key.indexOf('f:') === 0) { va = a.fields[key.slice(2)] || ''; vb = b.fields[key.slice(2)] || ''; }
        else if (key === 'tags') { va = S().tagNames(a).join(); vb = S().tagNames(b).join(); }
        if (va === vb) return 0;
        if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
        return String(va).localeCompare(String(vb), 'zh') * dir;
      });
      return list;
    },

    cell: function (e, col) {
      const store = S();
      const cat = store.category(e.categoryId) || { name: '', color: '#888' };
      if (col.key === 'date') return '<span class="nowrap">' + U.fmtDate(e.date, 'dot') + '</span>';
      if (col.key === 'category') return '<span class="cat-pill" style="--cat-color:' + cat.color + '"><i class="dot"></i>' + esc(cat.name) + '</span>';
      if (col.key === 'title') {
        return '<span class="td-title" style="display:block">' + esc(e.title) + (e.favorite ? ' <span style="color:var(--amber)">★</span>' : '') + '<small>' + U.termLabel(store.eventTerm(e)) + ' · ' + (e.attachments || []).length + ' 个附件</small></span>';
      }
      if (col.key === 'level') return e.fields.level ? '<span class="level-badge ' + U.levelClass(e.fields.level) + '">' + esc(e.fields.level) + '</span>' : '<span class="cell-empty">—</span>';
      if (col.key === 'role') return esc(e.fields.role || e.fields.position || '') || '<span class="cell-empty">—</span>';
      if (col.key === 'tags') {
        const tags = store.tagNames(e);
        if (!tags.length) return '<span class="cell-empty">—</span>';
        return tags.slice(0, 2).map(function (t) { return '<span class="tag-pill">' + esc(t) + '</span>'; }).join(' ') + (tags.length > 2 ? ' <span class="cell-empty">+' + (tags.length - 2) + '</span>' : '');
      }
      if (col.key === 'links') return (e.links || []).length ? '<span class="nowrap">' + (e.links || []).length + ' 条</span>' : '<span class="cell-empty">—</span>';
      if (col.key === 'attachments') return (e.attachments || []).length ? '<span class="nowrap">' + (e.attachments || []).length + ' 个</span>' : '<span class="cell-empty">—</span>';
      if (col.key.indexOf('f:') === 0) {
        const v = e.fields[col.key.slice(2)];
        if (v === undefined || v === null || v === '') return '<span class="cell-empty">—</span>';
        return esc(U.truncate(String(v), 46));
      }
      return '';
    },

    areaHTML: function () {
      const self = this;
      const list = this.filtered();
      const cols = this.cols();
      if (!list.length) {
        return '<div class="card"><div class="empty"><div class="em-ic">' + U.icon('table') + '</div><h3>当前筛选下没有记录</h3><p>调整筛选条件，或先去事件库补充一条经历。</p><a class="btn primary" href="#/events">去记录经历</a></div></div>';
      }
      const allChecked = list.every(function (e) { return self.state.selected.has(e.id); });
      let h = '<div class="tbl-wrap"><table class="table"><thead><tr>' +
        '<th class="col-check"><input type="checkbox" id="tbl-check-all" ' + (allChecked ? 'checked' : '') + ' aria-label="全选"></th>' +
        cols.map(function (c) {
          return '<th class="sortable ' + (self.state.sortKey === c.key ? 'sorted' : '') + '" data-sort="' + c.key + '">' + esc(c.label) + '<span class="sort-ic">' + (self.state.sortKey === c.key ? (self.state.sortDir === 'asc' ? '▲' : '▼') : '↕') + '</span></th>';
        }).join('') + '</tr></thead><tbody>';
      list.forEach(function (e) {
        h += '<tr data-row="' + e.id + '" class="' + (self.state.selected.has(e.id) ? 'selected' : '') + '">' +
          '<td class="col-check"><input type="checkbox" data-check="' + e.id + '" ' + (self.state.selected.has(e.id) ? 'checked' : '') + ' aria-label="选择"></td>' +
          cols.map(function (c) { return '<td>' + self.cell(e, c) + '</td>'; }).join('') + '</tr>';
      });
      h += '</tbody></table></div>';
      return h;
    },

    update: function () {
      const list = this.filtered();
      const area = document.getElementById('tbl-area');
      if (!area) return;
      area.innerHTML = this.areaHTML();
      const summary = document.getElementById('tbl-summary');
      if (summary) {
        summary.textContent = '共 ' + list.length + ' 条' + (this.state.cat !== 'all' ? ' · ' + S().category(this.state.cat).name : '') + (this.state.q ? ' · 搜索「' + this.state.q + '」' : '');
      }
      const foot = document.getElementById('tbl-foot-count');
      if (foot) foot.textContent = '显示 ' + list.length + ' 条记录 · ' + this.cols().length + ' 列';
      const sel = document.getElementById('tbl-selection');
      if (sel) sel.textContent = this.state.selected.size ? '已选择 ' + this.state.selected.size + ' 条' : '';
      this.bindArea();
    },

    bindArea: function () {
      const self = this;
      const area = document.getElementById('tbl-area');
      if (!area) return;
      U.$$('th[data-sort]', area).forEach(function (th) {
        th.addEventListener('click', function () {
          const key = th.getAttribute('data-sort');
          if (self.state.sortKey === key) self.state.sortDir = self.state.sortDir === 'asc' ? 'desc' : 'asc';
          else { self.state.sortKey = key; self.state.sortDir = key === 'date' ? 'desc' : 'asc'; }
          self.update();
        });
      });
      const checkAll = area.querySelector('#tbl-check-all');
      if (checkAll) checkAll.addEventListener('change', function () {
        const list = self.filtered();
        if (checkAll.checked) list.forEach(function (e) { self.state.selected.add(e.id); });
        else self.state.selected.clear();
        self.update();
      });
      U.$$('tr[data-row]', area).forEach(function (tr) {
        tr.addEventListener('click', function (e) {
          if (e.target.closest('input,button,a')) return;
          KB.views.events.openDetail(tr.getAttribute('data-row'));
        });
      });
      U.$$('[data-check]', area).forEach(function (cb) {
        cb.addEventListener('change', function () {
          const id = cb.getAttribute('data-check');
          if (cb.checked) self.state.selected.add(id); else self.state.selected.delete(id);
          cb.closest('tr').classList.toggle('selected', cb.checked);
          const sel = document.getElementById('tbl-selection');
          if (sel) sel.textContent = self.state.selected.size ? '已选择 ' + self.state.selected.size + ' 条' : '';
        });
      });
    },

    mount: function (el) {
      const self = this;
      this.update();
      document.getElementById('tbl-cat').addEventListener('change', function () {
        self.state.cat = this.value;
        self.state.cols = self.defaultCols(this.value);
        self.state.selected.clear();
        self.state.level = '';
        self.update();
      });
      document.getElementById('tbl-search').addEventListener('input', U.debounce(function (e) {
        self.state.q = e.target.value.trim();
        self.update();
      }, 220));
      document.getElementById('tbl-term').addEventListener('change', function () { self.state.term = this.value; self.update(); });
      document.getElementById('tbl-tag').addEventListener('change', function () { self.state.tag = this.value; self.update(); });
      document.getElementById('tbl-level').addEventListener('change', function () { self.state.level = this.value; self.update(); });
      document.getElementById('tbl-cols').addEventListener('click', function () { self.openColumns(); });
      document.getElementById('tbl-tpl').addEventListener('click', function () { self.openTemplates(); });
      document.getElementById('tbl-export').addEventListener('click', function (e) {
        e.stopPropagation();
        self.openExportMenu(this.parentElement);
      });
    },

    rowsForExport: function () {
      const list = this.filtered();
      const selected = this.state.selected;
      return selected.size ? list.filter(function (e) { return selected.has(e.id); }) : list;
    },

    openExportMenu: function (wrap) {
      const self = this;
      U.$$('.menu').forEach(function (m) { m.remove(); });
      const menu = document.createElement('div');
      menu.className = 'menu';
      menu.innerHTML =
        '<div class="menu-label">导出当前 ' + this.rowsForExport().length + ' 条</div>' +
        '<button data-x="xlsx">' + U.icon('table', 'sm') + 'Excel 工作簿（.xlsx）</button>' +
        '<button data-x="csv">' + U.icon('file', 'sm') + 'CSV 表格（.csv）</button>' +
        '<button data-x="md">' + U.icon('book', 'sm') + 'Markdown 表格</button>' +
        '<button data-x="pdf">' + U.icon('printer', 'sm') + '打印 / 另存为 PDF</button>' +
        '<hr><button data-x="tpl">' + U.icon('layers', 'sm') + '场景化导出模板…</button>';
      wrap.appendChild(menu);
      menu.addEventListener('click', function (e) {
        const b = e.target.closest('[data-x]');
        if (!b) return;
        menu.remove();
        const kind = b.getAttribute('data-x');
        if (kind === 'tpl') { self.openTemplates(); return; }
        self.exportCurrent(kind);
      });
      setTimeout(function () {
        document.addEventListener('mousedown', function close(ev) {
          if (!menu.contains(ev.target)) { menu.remove(); document.removeEventListener('mousedown', close); }
        });
      }, 0);
    },

    exportCurrent: function (kind) {
      const cols = this.cols();
      const rows = this.rowsForExport();
      if (!rows.length) { U.toast('没有可导出的记录', 'warn'); return; }
      const dataRows = rows.map(function (e) {
        return cols.map(function (c) {
          if (c.key === 'date') return U.fmtDate(e.date, 'dot');
          if (c.key === 'category') return S().category(e.categoryId).name;
          if (c.key === 'title') return e.title;
          if (c.key === 'level') return e.fields.level || '';
          if (c.key === 'role') return e.fields.role || e.fields.position || '';
          if (c.key === 'tags') return S().tagNames(e).join('、');
          if (c.key === 'links') return (e.links || []).length;
          if (c.key === 'attachments') return (e.attachments || []).length;
          if (c.key.indexOf('f:') === 0) return e.fields[c.key.slice(2)] || '';
          return '';
        });
      });
      const profile = S().state.profile;
      const name = '青途_' + (this.state.cat === 'all' ? '成长总表' : S().category(this.state.cat).name) + '_' + U.todayISO().replace(/-/g, '');
      if (kind === 'xlsx') {
        KB.export.xlsx([{ name: this.state.cat === 'all' ? '成长总表' : S().category(this.state.cat).name, columns: cols.map(function (c) { return { label: c.label, width: c.width }; }), rows: dataRows }], name + '.xlsx');
      } else if (kind === 'csv') {
        KB.export.csv(cols, dataRows, name + '.csv');
      } else if (kind === 'md') {
        let md = '# ' + (profile.name || '我') + ' · ' + (this.state.cat === 'all' ? '成长总表' : S().category(this.state.cat).name) + '\n\n';
        md += '> 导出时间：' + U.fmtDate(U.todayISO(), 'long') + ' · 共 ' + rows.length + ' 条\n\n';
        md += '| ' + cols.map(function (c) { return c.label; }).join(' | ') + ' |\n';
        md += '| ' + cols.map(function () { return '---'; }).join(' | ') + ' |\n';
        dataRows.forEach(function (r) {
          md += '| ' + r.map(function (v) { return String(v === null || v === undefined ? '' : v).replace(/\|/g, '\\|').replace(/\n/g, ' '); }).join(' | ') + ' |\n';
        });
        KB.export.markdown(md, name + '.md');
      } else if (kind === 'pdf') {
        KB.export.printTable((profile.name || '我') + ' · ' + (this.state.cat === 'all' ? '成长总表' : S().category(this.state.cat).name), this.filterSummary(rows.length), cols, dataRows, true);
      }
      U.toast(kind === 'pdf' ? '已打开打印窗口，选择「另存为 PDF」即可' : '已开始下载');
    },

    filterSummary: function (n) {
      const parts = [(S().state.profile.name || '') + ' · ' + (S().state.profile.school || '')];
      if (this.state.term !== 'all') parts.push(U.termLabel(Number(this.state.term)));
      if (this.state.level) parts.push(this.state.level);
      if (this.state.tag) parts.push('#' + S().tagName(this.state.tag));
      parts.push('共 ' + n + ' 条');
      return parts.filter(Boolean).join(' · ');
    },

    openColumns: function () {
      const self = this;
      const all = this.allCols();
      const modal = U.modal({
        title: '列设置',
        subtitle: '选择要显示在表格与导出文件中的字段',
        body: '<div class="stack" id="cols-list">' + all.map(function (c) {
          const on = self.state.cols.indexOf(c.key) >= 0;
          return '<label class="check" style="justify-content:flex-start;padding:7px 8px;border-radius:7px"><input type="checkbox" value="' + c.key + '" ' + (on ? 'checked' : '') + '> ' + esc(c.label) + '</label>';
        }).join('') + '</div>',
        footer: '<button class="btn" data-close>取消</button><button class="btn primary" id="cols-save">应用</button>'
      });
      modal.el.querySelector('#cols-save').addEventListener('click', function () {
        const checked = U.$$('#cols-list input:checked', modal.el).map(function (i) { return i.value; });
        if (!checked.length) { U.toast('至少保留一列', 'warn'); return; }
        self.state.cols = all.map(function (c) { return c.key; }).filter(function (k) { return checked.indexOf(k) >= 0; });
        modal.close();
        self.update();
      });
    },

    openTemplates: function () {
      const self = this;
      const tplIds = Object.keys(TEMPLATES);
      const modal = U.modal({
        title: '场景化导出',
        subtitle: '当前筛选结果会直接套用模板，生成可直接提交的材料',
        wide: true,
        body: '<div class="tpl-grid">' + tplIds.map(function (id) {
          const t = TEMPLATES[id];
          return '<button class="tpl-card" data-tpl="' + id + '"><span class="tic">' + U.icon(t.icon) + '</span><b>' + t.name + '</b><small>' + t.desc + '</small></button>';
        }).join('') + '</div>' +
          '<div class="row" style="margin-top:14px"><span class="small muted" id="tpl-count"></span><span class="spacer"></span><span class="small muted">导出范围：' + (this.state.selected.size ? '已选 ' + this.state.selected.size + ' 条' : '当前筛选结果') + '</span></div>' +
          '<div class="tpl-preview" id="tpl-preview"></div>',
        footer: '<button class="btn" data-close>取消</button><button class="btn" id="tpl-pdf">' + U.icon('printer', 'sm') + 'PDF</button><button class="btn primary" id="tpl-xlsx">' + U.icon('download', 'sm') + '导出 Excel</button>'
      });
      let current = this.state.template || 'zongce';
      function tplRows() {
        const t = TEMPLATES[current];
        return self.rowsForExport().filter(function (e) { return !t.filter || t.filter(e); });
      }

      function paint() {
        U.$$('.tpl-card', modal.el).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tpl') === current); });
        const t = TEMPLATES[current];
        const rows = tplRows();
        const preview = rows.slice(0, 5).map(function (e, i) { return t.row(e, i); });
        modal.el.querySelector('#tpl-count').textContent = '将导出 ' + rows.length + ' 条经历 · ' + t.columns.length + ' 列' + (t.filter ? '（已按模板范围筛选）' : '');
        let html = '<table><thead><tr>' + t.columns.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
        html += preview.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('');
        html += '</tbody></table>';
        if (rows.length > 5) html += '<div style="padding:8px 10px;font-size:10.5px;color:var(--faint)">仅预览前 5 条，导出包含全部 ' + rows.length + ' 条</div>';
        modal.el.querySelector('#tpl-preview').innerHTML = html;
      }
      modal.el.querySelectorAll('[data-tpl]').forEach(function (b) {
        b.addEventListener('click', function () { current = b.getAttribute('data-tpl'); self.state.template = current; paint(); });
      });
      modal.el.querySelector('#tpl-xlsx').addEventListener('click', function () {
        const t = TEMPLATES[current];
        const rows = tplRows();
        if (!rows.length) { U.toast('没有可导出的记录', 'warn'); return; }
        const data = rows.map(function (e, i) { return t.row(e, i); });
        KB.export.xlsx([{ name: t.name, columns: t.columns.map(function (c, i) { return { label: c, width: t.widths[i] || 16 }; }), rows: data }], '青途_' + t.name + '_' + U.todayISO().replace(/-/g, '') + '.xlsx');
        U.toast('已生成「' + t.name + '」Excel');
      });
      modal.el.querySelector('#tpl-pdf').addEventListener('click', function () {
        const t = TEMPLATES[current];
        const rows = tplRows();
        if (!rows.length) { U.toast('没有可导出的记录', 'warn'); return; }
        const data = rows.map(function (e, i) { return t.row(e, i); });
        KB.export.printTable(t.name, self.filterSummary(rows.length) + ' · ' + t.name, t.columns.map(function (c) { return { label: c }; }), data, true);
      });
      paint();
    }
  };
})(window.KB);

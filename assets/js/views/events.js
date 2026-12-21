/* ============================================================
   青途 · event library: list, filters, detail, editor, OCR
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;
  const S = function () { return KB.store; };
  const V = KB.views = KB.views || {};
  const esc = U.esc;

  const RELATIONS = ['相关', '课程支撑', '技能应用', '项目延续', '同一团队', '成果产出', '方法迁移', '实践验证'];

  function catOf(e) { return S().category(e.categoryId) || { name: '', color: 'var(--brand)' }; }
  function snippet(e) {
    const f = e.fields || {};
    return KB.md.plain(e.summary || f.output || f.duty || f.knowledge || f.gains || f.result || '');
  }
  function fieldValueLabel(cat, f) {
    if (!cat) return '';
    const meta = (cat.fields || []).find(function (x) { return x.key === f; });
    return meta ? meta.label : f;
  }
  function levelBadge(e) {
    const lv = e.fields && e.fields.level;
    if (!lv) return '';
    return '<span class="level-badge ' + U.levelClass(lv) + '">' + esc(lv) + '</span>';
  }

  function eventCard(e) {
    const c = catOf(e);
    const tags = S().tagNames(e).slice(0, 4);
    const fav = !!e.favorite;
    return '<article class="event-card" data-event="' + e.id + '" tabindex="0">' +
      '<div class="ev-color" style="--cat-color:' + c.color + '"></div>' +
      '<div class="ev-content">' +
      '<div class="ev-title-row"><h3><span>' + esc(e.title) + '</span></h3>' + (e.fields.level ? levelBadge(e) : '') +
      '<button class="ev-star ' + (fav ? 'on' : '') + '" data-star="' + e.id + '" title="' + (fav ? '取消星标' : '星标') + '" aria-label="星标">' + U.icon('star', 'sm') + '</button></div>' +
      '<div class="ev-sub"><span class="cat-pill" style="--cat-color:' + c.color + '"><i class="dot"></i>' + esc(c.name) + '</span><i class="sep"></i><span>' + U.fmtDate(e.date, 'dot') + '</span><i class="sep"></i><span>' + U.termLabel(S().eventTerm(e)) + '</span>' +
      (e.fields.role ? '<i class="sep"></i><span>' + esc(e.fields.role) + '</span>' : '') + '</div>' +
      (snippet(e) ? '<p class="ev-snippet">' + esc(U.truncate(snippet(e), 116)) + '</p>' : '') +
      (tags.length ? '<div class="ev-tags">' + tags.map(function (t) { return '<span class="tag-pill">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
      '</div>' +
      '<div class="ev-meta">' +
      ((e.links || []).length ? '<span class="mi">' + U.icon('link') + (e.links || []).length + '</span>' : '') +
      ((e.attachments || []).length ? '<span class="mi">' + U.icon('clip') + (e.attachments || []).length + '</span>' : '') +
      '<button class="ev-trash" data-trash-event="' + e.id + '" title="移入回收站" aria-label="移入回收站">' + U.icon('trash', 'sm') + '</button>' +
      '</div></article>';
  }

  function groupByTerm(list) {
    const groups = {};
    list.forEach(function (e) {
      const t = S().eventTerm(e);
      (groups[t] = groups[t] || []).push(e);
    });
    return groups;
  }

  V.events = {
    state: null,

    render: function (params) {
      params = params || {};
      const store = S();
      this.state = {
        cat: params.cat || 'all',
        tag: params.tag || '',
        term: params.term || 'all',
        q: params.q || '',
        sort: params.sort || 'date-desc',
        fav: params.fav === '1',
        view: store.state.settings.view.events || 'list'
      };
      const st = store.stats();
      const cats = store.state.categories;
      const tagOptions = (function () {
        let h = '<option value="">全部标签</option>';
        store.tagTree().forEach(function (node) {
          h += '<optgroup label="' + esc(node.tag.name) + '">';
          h += '<option value="' + node.tag.id + '">全部 · ' + esc(node.tag.name) + '</option>';
          node.children.forEach(function (t) {
            const n = store.tagUsage(t.id);
            h += '<option value="' + t.id + '">' + esc(t.name) + (n ? ' (' + n + ')' : '') + '</option>';
          });
          h += '</optgroup>';
        });
        return h;
      })();

      let html = '<div class="page-intro"><div><h2>事件库</h2><p>把散落在课程、比赛、实习里的经历，收进同一个坐标系。支持富文本复盘、附件、标签与双向链接。</p></div>' +
        '<div class="actions"><button class="btn primary" id="ev-new">' + U.icon('plus') + '记录经历</button>' +
        '<a class="btn" href="#/tables">' + U.icon('table') + '成长总表</a></div></div>';

      html += '<div class="card ev-head">' +
        '<div class="ev-searchrow">' +
        '<div class="ev-search">' + U.icon('search') + '<input class="input" id="ev-search" placeholder="搜索标题、知识点、队友、标签…" value="' + esc(this.state.q) + '"></div>' +
        '<select class="select mini" id="ev-term" style="width:132px">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (t) {
          return '<option value="' + t + '"' + (String(this.state.term) === String(t) ? ' selected' : '') + '>' + U.termLabel(t) + '</option>';
        }, this).join('') + '<option value="all"' + (this.state.term === 'all' ? ' selected' : '') + '>全部学期</option></select>' +
        '<select class="select mini" id="ev-tag" style="width:140px">' + tagOptions + '</select>' +
        '<select class="select mini" id="ev-sort" style="width:118px">' +
        '<option value="date-desc"' + (this.state.sort === 'date-desc' ? ' selected' : '') + '>时间 · 最新</option>' +
        '<option value="date-asc"' + (this.state.sort === 'date-asc' ? ' selected' : '') + '>时间 · 最早</option>' +
        '<option value="created"' + (this.state.sort === 'created' ? ' selected' : '') + '>最近录入</option>' +
        '<option value="title"' + (this.state.sort === 'title' ? ' selected' : '') + '>标题排序</option></select>' +
        '<button class="chip ' + (this.state.fav ? 'on' : '') + '" id="ev-fav">' + U.icon('star', 'sm') + '星标</button>' +
        '<span class="spacer"></span>' +
        '<div class="btn-group" role="group" aria-label="视图">' +
        '<button data-view="list" class="' + (this.state.view === 'list' ? 'on' : '') + '" title="列表">' + U.icon('list', 'sm') + '</button>' +
        '<button data-view="timeline" class="' + (this.state.view === 'timeline' ? 'on' : '') + '" title="时间线">' + U.icon('clock', 'sm') + '</button>' +
        '</div></div>' +
        '<div class="cat-scroll" id="ev-cats">' +
        '<button class="cat-chip ' + (this.state.cat === 'all' ? 'on' : '') + '" data-cat="all">全部 <em>' + st.total + '</em></button>' +
        cats.map(function (c) {
          return '<button class="cat-chip ' + (V.events.state.cat === c.id ? 'on' : '') + '" data-cat="' + c.id + '" style="--cat-color:' + c.color + '"><i class="dot"></i>' + esc(c.name) + ' <em>' + (st.byCat[c.id] || 0) + '</em></button>';
        }).join('') + '</div>' +
        '</div>';

      html += '<div class="ev-listhead"><span id="ev-count"></span><span class="spacer"></span><span class="muted small" id="ev-hint"></span></div>';
      html += '<div id="ev-results"></div>';

      // set tag select value after markup
      setTimeout(function () {
        const sel = document.getElementById('ev-tag');
        if (sel) sel.value = V.events.state.tag;
      }, 0);
      return html;
    },

    filtered: function () {
      const s = this.state;
      return S().events({ categoryId: s.cat, term: s.term, tag: s.tag || null, q: s.q, sort: s.sort, favorite: s.fav });
    },

    listHTML: function (list) {
      if (!list.length) {
        return '<div class="card"><div class="empty"><div class="em-ic">' + U.icon('search') + '</div><h3>没有匹配的经历</h3><p>换个关键词或筛选条件试试，或者把这段空白记录成新的开始。</p><button class="btn primary" data-new-event-editor>' + U.icon('plus') + '记录经历</button></div></div>';
      }
      if (this.state.view === 'timeline') {
        const groups = groupByTerm(list);
        const terms = Object.keys(groups).map(Number).sort(function (a, b) { return b - a; });
        return '<div class="tl-groups">' + terms.map(function (t) {
          const info = U.semesterInfo(t, S().state.profile.enrollYear);
          return '<section class="tl-group"><div class="tl-group-h"><b>' + info.short + '</b><span>' + info.academicYear + ' · ' + info.termName + ' · ' + groups[t].length + ' 条</span><i class="line"></i></div>' +
            '<div class="tl-group-list">' + groups[t].map(eventCard).join('') + '</div></section>';
        }).join('') + '</div>';
      }
      return '<div class="event-list">' + list.map(eventCard).join('') + '</div>';
    },

    update: function () {
      const list = this.filtered();
      const box = document.getElementById('ev-results');
      if (!box) return;
      box.innerHTML = this.listHTML(list);
      const count = document.getElementById('ev-count');
      if (count) count.textContent = '共 ' + list.length + ' 条经历' + (this.state.q ? ' · 搜索「' + this.state.q + '」' : '');
      const hint = document.getElementById('ev-hint');
      if (hint) hint.textContent = this.state.term === 'all' ? '按时间倒序排列' : U.termLabel(Number(this.state.term)) + ' · ' + list.length + ' 条';
      U.$$('#ev-cats .cat-chip').forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-cat') === V.events.state.cat);
      });
      const favBtn = document.getElementById('ev-fav');
      if (favBtn) favBtn.classList.toggle('on', V.events.state.fav);
      U.$$('[data-view]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-view') === V.events.state.view); });
      U.bindTips();
    },

    mount: function (el, params) {
      const self = this;
      el.addEventListener('click', async function (e) {
        const trashBtn = e.target.closest('[data-trash-event]');
        if (trashBtn) {
          e.preventDefault(); e.stopPropagation();
          const ev = S().event(trashBtn.getAttribute('data-trash-event'));
          if (!ev) return;
          const ok = await U.confirm({
            title: '移入回收站？',
            message: '「' + esc(ev.title) + '」会从事件库、总表和图表中移除，但会保留在回收站中，可随时恢复。附件也会一并保留，直到在回收站中彻底删除。',
            confirmText: '移入回收站',
            danger: false
          });
          if (!ok) return;
          S().trashEvent(ev.id);
          self.update();
          KB.app.updateShell();
          U.toast('已移入回收站，可在「回收站」中恢复');
          return;
        }
        const star = e.target.closest('[data-star]');
        if (star) {
          e.preventDefault(); e.stopPropagation();
          S().toggleFavorite(star.getAttribute('data-star'));
          self.update();
          KB.app.updateShell();
          return;
        }
        const newBtn = e.target.closest('[data-new-event-editor]');
        if (newBtn) { e.preventDefault(); self.openEditor({ categoryId: self.state.cat !== 'all' ? self.state.cat : null }); return; }
      });
      document.getElementById('ev-new').addEventListener('click', function () { self.openEditor({ categoryId: self.state.cat !== 'all' ? self.state.cat : null }); });
      document.getElementById('ev-cats').addEventListener('click', function (e) {
        const b = e.target.closest('[data-cat]');
        if (!b) return;
        self.state.cat = b.getAttribute('data-cat');
        self.update();
      });
      const search = document.getElementById('ev-search');
      search.addEventListener('input', U.debounce(function () {
        self.state.q = search.value.trim();
        self.update();
      }, 220));
      document.getElementById('ev-term').addEventListener('change', function () { self.state.term = this.value; self.update(); });
      document.getElementById('ev-tag').addEventListener('change', function () { self.state.tag = this.value; self.update(); });
      document.getElementById('ev-sort').addEventListener('change', function () { self.state.sort = this.value; self.update(); });
      document.getElementById('ev-fav').addEventListener('click', function () { self.state.fav = !self.state.fav; self.update(); });
      U.$$('[data-view]').forEach(function (b) {
        b.addEventListener('click', function () {
          self.state.view = b.getAttribute('data-view');
          S().state.settings.view.events = self.state.view;
          S().save();
          self.update();
        });
      });
      this.update();
    },

    /* ============================================================ detail */
    openDetail: function (id) {
      const store = S();
      const e = store.event(id);
      if (!e) return;
      const cat = store.category(e.categoryId) || { name: '未分类', color: '#888', fields: [] };
      const links = (e.links || []).map(function (l) {
        const t = store.event(l.targetId);
        return t && !t.deletedAt ? { ev: t, rel: l.relation } : null;
      }).filter(Boolean);
      const abilities = (e.abilities || []).filter(Boolean);
      let fieldsHtml = '';
      const fieldRows = [];
      (cat.fields || []).forEach(function (f) {
        const val = e.fields[f.key];
        if (val === undefined || val === null || val === '') return;
        fieldRows.push({ label: f.label, value: val, full: f.type === 'textarea' });
      });
      if (fieldRows.length) {
        fieldsHtml = '<div class="detail-grid">' + fieldRows.map(function (r) {
          return '<div class="detail-cell ' + (r.full ? 'full' : '') + '"><dt>' + esc(r.label) + '</dt><dd>' + esc(r.value) + '</dd></div>';
        }).join('') + '</div>';
      }
      let html = '<div class="detail-hero"><div class="row" style="gap:8px;margin-bottom:8px">' +
        '<span class="cat-pill" style="--cat-color:' + cat.color + '"><i class="dot"></i>' + esc(cat.name) + '</span>' +
        (e.fields.level ? levelBadge(e) : '') +
        '<span class="badge outline">' + U.termLabel(store.eventTerm(e)) + '</span>' +
        '<span class="spacer"></span>' +
        '<button class="icon-btn ' + (e.favorite ? 'on' : '') + '" data-fav title="星标">' + U.icon('star') + '</button>' +
        '</div><h1>' + esc(e.title) + '</h1>' +
        '<div class="detail-meta"><span>' + U.icon('calendar', 'sm') + ' ' + U.fmtDate(e.date, 'long') + '</span>' +
        (e.fields.role ? '<span>· ' + esc(e.fields.role) + '</span>' : '') +
        '<span>· 创建于 ' + U.fmtDate(e.createdAt, 'dot') + '</span></div></div>';

      if (e.summary) {
        html += '<div class="detail-sec"><h3>复盘与备注</h3><div class="md">' + KB.md.render(e.summary) + '</div></div>';
      }
      if (fieldsHtml) html += '<div class="detail-sec"><h3>' + esc(cat.name) + ' · 结构化信息</h3>' + fieldsHtml + '</div>';
      if (abilities.length) {
        html += '<div class="detail-sec"><h3>能力标签</h3><div class="row wrap">' + abilities.map(function (k) {
          return '<span class="badge brand">' + esc(KB.abilityName(k)) + '</span>';
        }).join('') + '</div></div>';
      }
      if ((e.tags || []).length) {
        html += '<div class="detail-sec"><h3>标签</h3><div class="row wrap">' + store.tagNames(e).map(function (t) {
          return '<span class="tag-pill">' + esc(t) + '</span>';
        }).join('') + '</div></div>';
      }
      if (links.length) {
        html += '<div class="detail-sec"><h3>关联经历 · ' + links.length + '</h3><div class="link-list">' + links.map(function (l) {
          const c = catOf(l.ev);
          return '<button class="link-item" data-detail-link="' + l.ev.id + '" style="--cat-color:' + c.color + '"><i class="dot"></i><span>' + esc(l.ev.title) + '</span><span class="rel">' + esc(l.rel || '相关') + '</span></button>';
        }).join('') + '</div></div>';
      }
      if ((e.attachments || []).length) {
        html += '<div class="detail-sec"><h3>附件 · ' + e.attachments.length + '</h3><div class="attach-list" id="detail-attachments">' +
          e.attachments.map(function (a) {
            return '<button class="attach-item" data-attach="' + a.id + '" data-name="' + esc(a.name) + '" data-type="' + esc(a.type) + '">' +
              '<span class="attach-ic">' + U.icon(/^image/.test(a.type) ? 'image' : 'file') + '</span>' +
              '<span class="nm">' + esc(a.name) + '</span><small>' + U.bytes(a.size) + '</small></button>';
          }).join('') + '</div></div>';
      }
      html += '<div class="meta-foot"><span>最后更新 ' + U.fmtDate(e.updatedAt, 'dot') + ' ' + (U.parseDate(e.updatedAt) ? new Date(e.updatedAt).toTimeString().slice(0, 5) : '') + '</span><span>ID ' + e.id + '</span></div>';

      const drawer = U.drawer({
        title: '经历详情',
        wide: true,
        body: html,
        footer: '<button class="btn danger" data-del>' + U.icon('trash', 'sm') + '移入回收站</button>' +
          '<span class="spacer"></span><button class="btn" data-edit>' + U.icon('edit', 'sm') + '编辑</button>' +
          '<button class="btn primary" data-close>完成</button>'
      });
      const dEl = drawer.el;
      dEl.querySelector('[data-edit]').addEventListener('click', function () {
        drawer.close();
        V.events.openEditor({ eventId: e.id });
      });
      dEl.querySelector('[data-del]').addEventListener('click', async function () {
        const ok = await U.confirm({ title: '移入回收站？', message: '「' + esc(e.title) + '」会从事件库、总表和图表中移除，但会保留在回收站中，可随时恢复。附件也会一并保留，直到你在回收站中彻底删除。', confirmText: '移入回收站', danger: false });
        if (!ok) return;
        store.trashEvent(e.id);
        drawer.close();
        KB.app.refresh(true);
        U.toast('已移入回收站，可在「回收站」中恢复');
      });
      dEl.querySelector('[data-close]').addEventListener('click', function () { drawer.close(); });
      dEl.querySelector('[data-fav]').addEventListener('click', function () {
        store.toggleFavorite(e.id);
        this.classList.toggle('on', store.event(e.id).favorite);
        U.toast(store.event(e.id).favorite ? '已加入星标' : '已取消星标');
      });
      dEl.querySelectorAll('[data-detail-link]').forEach(function (b) {
        b.addEventListener('click', function () {
          const tid = b.getAttribute('data-detail-link');
          drawer.close();
          setTimeout(function () { V.events.openDetail(tid); }, 60);
        });
      });
      dEl.querySelectorAll('[data-attach]').forEach(function (b) {
        if (!/^image\//.test(b.getAttribute('data-type'))) return;
        store.attachmentURL(b.getAttribute('data-attach')).then(function (url) {
          if (!url) return;
          const ic = b.querySelector('.attach-ic');
          if (!ic) return;
          const img = document.createElement('img');
          img.className = 'attach-thumb';
          img.src = url;
          img.alt = b.getAttribute('data-name') || '';
          ic.replaceWith(img);
        });
      });
      dEl.querySelectorAll('[data-attach]').forEach(function (b) {
        b.addEventListener('click', function () {
          const aid = b.getAttribute('data-attach');
          const type = b.getAttribute('data-type');
          store.attachmentURL(aid).then(function (url) {
            if (!url) { U.toast('附件读取失败', 'error'); return; }
            if (/^image/.test(type)) {
              const m = U.modal({
                title: b.getAttribute('data-name'),
                body: '<img src="' + url + '" alt="附件" style="width:100%;border-radius:10px">',
                footer: '<a class="btn" href="' + url + '" download="' + esc(b.getAttribute('data-name')) + '">' + U.icon('download') + '下载</a><button class="btn primary" data-close>关闭</button>',
                wide: true
              });
            } else {
              window.open(url, '_blank');
            }
          });
        });
      });
    },

    /* ============================================================ editor */
    openEditor: function (opts) {
      opts = opts || {};
      const store = S();
      const existing = opts.eventId ? store.event(opts.eventId) : null;
      const draft = existing ? JSON.parse(JSON.stringify(existing)) : {
        id: '', categoryId: opts.categoryId || 'competition', title: '', date: U.todayISO(),
        summary: '', fields: {}, tags: [], attachments: [], links: [], abilities: [], favorite: false
      };
      if (!draft.categoryId) draft.categoryId = 'competition';
      if (!store.category(draft.categoryId)) draft.categoryId = store.state.categories[0].id;
      let summaryTab = 'write';
      const removedFiles = [];
      const self = this;

      const drawer = U.drawer({
        title: existing ? '编辑经历' : '记录一段新经历',
        subtitle: '结构化信息会自动进入总表与可视化',
        wide: true,
        body: '<div id="editor-body"></div>',
        footer: '<button class="btn ghost" data-cancel>取消</button><span class="spacer"></span>' +
          (existing ? '<button class="btn danger" data-del>' + U.icon('trash', 'sm') + '移入回收站</button>' : '') +
          '<button class="btn primary" data-save>' + U.icon('check', 'sm') + (existing ? '保存修改' : '保存经历') + '</button>'
      });
      const body = drawer.el.querySelector('#editor-body');

      function catFieldsHTML() {
        const cat = store.category(draft.categoryId);
        if (!cat) return '';
        return (cat.fields || []).map(function (f) {
          const val = draft.fields[f.key] === undefined ? '' : draft.fields[f.key];
          let input = '';
          if (f.type === 'select') {
            input = '<select class="select" data-field="' + f.key + '"><option value="">请选择</option>' + (f.options || []).map(function (o) {
              return '<option value="' + esc(o) + '"' + (String(val) === String(o) ? ' selected' : '') + '>' + esc(o) + '</option>';
            }).join('') + '</select>';
          } else if (f.type === 'textarea') {
            input = '<textarea class="textarea" data-field="' + f.key + '" rows="3" placeholder="' + esc(f.placeholder || '') + '">' + esc(val) + '</textarea>';
          } else {
            input = '<input class="input" data-field="' + f.key + '" type="' + (f.type === 'number' ? 'number' : 'text') + '" value="' + esc(val) + '" placeholder="' + esc(f.placeholder || '') + '">';
          }
          return '<div class="field ' + (f.type === 'textarea' ? 'span2' : '') + '"><label>' + esc(f.label) + '</label>' + input + '</div>';
        }).join('');
      }

      function bodyHTML() {
        const store = S();
        const cats = store.state.categories;
        const curTerm = U.semesterOf(draft.date, store.state.profile.enrollYear);
        return '<div class="form-section" style="margin-top:0"><div class="form-section-h">分类</div><div class="editor-cat" id="cat-picker">' +
          cats.map(function (c) {
            return '<button type="button" class="cat-pick ' + (draft.categoryId === c.id ? 'on' : '') + '" data-cat="' + c.id + '" style="--cat-color:' + c.color + '"><i class="dot"></i>' + esc(c.name) + '</button>';
          }).join('') + '<button type="button" class="cat-pick" data-goto-cats style="--cat-color:var(--faint)">' + U.icon('plus', 'sm') + '自定义</button></div></div>' +

          '<div class="form-section"><div class="form-section-h">基本信息</div><div class="form-grid">' +
          '<div class="field span2"><label>经历标题 <span class="req">*</span></label><input class="input" id="ed-title" value="' + esc(draft.title) + '" placeholder="如：全国大学生机械创新设计大赛 · 国家级二等奖" maxlength="80"><span class="hint">一句话说清楚“做了什么 + 结果”，之后所有表格都会用它。</span></div>' +
          '<div class="field"><label>发生时间 <span class="req">*</span></label><input class="input" id="ed-date" type="date" value="' + esc(draft.date) + '"><span class="hint" id="ed-term">' + (curTerm ? U.semesterInfo(curTerm, store.state.profile.enrollYear).short + ' · ' + U.semesterInfo(curTerm, store.state.profile.enrollYear).academicYear : '') + '</span></div>' +
          '<div class="field"><label>星标</label><div class="row" style="height:37px"><button type="button" class="chip ' + (draft.favorite ? 'on' : '') + '" id="ed-fav">' + U.icon('star', 'sm') + (draft.favorite ? '已星标' : '设为高光经历') + '</button></div></div>' +
          '</div></div>' +

          '<div class="form-section"><div class="form-section-h">' + esc((store.category(draft.categoryId) || {}).name || '分类') + '字段</div><div class="form-grid" id="ed-fields">' + catFieldsHTML() + '</div>' +
          '<div style="margin-top:10px"><button type="button" class="btn soft sm" id="ed-ocr">' + U.icon('camera', 'sm') + '从证书图片识别 / 粘贴文字</button></div></div>' +

          '<div class="form-section"><div class="form-section-h">标签 & 能力</div>' +
          '<div class="field"><label>标签</label><div class="tag-editor" id="ed-tags"></div><span class="hint">按 Enter 创建新标签；标签会在关联网络与筛选中聚合经历。</span></div>' +
          '<div class="field" style="margin-top:12px"><label>能力维度</label><div class="row wrap" id="ed-abilities">' +
          KB.store.ABILITY_DIMS.map(function (d) {
            const on = (draft.abilities || []).indexOf(d.key) >= 0;
            return '<button type="button" class="chip ' + (on ? 'on' : '') + '" data-ability="' + d.key + '" title="' + esc(d.desc) + '">' + esc(d.name) + '</button>';
          }).join('') + '</div><span class="hint">不选也没关系，系统会根据分类与关键词自动推断。</span></div></div>' +

          '<div class="form-section"><div class="form-section-h">复盘摘要</div>' +
          '<div class="md-toggle"><span class="hint">支持 Markdown：**加粗**、- 列表、> 引用</span><div class="btn-group"><button type="button" data-md="write" class="' + (summaryTab === 'write' ? 'on' : '') + '">编辑</button><button type="button" data-md="preview" class="' + (summaryTab === 'preview' ? 'on' : '') + '">预览</button></div></div>' +
          '<textarea class="textarea" id="ed-summary" rows="6" placeholder="这件事的背景、你的动作、结果与反思。STAR 法则会让它更容易被复用。">' + esc(draft.summary || '') + '</textarea>' +
          '<div class="md-preview md" id="ed-preview" style="display:none"></div></div>' +

          '<div class="form-section"><div class="form-section-h">附件</div>' +
          '<div class="dropzone" id="ed-drop">' + U.icon('upload') + '<b>点击或拖拽上传证书、作品图、PDF</b><small>图片会自动压缩；本地优先存储，不上传服务器</small></div>' +
          '<input type="file" id="ed-file" multiple style="display:none" accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.txt,.md,.zip">' +
          '<div class="file-chips" id="ed-files"></div></div>' +

          '<div class="form-section"><div class="form-section-h">关联经历</div>' +
          '<div class="field"><label>搜索并添加关联</label><div class="rel-search"><input class="input" id="ed-rel-search" placeholder="搜索课程、竞赛、技能…" autocomplete="off"><div id="ed-rel-results"></div></div>' +
          '<span class="hint">例如把竞赛关联到支撑它的课程、用到的技能证书和队友的其它项目。</span></div>' +
          '<div class="stack" id="ed-links" style="margin-top:8px"></div></div>';
      }

      function renderTagEditor() {
        const wrap = body.querySelector('#ed-tags');
        if (!wrap) return;
        const store2 = S();
        wrap.innerHTML = (draft.tags || []).map(function (id) {
          return '<span class="tag-chip">' + esc(store2.tagName(id)) + '<button type="button" data-untag="' + id + '">' + U.icon('x', 'sm') + '</button></span>';
        }).join('') + '<input id="ed-tag-input" placeholder="' + ((draft.tags || []).length ? '' : '输入标签，回车添加') + '" autocomplete="off">';
        const input = wrap.querySelector('#ed-tag-input');
        input.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            const name = input.value.trim();
            if (!name) return;
            const tag = S().addTag(name);
            if (tag && (draft.tags || []).indexOf(tag.id) < 0) draft.tags.push(tag.id);
            renderTagEditor();
            body.querySelector('#ed-tag-input').focus();
          }
          if (e.key === 'Backspace' && !input.value && (draft.tags || []).length) {
            draft.tags.pop();
            renderTagEditor();
            body.querySelector('#ed-tag-input').focus();
          }
        });
        input.addEventListener('focus', function () { showTagSuggest(input); });
        input.addEventListener('input', function () { showTagSuggest(input); });
      }
      function showTagSuggest(input) {
        const old = body.querySelector('.tag-suggest');
        if (old) old.remove();
        const q = input.value.trim();
        const used = draft.tags || [];
        const list = S().state.tags.filter(function (t) { return used.indexOf(t.id) < 0 && (!q || t.name.indexOf(q) >= 0); }).slice(0, 7);
        if (!list.length) return;
        const pop = document.createElement('div');
        pop.className = 'suggest-pop tag-suggest';
        pop.style.position = 'absolute';
        const rect = input.getBoundingClientRect();
        pop.style.left = Math.min(rect.left, window.innerWidth - 210) + 'px';
        pop.style.top = (rect.bottom + 4) + 'px';
        pop.style.position = 'fixed';
        pop.innerHTML = list.map(function (t) {
          return '<button type="button" data-suggest-tag="' + t.id + '">' + esc(t.name) + '<small>' + S().tagUsage(t.id) + '</small></button>';
        }).join('');
        document.body.appendChild(pop);
        pop.addEventListener('mousedown', function (e) {
          e.preventDefault();
          const b = e.target.closest('[data-suggest-tag]');
          if (!b) return;
          const id = b.getAttribute('data-suggest-tag');
          if ((draft.tags || []).indexOf(id) < 0) draft.tags.push(id);
          pop.remove();
          renderTagEditor();
          body.querySelector('#ed-tag-input').focus();
        });
        setTimeout(function () {
          document.addEventListener('mousedown', function close(ev) {
            if (!pop.contains(ev.target)) { pop.remove(); document.removeEventListener('mousedown', close); }
          });
        }, 0);
      }

      function renderFiles() {
        const box = body.querySelector('#ed-files');
        if (!box) return;
        if (!(draft.attachments || []).length) { box.innerHTML = ''; return; }
        box.innerHTML = draft.attachments.map(function (a) {
          return '<span class="file-chip">' + U.icon(/^image/.test(a.type) ? 'image' : 'file', 'sm') + '<span>' + esc(a.name) + '</span><button type="button" data-unfile="' + a.id + '">' + U.icon('x', 'sm') + '</button></span>';
        }).join('');
      }

      function renderLinks() {
        const box = body.querySelector('#ed-links');
        if (!box) return;
        if (!(draft.links || []).length) { box.innerHTML = '<span class="hint">还没有关联。关联会让经历在「关系网络」中连起来。</span>'; return; }
        box.innerHTML = draft.links.map(function (l) {
          const t = S().event(l.targetId);
          if (!t || t.deletedAt) return '';
          const c = catOf(t);
          return '<div class="rel-row" style="--cat-color:' + c.color + '"><i class="dot"></i><span class="truncate" style="flex:1">' + esc(t.title) + '</span>' +
            '<select data-rel="' + l.targetId + '">' + RELATIONS.map(function (r) { return '<option' + (r === l.relation ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select>' +
            '<button type="button" class="icon-btn sm" data-unlink="' + l.targetId + '">' + U.icon('x', 'sm') + '</button></div>';
        }).join('');
      }

      function bind() {
        body.querySelectorAll('[data-cat]').forEach(function (b) {
          b.addEventListener('click', function () {
            const id = b.getAttribute('data-cat');
            if (id === draft.categoryId) return;
            draft.categoryId = id;
            draft.fields = {};
            body.innerHTML = bodyHTML();
            bind();
            U.toast('已切换到「' + S().category(id).name + '」');
          });
        });
        const gotoCat = body.querySelector('[data-goto-cats]');
        if (gotoCat) gotoCat.addEventListener('click', function () {
          drawer.close();
          KB.app.go('#/settings?section=categories');
        });
        const title = body.querySelector('#ed-title');
        title.addEventListener('input', function () { draft.title = title.value; });
        const date = body.querySelector('#ed-date');
        date.addEventListener('change', function () {
          draft.date = date.value;
          const t = U.semesterOf(date.value, S().state.profile.enrollYear);
          const info = t ? U.semesterInfo(t, S().state.profile.enrollYear) : null;
          const hint = body.querySelector('#ed-term');
          if (hint && info) hint.textContent = info.short + ' · ' + info.academicYear + ' ' + info.termName;
        });
        const fav = body.querySelector('#ed-fav');
        if (fav) fav.addEventListener('click', function () {
          draft.favorite = !draft.favorite;
          fav.classList.toggle('on', draft.favorite);
          fav.innerHTML = U.icon('star', 'sm') + (draft.favorite ? '已星标' : '设为高光经历');
        });
        body.querySelectorAll('[data-field]').forEach(function (inp) {
          inp.addEventListener('input', function () { draft.fields[inp.getAttribute('data-field')] = inp.value; });
          inp.addEventListener('change', function () { draft.fields[inp.getAttribute('data-field')] = inp.value; });
        });
        const summary = body.querySelector('#ed-summary');
        summary.addEventListener('input', function () {
          draft.summary = summary.value;
          if (summaryTab === 'preview') body.querySelector('#ed-preview').innerHTML = KB.md.render(draft.summary);
        });
        body.querySelectorAll('[data-md]').forEach(function (b) {
          b.addEventListener('click', function () {
            summaryTab = b.getAttribute('data-md');
            body.querySelectorAll('[data-md]').forEach(function (x) { x.classList.toggle('on', x === b); });
            const ta = body.querySelector('#ed-summary'), pv = body.querySelector('#ed-preview');
            if (summaryTab === 'preview') {
              ta.style.display = 'none'; pv.style.display = 'block';
              pv.innerHTML = KB.md.render(draft.summary) || '<span class="muted">还没有内容</span>';
            } else { ta.style.display = ''; pv.style.display = 'none'; }
          });
        });
        body.querySelectorAll('[data-ability]').forEach(function (b) {
          b.addEventListener('click', function () {
            const k = b.getAttribute('data-ability');
            const i = draft.abilities.indexOf(k);
            if (i >= 0) draft.abilities.splice(i, 1); else draft.abilities.push(k);
            b.classList.toggle('on', draft.abilities.indexOf(k) >= 0);
          });
        });
        const drop = body.querySelector('#ed-drop');
        const file = body.querySelector('#ed-file');
        drop.addEventListener('click', function () { file.click(); });
        drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('over'); });
        drop.addEventListener('dragleave', function () { drop.classList.remove('over'); });
        drop.addEventListener('drop', function (e) {
          e.preventDefault(); drop.classList.remove('over');
          handleFiles(e.dataTransfer.files);
        });
        file.addEventListener('change', function () { handleFiles(file.files); file.value = ''; });
        const relSearch = body.querySelector('#ed-rel-search');
        relSearch.addEventListener('input', U.debounce(function () {
          const q = relSearch.value.trim();
          const box = body.querySelector('#ed-rel-results');
          if (!q) { box.innerHTML = ''; return; }
          const hits = S().activeEvents().filter(function (e) {
            return e.id !== draft.id && !(draft.links || []).some(function (l) { return l.targetId === e.id; }) && S().searchText(e).toLowerCase().indexOf(q.toLowerCase()) >= 0;
          }).slice(0, 6);
          box.className = 'rel-results';
          box.innerHTML = hits.length ? hits.map(function (e) {
            const c = catOf(e);
            return '<button type="button" data-addlink="' + e.id + '"><i class="dot" style="background:' + c.color + '"></i><span>' + esc(e.title) + '</span></button>';
          }).join('') : '<div class="palette-empty" style="padding:14px">没有找到，先保存这条经历后再试</div>';
        }, 180));
        body.querySelector('#ed-rel-results').addEventListener('click', function (e) {
          const b = e.target.closest('[data-addlink]');
          if (!b) return;
          const id = b.getAttribute('data-addlink');
          if (!(draft.links || []).some(function (l) { return l.targetId === id; })) draft.links.push({ targetId: id, relation: '相关' });
          body.querySelector('#ed-rel-search').value = '';
          body.querySelector('#ed-rel-results').innerHTML = '';
          renderLinks(); bindLinkActions();
        });
        renderTagEditor(); renderFiles(); bindUnfile(); renderLinks(); bindLinkActions();
        const ocrBtn = body.querySelector('#ed-ocr');
        if (ocrBtn) ocrBtn.addEventListener('click', function () { self.openOCR(draft, function (patch) { applyOCR(patch); }); });
      }

      function bindLinkActions() {
        body.querySelectorAll('[data-unlink]').forEach(function (b) {
          b.addEventListener('click', function () {
            const id = b.getAttribute('data-unlink');
            draft.links = draft.links.filter(function (l) { return l.targetId !== id; });
            renderLinks(); bindLinkActions();
          });
        });
        body.querySelectorAll('[data-rel]').forEach(function (s) {
          s.addEventListener('change', function () {
            const id = s.getAttribute('data-rel');
            const link = draft.links.find(function (l) { return l.targetId === id; });
            if (link) link.relation = s.value;
          });
        });
      }

      function applyOCR(patch) {
        if (patch.date && /^\d{4}-\d{2}$/.test(patch.date)) patch.date += '-01';
        if (patch.level) {
          const catNow = S().category(draft.categoryId);
          if (catNow && catNow.id === 'honor') {
            const m = String(patch.level).match(/国家级|省级|市级|校级|院级/);
            if (m) patch.level = m[0];
          }
        }
        if (patch.title && !draft.title) draft.title = patch.title;
        if (patch.date) draft.date = patch.date;
        if (patch.level) {
          const cat = S().category(draft.categoryId);
          const hasLevel = (cat.fields || []).some(function (f) { return f.key === 'level'; });
          if (hasLevel) draft.fields.level = patch.level;
        }
        if (patch.issuer) {
          const cat = S().category(draft.categoryId);
          if ((cat.fields || []).some(function (f) { return f.key === 'issuer'; })) draft.fields.issuer = patch.issuer;
          if ((cat.fields || []).some(function (f) { return f.key === 'organizer'; })) draft.fields.organizer = patch.issuer;
        }
        if (patch.proof) {
          const cat = S().category(draft.categoryId);
          if ((cat.fields || []).some(function (f) { return f.key === 'proof'; })) draft.fields.proof = patch.proof;
        }
        body.innerHTML = bodyHTML();
        bind();
        U.toast('已根据识别结果填充表单，请核对后保存');
      }

      function handleFiles(files) {
        if (!files || !files.length) return;
        Array.prototype.forEach.call(files, async function (f) {
          try {
            U.toast('正在处理「' + f.name + '」…');
            const meta = await S().saveAttachment(f);
            draft.attachments.push(meta);
            let folderMsg = '';
            if (KB.folder && KB.folder.hasHandle()) {
              try {
                const cat = S().category(draft.categoryId) || {};
                await KB.folder.saveBlob(meta, f, {
                  date: draft.date,
                  title: draft.title,
                  category: cat.name || '',
                  level: (draft.fields && draft.fields.level) || '',
                  issuer: (draft.fields && draft.fields.issuer) || ''
                });
                folderMsg = '，并另存到「' + KB.folder.name + '」';
              } catch (folderErr) {
                U.toast('附件已保存，但另存到系统文件夹失败：' + (folderErr.message || '请检查文件夹权限'), 'warn');
              }
            }
            renderFiles();
            bindUnfile();
            U.toast('附件已保存到本地' + folderMsg);
          } catch (err) {
            U.toast(err.message || '附件保存失败', 'error');
          }
        });
      }
      function bindUnfile() {
        body.querySelectorAll('[data-unfile]').forEach(function (b) {
          b.onclick = function () {
            const id = b.getAttribute('data-unfile');
            draft.attachments = draft.attachments.filter(function (a) { return a.id !== id; });
            removedFiles.push(id);
            renderFiles(); bindUnfile();
          };
        });
      }

      body.innerHTML = bodyHTML();
      bind();

      drawer.el.querySelector('[data-save]').addEventListener('click', function () {
        const titleEl = body.querySelector('#ed-title') || drawer.el.querySelector('#ed-title');
        const dateEl = body.querySelector('#ed-date') || drawer.el.querySelector('#ed-date');
        draft.title = (titleEl ? titleEl.value : draft.title || '').trim();
        draft.date = dateEl ? dateEl.value : draft.date;
        if (!draft.title) { U.toast('请填写经历标题', 'warn'); titleEl && titleEl.focus(); return; }
        if (!draft.date) { U.toast('请选择发生时间', 'warn'); return; }
        draft.summary = (body.querySelector('#ed-summary') || {}).value !== undefined ? body.querySelector('#ed-summary').value : draft.summary;
        if (existing) {
          S().updateEvent(existing.id, {
            categoryId: draft.categoryId, title: draft.title, date: draft.date, summary: draft.summary,
            fields: draft.fields, tags: draft.tags, attachments: draft.attachments, favorite: draft.favorite,
            abilities: draft.abilities
          });
          syncLinks(existing.id, draft.links);
          if (KB.folder && KB.folder.hasHandle()) KB.folder.refreshEvent(existing.id).catch(function () {});
          removedFiles.forEach(function (id) { KB.db.deleteFile(id); });
          drawer.close();
          KB.app.refresh(true);
          U.toast('已保存修改');
        } else {
          const ev = S().addEvent({
            categoryId: draft.categoryId, title: draft.title, date: draft.date, summary: draft.summary,
            fields: draft.fields, tags: draft.tags, attachments: draft.attachments, favorite: draft.favorite,
            abilities: draft.abilities
          });
          syncLinks(ev.id, draft.links || []);
          if (KB.folder && KB.folder.hasHandle()) KB.folder.refreshEvent(ev.id).catch(function () {});
          drawer.close();
          KB.app.refresh(true);
          U.toast('经历已收进知识库');
        }
        KB.app.updateShell();
      });

      function syncLinks(id, links) {
        const ev = S().event(id);
        if (!ev) return;
        const desired = links.map(function (l) { return l.targetId; });
        const current = (ev.links || []).map(function (l) { return l.targetId; });
        current.forEach(function (tid) { if (desired.indexOf(tid) < 0) S().removeLink(id, tid); });
        links.forEach(function (l) {
          const existingLink = (S().event(id).links || []).find(function (x) { return x.targetId === l.targetId; });
          if (!existingLink) S().addLink(id, l.targetId, l.relation);
          else if (existingLink.relation !== l.relation) S().setLinkRelation(id, l.targetId, l.relation);
        });
      }

      drawer.el.querySelector('[data-cancel]').addEventListener('click', function () {
        if (!existing) (draft.attachments || []).forEach(function (a) { KB.db.deleteFile(a.id); });
        drawer.close();
      });
      const delBtn = drawer.el.querySelector('[data-del]');
      if (delBtn) delBtn.addEventListener('click', async function () {
        const ok = await U.confirm({ title: '移入回收站？', message: '这段经历会从事件库、总表和图表中移除，但会保留在回收站中，可随时恢复。', confirmText: '移入回收站', danger: false });
        if (!ok) return;
        S().trashEvent(existing.id);
        drawer.close();
        KB.app.refresh(true);
        U.toast('已移入回收站，可在「回收站」中恢复');
      });
    },

    /* ============================================================ OCR */
    openOCR: function (draft, onApply) {
      const cats = S().state.categories;
      const cat = S().category(draft.categoryId) || {};
      let imageData = '';
      const modal = U.modal({
        title: '证书智能识别',
        subtitle: '本地浏览器内识别，或粘贴任意 OCR 文本进行结构化解析',
        wide: true,
        body: '<div class="ocr-tabs"><button class="chip on" data-ocr-tab="image">' + U.icon('camera', 'sm') + '上传证书图片</button><button class="chip" data-ocr-tab="paste">' + U.icon('edit', 'sm') + '粘贴识别文字</button></div>' +
          '<div class="ocr-drop" data-pane="image"><div><div class="ocr-preview" id="ocr-preview">' + U.icon('image', 'lg') + '<span class="small muted" style="margin-top:8px">PNG / JPG / WEBP</span></div>' +
          '<div class="row" style="margin-top:10px"><button class="btn soft sm" id="ocr-pick">' + U.icon('upload', 'sm') + '选择图片</button><button class="btn sm" id="ocr-run" disabled>开始识别</button></div>' +
          '<input type="file" id="ocr-file" accept="image/*" style="display:none"></div>' +
          '<div><textarea class="textarea ocr-text" id="ocr-text" placeholder="识别出的文字会出现在这里，也可以直接粘贴证书上的文字…">' + U.esc(KB.ocr.sample) + '</textarea>' +
          '<div class="ocr-status" id="ocr-status" style="margin-top:8px">' + U.icon('info', 'sm') + '<span>首次识别需联网加载中文模型（约 15MB），之后可离线复用。</span></div></div></div>' +
          '<div data-pane="paste" style="display:none"><textarea class="textarea ocr-text" id="ocr-text-2" style="min-height:170px" placeholder="粘贴证书/奖状上的文字，系统会自动提取时间、奖项名称、级别与颁发单位…"></textarea></div>' +
          '<div style="margin-top:14px"><button class="btn primary sm" id="ocr-parse">' + U.icon('wand', 'sm') + '解析并生成字段</button></div>' +
          '<div id="ocr-result"></div>',
        footer: '<button class="btn" data-close>取消</button><button class="btn primary" id="ocr-apply" disabled>填入表单</button>'
      });
      const el = modal.el;
      let parsed = null;
      const fileInput = el.querySelector('#ocr-file');
      const preview = el.querySelector('#ocr-preview');
      const textarea = el.querySelector('#ocr-text');
      const textarea2 = el.querySelector('#ocr-text-2');
      const status = el.querySelector('#ocr-status');

      function showStatus(html, spin) {
        status.innerHTML = (spin ? '<span class="spin"></span>' : U.icon('info', 'sm')) + '<span>' + html + '</span>';
      }
      el.querySelector('#ocr-pick').addEventListener('click', function () { fileInput.click(); });
      fileInput.addEventListener('change', async function () {
        const f = fileInput.files[0];
        if (!f) return;
        try {
          const url = await U.readFile(f);
          imageData = url;
          preview.innerHTML = '<img src="' + url + '" alt="证书预览">';
          el.querySelector('#ocr-run').disabled = false;
        } catch (e) { U.toast('图片读取失败', 'error'); }
      });
      el.querySelector('#ocr-run').addEventListener('click', async function () {
        if (!imageData) return;
        const btn = el.querySelector('#ocr-run');
        btn.disabled = true;
        btn.textContent = '识别中…';
        showStatus('正在加载 OCR 引擎…', true);
        try {
          const res = await KB.ocr.recognize(imageData, (S().state.settings.ocr && S().state.settings.ocr.lang) || 'chi_sim', function (p) {
            const pct = Math.round((p.progress || 0) * 100);
            showStatus((p.status === 'recognizing text' ? '正在识别文字' : '正在加载模型') + ' ' + pct + '%', true);
          });
          textarea.value = res.text;
          showStatus('识别完成，置信度 ' + Math.round(res.confidence) + '% · 请检查文字后解析', false);
          parseText();
        } catch (e) {
          showStatus(U.esc(e.message) + '。可直接把证书文字粘贴到右侧文本框，再点「解析并生成字段」。', false);
          U.toast(e.message || 'OCR 失败', 'error');
        } finally {
          btn.disabled = false;
          btn.textContent = '重新识别';
        }
      });
      function parseText() {
        const text = (el.querySelector('[data-pane="image"]').style.display === 'none' ? textarea2.value : textarea.value) || textarea2.value || textarea.value;
        parsed = KB.ocr.parse(text);
        const cat = S().category(draft.categoryId) || {};
        const levelOptions = (cat.fields || []).find(function (f) { return f.key === 'level'; });
        const isScopeOnly = levelOptions && (levelOptions.options || []).every(function (o) { return /级$/.test(o); });
        const levelValue = isScopeOnly ? parsed.honorLevel : parsed.level;
        const box = el.querySelector('#ocr-result');
        if (!parsed.title && !parsed.date && !parsed.level) {
          box.innerHTML = '<div class="callout amber" style="margin-top:12px">' + U.icon('info') + '<span>没能提取到足够信息，请检查文字内容，或在表单中手动填写。</span></div>';
          el.querySelector('#ocr-apply').disabled = true;
          return;
        }
        box.innerHTML = '<div class="divider"></div><div class="row" style="justify-content:space-between"><span class="small muted">识别结果（可修改）</span><span class="badge brand">置信度 ' + parsed.confidence + '%</span></div>' +
          '<div class="ocr-fields">' +
          '<div class="ocr-field-row"><span>标题</span><input class="input" id="ocr-title" value="' + U.esc(parsed.title) + '"></div>' +
          '<div class="ocr-field-row"><span>时间</span><input class="input" id="ocr-date" type="date" value="' + U.esc(parsed.date || '') + '"></div>' +
          '<div class="ocr-field-row"><span>奖项级别</span><input class="input" id="ocr-level" value="' + U.esc(levelValue || '') + '"></div>' +
          '<div class="ocr-field-row"><span>颁发单位</span><input class="input" id="ocr-issuer" value="' + U.esc(parsed.issuer || '') + '"></div>' +
          '<div class="ocr-field-row"><span>证书编号</span><input class="input" id="ocr-proof" value="' + U.esc(parsed.proof || '') + '"></div>' +
          '</div>' +
          (parsed.raw ? '<details style="margin-top:10px"><summary class="small muted" style="cursor:pointer">查看原文</summary><div class="ocr-text" style="max-height:180px;overflow:auto;white-space:pre-wrap;margin-top:6px">' + U.esc(parsed.raw) + '</div></details>' : '');
        el.querySelector('#ocr-apply').disabled = false;
      }
      el.querySelector('#ocr-parse').addEventListener('click', parseText);
      el.querySelectorAll('[data-ocr-tab]').forEach(function (b) {
        b.addEventListener('click', function () {
          const tab = b.getAttribute('data-ocr-tab');
          el.querySelectorAll('[data-ocr-tab]').forEach(function (x) { x.classList.toggle('on', x === b); });
          el.querySelectorAll('[data-pane]').forEach(function (p) { p.style.display = p.getAttribute('data-pane') === tab ? '' : 'none'; });
          if (tab === 'paste') setTimeout(function () { textarea2.focus(); }, 30);
        });
      });
      el.querySelector('#ocr-apply').addEventListener('click', function () {
        if (!parsed) return;
        const get = function (id, fb) { const n = el.querySelector(id); return n ? n.value.trim() : (fb || ''); };
        onApply({
          title: get('#ocr-title', parsed.title),
          date: get('#ocr-date', parsed.date),
          level: get('#ocr-level', parsed.level),
          issuer: get('#ocr-issuer', parsed.issuer),
          proof: get('#ocr-proof', parsed.proof)
        });
        modal.close();
      });
    }
  };

  // keep reference to OCR parser for demos in console
  V.events._RELATIONS = RELATIONS;
})(window.KB);

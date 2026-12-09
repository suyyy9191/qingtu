/* ============================================================
   青途 · goals & review
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;
  const S = function () { return KB.store; };
  const V = KB.views = KB.views || {};
  const esc = U.esc;

  function ring(pct, size) {
    const r = (size - 7) / 2, c = 2 * Math.PI * r;
    const val = Math.round(c * U.clamp(pct, 0, 100) / 100);
    return '<div class="goal-ring" style="width:' + size + 'px;height:' + size + 'px">' +
      '<svg width="' + size + '" height="' + size + '"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--surface-3)" stroke-width="4.5"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + (pct >= 100 ? 'var(--brand)' : 'var(--amber)') + '" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="' + val + ' ' + c + '"/></svg>' +
      '<b>' + pct + '%</b></div>';
  }

  V.goals = {
    state: { term: 'current' },

    render: function () {
      const store = S();
      const cur = store.currentTerm();
      const st = store.stats();
      const goals = this.filtered();
      const done = goals.filter(function (g) { return store.goalProgress(g).done; }).length;
      let html = '<div class="page-intro"><div><h2>目标管理</h2><p>把「想做到」变成可统计的进度。系统会自动匹配事件库里的记录，学期末生成达成报告。</p></div>' +
        '<div class="actions"><button class="btn" id="goal-report">' + U.icon('file') + '生成达成报告</button>' +
        '<button class="btn primary" id="goal-new">' + U.icon('plus') + '新建目标</button></div></div>';

      html += '<div class="kpi-row" style="margin-bottom:16px">' +
        '<div class="card kpi"><div class="kpi-top"><span class="kpi-label">目标总数</span><span class="kpi-ic">' + U.icon('target') + '</span></div><div class="kpi-num">' + st.goals + '</div><div class="kpi-foot"><span>覆盖 ' + U.uniq(store.state.goals.map(function (g) { return g.term || 0; })).length + ' 个学期</span></div></div>' +
        '<div class="card kpi"><div class="kpi-top"><span class="kpi-label">已达成</span><span class="kpi-ic">' + U.icon('check') + '</span></div><div class="kpi-num">' + st.goalsDone + '<small>个</small></div><div class="kpi-foot"><span>' + (st.goals ? Math.round(st.goalsDone / st.goals * 100) : 0) + '% 完成率</span></div></div>' +
        '<div class="card kpi"><div class="kpi-top"><span class="kpi-label">本学期目标</span><span class="kpi-ic">' + U.icon('calendar') + '</span></div><div class="kpi-num">' + store.state.goals.filter(function (g) { return Number(g.term) === cur; }).length + '<small>个</small></div><div class="kpi-foot"><span>' + U.termLabel(cur) + '</span></div></div>' +
        '<div class="card kpi"><div class="kpi-top"><span class="kpi-label">当前筛选</span><span class="kpi-ic">' + U.icon('filter') + '</span></div><div class="kpi-num">' + goals.length + '<small>个</small></div><div class="kpi-foot"><span>' + done + ' 个已达成</span></div></div>' +
        '</div>';

      html += '<div class="toolbar" style="margin-bottom:14px"><div class="btn-group" id="goal-terms">' +
        '<button data-term="current" class="' + (this.state.term === 'current' ? 'on' : '') + '">本学期</button>' +
        '<button data-term="all" class="' + (this.state.term === 'all' ? 'on' : '') + '">全部</button>' +
        [1, 2, 3, 4, 5, 6, 7, 8].map(function (t) { return '<button data-term="' + t + '" class="' + (String(V.goals.state.term) === String(t) ? 'on' : '') + '">' + U.TERM_SHORT[t - 1] + '</button>'; }).join('') +
        '</div><span class="spacer"></span><span class="small muted">目标进度可自动匹配或手动更新</span></div>';

      html += '<div class="goal-grid" id="goal-list">';
      if (!goals.length) {
        html += '<div class="card" style="grid-column:1/-1"><div class="empty"><div class="em-ic">' + U.icon('target') + '</div><h3>还没有目标</h3><p>从一个具体、可验证的目标开始，例如「本学期参加 2 项学科竞赛」。</p><button class="btn primary" id="goal-new-empty">新建第一个目标</button></div></div>';
      } else {
        goals.forEach(function (g) { html += goalCard(g); });
      }
      html += '</div>';

      html += '<div class="card" style="margin-top:18px"><div class="card-hd"><div><h3>常用目标模板</h3><p>点击套用，再改成自己的数字与期限</p></div></div><div class="card-bd"><div class="row wrap" style="gap:8px">' +
        [
          { title: '本学期参加 2 项学科竞赛', categoryId: 'competition', target: 2, term: cur, note: '以赛代练' },
          { title: '通过英语六级（≥500）', categoryId: 'skill', keyword: 'CET-6', target: 1, term: 0 },
          { title: '完成毕业设计开题', mode: 'manual', target: 1, term: cur },
          { title: '拿到 1 个研发岗 offer', mode: 'manual', target: 1, term: cur },
          { title: '发表论文或专利 1 项', categoryId: 'research', target: 1, term: 0 }
        ].map(function (t, i) {
          return '<button class="chip" data-template="' + i + '">' + U.icon('plus', 'sm') + esc(t.title) + '</button>';
        }).join('') +
        '</div></div></div>';

      this._templates = [
        { title: '本学期参加 2 项学科竞赛', categoryId: 'competition', target: 2, term: cur, note: '以赛代练' },
        { title: '通过英语六级（≥500）', categoryId: 'skill', keyword: 'CET-6', target: 1, term: 0 },
        { title: '完成毕业设计开题', mode: 'manual', target: 1, term: cur },
        { title: '拿到 1 个研发岗 offer', mode: 'manual', target: 1, term: cur },
        { title: '发表论文或专利 1 项', categoryId: 'research', target: 1, term: 0 }
      ];
      return html;
    },

    filtered: function () {
      const store = S();
      const cur = store.currentTerm();
      const term = this.state.term;
      return store.state.goals.filter(function (g) {
        if (term === 'all') return true;
        if (term === 'current') return Number(g.term) === cur || !g.term;
        return Number(g.term) === Number(term);
      }).sort(function (a, b) {
        const da = store.goalProgress(a).done ? 1 : 0, db = store.goalProgress(b).done ? 1 : 0;
        return da - db;
      });
    },

    mount: function (el) {
      const self = this;
      el.querySelector('#goal-new').addEventListener('click', function () { self.openEditor(null); });
      el.querySelector('#goal-report').addEventListener('click', function () { self.openReport(); });
      const terms = el.querySelector('#goal-terms');
      terms.addEventListener('click', function (e) {
        const b = e.target.closest('[data-term]');
        if (!b) return;
        self.state.term = b.getAttribute('data-term');
        U.$$('button', terms).forEach(function (x) { x.classList.toggle('on', x === b); });
        KB.app.refresh(true);
      });
      U.$$('[data-template]', el).forEach(function (b) {
        b.addEventListener('click', function () {
          const tpl = self._templates[Number(b.getAttribute('data-template'))];
          self.openEditor(Object.assign({ mode: 'auto', categoryId: '', tagId: '', keyword: '', levelMin: '', manualValue: 0, note: '' }, tpl));
        });
      });
      this.bindCards(el);
    },

    bindCards: function (el) {
      const self = this;
      U.$$('[data-goal-edit]', el).forEach(function (b) {
        b.addEventListener('click', function () { self.openEditor(S().goal(b.getAttribute('data-goal-edit'))); });
      });
      U.$$('[data-goal-del]', el).forEach(function (b) {
        b.addEventListener('click', async function () {
          const g = S().goal(b.getAttribute('data-goal-del'));
          if (!g) return;
          const ok = await U.confirm({ title: '删除目标？', message: '「' + esc(g.title) + '」的进度记录会被删除，但事件库中的经历不受影响。', confirmText: '删除' });
          if (!ok) return;
          S().removeGoal(g.id);
          KB.app.refresh(true);
          U.toast('目标已删除');
        });
      });
      U.$$('[data-goal-inc]', el).forEach(function (b) {
        b.addEventListener('click', function () {
          const g = S().goal(b.getAttribute('data-goal-inc'));
          if (!g) return;
          S().updateGoal(g.id, { manualValue: (Number(g.manualValue) || 0) + 1 });
          KB.app.refresh(true);
          U.toast('进度 +1');
        });
      });
      U.$$('[data-goal-done]', el).forEach(function (b) {
        b.addEventListener('click', function () {
          const g = S().goal(b.getAttribute('data-goal-done'));
          if (!g) return;
          S().updateGoal(g.id, { manualValue: g.target });
          KB.app.refresh(true);
        });
      });
      U.$$('[data-goal-event]', el).forEach(function (b) {
        b.addEventListener('click', function () { KB.views.events.openDetail(b.getAttribute('data-goal-event')); });
      });
    },

    openEditor: function (goal) {
      const store = S();
      const isNew = !goal;
      const g = Object.assign({
        title: '', term: store.currentTerm(), mode: 'auto', categoryId: '', tagId: '',
        keyword: '', levelMin: '', target: 1, manualValue: 0, note: ''
      }, goal || {});
      const catOptions = '<option value="">不限分类</option>' + store.state.categories.map(function (c) {
        return '<option value="' + c.id + '"' + (g.categoryId === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
      }).join('');
      const tagOptions = '<option value="">不限标签</option>' + store.state.tags.filter(function (t) { return t.parentId; }).map(function (t) {
        return '<option value="' + t.id + '"' + (g.tagId === t.id ? ' selected' : '') + '>' + esc(t.name) + '</option>';
      }).join('');
      const modal = U.modal({
        title: isNew ? '新建目标' : '编辑目标',
        subtitle: '自动模式会按条件实时匹配事件库',
        wide: true,
        body: '<div class="form-grid">' +
          '<div class="field span2"><label>目标描述 <span class="req">*</span></label><input class="input" id="g-title" value="' + esc(g.title) + '" placeholder="如：本学期参加 2 项学科竞赛"></div>' +
          '<div class="field"><label>归属学期</label><select class="select" id="g-term"><option value="0"' + (!g.term ? ' selected' : '') + '>不限学期</option>' +
          [1, 2, 3, 4, 5, 6, 7, 8].map(function (t) { return '<option value="' + t + '"' + (Number(g.term) === t ? ' selected' : '') + '>' + U.termLabel(t) + '</option>'; }).join('') + '</select></div>' +
          '<div class="field"><label>目标数量</label><input class="input" id="g-target" type="number" min="1" value="' + g.target + '"></div>' +
          '<div class="field span2"><label>追踪方式</label><div class="row"><div class="seg" id="g-mode" style="max-width:280px"><button data-mode="auto" class="' + (g.mode === 'auto' ? 'on' : '') + '">自动匹配经历</button><button data-mode="manual" class="' + (g.mode === 'manual' ? 'on' : '') + '">手动更新</button></div><span class="hint" id="g-mode-hint">按下方条件统计事件数量，例如“竞赛 2 项”。</span></div></div>' +
          '<div class="field span2 auto-only"><label>匹配分类</label><select class="select" id="g-cat">' + catOptions + '</select></div>' +
          '<div class="field auto-only"><label>匹配标签</label><select class="select" id="g-tag">' + tagOptions + '</select></div>' +
          '<div class="field auto-only"><label>关键词</label><input class="input" id="g-keyword" value="' + esc(g.keyword) + '" placeholder="如：CET-6 / 六足 / 答辩"></div>' +
          '<div class="field auto-only"><label>最低奖项级别</label><select class="select" id="g-level"><option value="">不限</option>' +
          U.LEVELS.map(function (l) { return '<option' + (g.levelMin === l ? ' selected' : '') + '>' + l + '</option>'; }).join('') + '</select></div>' +
          '<div class="field manual-only" style="display:none"><label>当前进度</label><input class="input" id="g-manual" type="number" min="0" value="' + (Number(g.manualValue) || 0) + '"></div>' +
          '<div class="field span2"><label>备注</label><textarea class="textarea" id="g-note" rows="2" placeholder="为什么设这个目标？衡量标准是什么？">' + esc(g.note || '') + '</textarea></div>' +
          '</div>',
        footer: '<button class="btn" data-close>取消</button><button class="btn primary" id="g-save">' + (isNew ? '创建目标' : '保存修改') + '</button>'
      });
      const el = modal.el;
      let mode = g.mode;
      function paintMode() {
        el.querySelectorAll('.auto-only').forEach(function (x) { x.style.display = mode === 'auto' ? '' : 'none'; });
        el.querySelectorAll('.manual-only').forEach(function (x) { x.style.display = mode === 'manual' ? '' : 'none'; });
        el.querySelector('#g-mode-hint').textContent = mode === 'auto' ? '按分类 / 标签 / 关键词统计事件数量。' : '不看事件库，由你自己更新进度。';
        el.querySelectorAll('#g-mode [data-mode]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-mode') === mode); });
      }
      el.querySelectorAll('#g-mode [data-mode]').forEach(function (b) {
        b.addEventListener('click', function () { mode = b.getAttribute('data-mode'); paintMode(); });
      });
      paintMode();
      el.querySelector('#g-save').addEventListener('click', function () {
        const title = el.querySelector('#g-title').value.trim();
        if (!title) { U.toast('请填写目标描述', 'warn'); return; }
        const data = {
          title: title,
          term: Number(el.querySelector('#g-term').value),
          target: Math.max(1, Number(el.querySelector('#g-target').value) || 1),
          mode: mode,
          categoryId: el.querySelector('#g-cat').value,
          tagId: el.querySelector('#g-tag').value,
          keyword: el.querySelector('#g-keyword').value.trim(),
          levelMin: el.querySelector('#g-level').value,
          manualValue: Math.max(0, Number(el.querySelector('#g-manual').value) || 0),
          note: el.querySelector('#g-note').value.trim()
        };
        if (isNew) S().addGoal(data); else S().updateGoal(g.id, data);
        modal.close();
        KB.app.refresh(true);
        U.toast(isNew ? '目标已创建，开始积累证据吧' : '目标已更新');
      });
    },

    openReport: function () {
      const store = S();
      const term = this.state.term === 'current' ? store.currentTerm() : this.state.term === 'all' ? store.currentTerm() : Number(this.state.term);
      const md = KB.ai.goalReport(term);
      const info = U.semesterInfo(term, store.state.profile.enrollYear);
      const modal = U.modal({
        title: '目标达成报告',
        subtitle: info.short + ' · ' + info.academicYear + ' ' + info.termName,
        wide: true,
        body: '<div class="report-card" style="padding:8px 2px"><div class="md report-box" id="report-md">' + KB.md.render(md) + '</div></div>',
        footer: '<button class="btn" data-close>关闭</button><button class="btn" id="rep-copy">' + U.icon('copy', 'sm') + '复制</button><button class="btn" id="rep-md">' + U.icon('download', 'sm') + 'Markdown</button><button class="btn primary" id="rep-pdf">' + U.icon('printer', 'sm') + '打印 / PDF</button>'
      });
      modal.el.querySelector('#rep-copy').addEventListener('click', function () { U.copyText(md).then(function (ok) { U.toast(ok ? '报告已复制' : '复制失败'); }); });
      modal.el.querySelector('#rep-md').addEventListener('click', function () {
        KB.export.markdown(md, '青途_目标达成报告_' + info.short + '.md');
      });
      modal.el.querySelector('#rep-pdf').addEventListener('click', function () {
        KB.export.printDoc({ title: '目标达成报告 · ' + info.short, subtitle: store.state.profile.name + ' · ' + info.academicYear + ' ' + info.termName, landscape: false, body: '<div class="rpt">' + KB.md.render(md) + '</div>' });
      });
    }
  };

  function goalCard(g) {
    const store = S();
    const p = store.goalProgress(g);
    const info = g.term ? U.semesterInfo(Number(g.term), store.state.profile.enrollYear) : null;
    const modeLabel = g.mode === 'manual' ? '手动追踪' : '自动匹配';
    let matched = '';
    if (g.mode === 'auto') {
      matched = '<div class="goal-matches">' + (p.events.length ? p.events.slice(0, 3).map(function (e) {
        return '<button class="goal-match" data-goal-event="' + e.id + '"><i class="dot" style="background:' + store.categoryColor(e.categoryId) + '"></i><span class="truncate">' + esc(e.title) + '</span><span class="dt">' + U.fmtDate(e.date, 'ym') + '</span></button>';
      }).join('') + (p.events.length > 3 ? '<span class="small muted">… 另外 ' + (p.events.length - 3) + ' 条</span>' : '') : '<span class="small muted">还没有匹配到经历。' + (g.categoryId ? '去' + esc(store.category(g.categoryId).name) + '分类记录一条。' : '') + '</span>') + '</div>';
    } else {
      matched = '<div class="goal-matches"><span class="small muted">手动追踪：每完成一步，点「+1」记录进度。</span></div>';
    }
    return '<article class="card goal-card ' + (p.done ? 'done' : '') + '" data-goal="' + g.id + '">' +
      '<div class="goal-top"><div class="gtitle"><h3>' + esc(g.title) + '</h3>' +
      '<p>' + (info ? info.short + ' · ' + info.academicYear : '不限学期') + ' · ' + modeLabel + '</p></div>' + ring(p.pct, 54) + '</div>' +
      '<div class="goal-detail"><span class="badge ' + (p.done ? 'brand' : 'outline') + '">' + (p.done ? '已达成' : p.pct >= 60 ? '推进中' : '待加速') + '</span>' +
      '<span>' + p.current + ' / ' + p.target + '</span>' +
      (g.keyword ? '<span class="tag-pill">' + esc(g.keyword) + '</span>' : '') +
      (g.categoryId ? '<span class="cat-pill" style="--cat-color:' + store.categoryColor(g.categoryId) + '"><i class="dot"></i>' + esc(store.category(g.categoryId).name) + '</span>' : '') +
      '</div>' +
      '<div class="progress ' + (p.done ? '' : 'amber') + '"><i style="width:' + p.pct + '%"></i></div>' +
      matched +
      (g.note ? '<p class="small muted" style="border-top:1px dashed var(--line);padding-top:9px">' + esc(g.note) + '</p>' : '') +
      '<div class="goal-actions">' +
      (g.mode === 'manual' && !p.done ? '<button class="btn sm soft" data-goal-inc="' + g.id + '">+1 进度</button>' : '') +
      (g.mode === 'manual' && !p.done ? '<button class="btn sm ghost" data-goal-done="' + g.id + '">标记完成</button>' : '') +
      '<span class="spacer" style="flex:1"></span>' +
      '<button class="btn sm ghost" data-goal-edit="' + g.id + '">' + U.icon('edit', 'sm') + '编辑</button>' +
      '<button class="btn sm ghost" data-goal-del="' + g.id + '">' + U.icon('trash', 'sm') + '</button>' +
      '</div></article>';
  }
})(window.KB);

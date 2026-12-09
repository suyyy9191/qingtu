/* ============================================================
   青途 · visualizations
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;
  const S = function () { return KB.store; };
  const V = KB.views = KB.views || {};
  const esc = U.esc;

  const TABS = [
    { id: 'fishbone', label: '时间线鱼骨图', icon: 'network' },
    { id: 'matrix', label: '能力网格图', icon: 'grid' },
    { id: 'radar', label: '能力雷达图', icon: 'chart' },
    { id: 'heatmap', label: '成长热力图', icon: 'calendar' },
    { id: 'board', label: '成长仪表盘', icon: 'layers' }
  ];

  function termOptions(sel, includeAll) {
    let h = includeAll ? '<option value="all">全部学期</option>' : '';
    for (let i = 1; i <= 8; i++) {
      h += '<option value="' + i + '"' + (String(sel) === String(i) ? ' selected' : '') + '>' + U.termLabel(i) + '</option>';
    }
    return h;
  }

  V.viz = {
    state: { tab: 'fishbone', term: 'all', radarTerm: 'all', compare: true, year: 'last12' },

    render: function (params) {
      const tab = TABS.some(function (t) { return t.id === params.tab; }) ? params.tab : (S().state.settings.view.viz || 'fishbone');
      this.state.tab = tab;
      S().state.settings.view.viz = tab;
      let html = '<div class="page-intro"><div><h2>可视化</h2><p>数据已经在了，换一种方式看见它。鱼骨看脉络，网格看能力，热力图看节奏。</p></div>' +
        '<div class="actions"><a class="btn" href="#/tables">' + U.icon('table') + '回到总表</a><button class="btn primary" id="viz-new">' + U.icon('plus') + '记录经历</button></div></div>';
      html += '<div class="viz-tabs" role="tablist">' + TABS.map(function (t) {
        return '<button class="viz-tab ' + (t.id === tab ? 'on' : '') + '" data-tab="' + t.id + '">' + U.icon(t.icon, 'sm') + t.label + '</button>';
      }).join('') + '</div>';
      html += '<div id="viz-panel"></div>';
      return html;
    },

    mount: function (el) {
      const self = this;
      el.querySelector('#viz-new').addEventListener('click', function () { KB.views.events.openEditor({}); });
      U.$$('.viz-tab', el).forEach(function (b) {
        b.addEventListener('click', function () {
          const tab = b.getAttribute('data-tab');
          self.state.tab = tab;
          U.$$('.viz-tab').forEach(function (x) { x.classList.toggle('on', x === b); });
          history.replaceState(null, '', '#/viz?tab=' + tab);
          self.paint();
        });
      });
      this.paint();
    },

    paint: function () {
      const panel = document.getElementById('viz-panel');
      if (!panel) return;
      panel.innerHTML = this.panelHTML();
      this.paintTab = this.state.tab;
      this.bindPanel();
      U.bindTips();
      panel.classList.remove('fade-in'); void panel.offsetWidth; panel.classList.add('fade-in');
    },

    panelHTML: function () {
      const tab = this.state.tab;
      if (tab === 'fishbone') return this.fishboneHTML();
      if (tab === 'matrix') return this.matrixHTML();
      if (tab === 'radar') return this.radarHTML();
      if (tab === 'heatmap') return this.heatmapHTML();
      return this.boardHTML();
    },

    bindPanel: function () {
      const self = this;
      const panel = document.getElementById('viz-panel');
      const newBtn = panel.querySelector('#viz-new-inline');
      if (newBtn) newBtn.addEventListener('click', function () { KB.views.events.openEditor({}); });
      U.$$('[data-png]', panel).forEach(function (b) {
        b.addEventListener('click', function () {
          const svg = panel.querySelector('svg.chart-svg, svg.radar-svg, svg.donut-svg');
          if (!svg) return;
          KB.export.svgToPng(svg, '青途_' + b.getAttribute('data-png') + '_' + U.todayISO().replace(/-/g, '') + '.png', 2).then(function () { U.toast('高清图片已生成'); }).catch(function (e) { U.toast(e.message || '图片导出失败', 'error'); });
        });
      });
      const termSel = panel.querySelector('#viz-term');
      if (termSel) termSel.addEventListener('change', function () {
        self.state.term = this.value;
        self.paint();
      });
      const radarTerm = panel.querySelector('#radar-term');
      if (radarTerm) radarTerm.addEventListener('change', function () { self.state.radarTerm = this.value; self.paint(); });
      const cmp = panel.querySelector('#radar-compare');
      if (cmp) cmp.addEventListener('click', function () { self.state.compare = !self.state.compare; self.paint(); });
      const yearSel = panel.querySelector('#heat-year');
      if (yearSel) yearSel.addEventListener('change', function () { self.state.year = this.value; self.paint(); });
      const csv = panel.querySelector('#heat-csv');
      if (csv) csv.addEventListener('click', function () { self.exportHeatCSV(); });
      const mx = panel.querySelector('#matrix-xlsx');
      if (mx) mx.addEventListener('click', function () { self.exportMatrix(); });
      U.$$('.matrix td[data-ability]', panel).forEach(function (td) {
        if (td.classList.contains('empty-cell')) return;
        td.addEventListener('click', function () {
          const ability = td.getAttribute('data-ability');
          const term = Number(td.getAttribute('data-term'));
          const list = S().activeEvents().filter(function (e) {
            return S().eventTerm(e) === term && (S().eventWeight(e)[ability] || 0) > .05;
          }).sort(U.byDateDesc);
          const modal = U.modal({
            title: KB.abilityName(ability) + ' · ' + U.termLabel(term),
            subtitle: list.length + ' 条经历贡献了这个格子的能力值',
            body: '<div class="stack">' + (list.length ? list.map(function (e) {
              const c = S().category(e.categoryId);
              return '<button class="link-item" data-event="' + e.id + '" style="--cat-color:' + c.color + '"><i class="dot"></i><span style="flex:1">' + esc(e.title) + '</span><span class="rel">' + U.fmtDate(e.date, 'ym') + '</span></button>';
            }).join('') : '<div class="empty"><p>这个格子还没有经历。</p></div>') + '</div>',
            footer: '<button class="btn" data-close>关闭</button>'
          });
        });
      });
    },

    filteredEvents: function () {
      if (this.state.term === 'all') return S().activeEvents();
      return S().termEvents(Number(this.state.term));
    },

    /* ---------------- fishbone ---------------- */
    fishboneHTML: function () {
      const events = this.filteredEvents();
      const counts = U.groupBy(events, function (e) { return e.categoryId; });
      const legend = S().state.categories.map(function (c) {
        return '<span class="legend-item"><i class="legend-swatch" style="--c:' + c.color + '"></i>' + esc(c.name) + ' ' + ((counts[c.id] || []).length) + '</span>';
      }).join('');
      return '<div class="viz-panel"><div class="card chart-card">' +
        '<div class="chart-head"><div><h3>时间线鱼骨图</h3><p>以学期为主轴，八类经历为分支；节点越大，奖项级别越高，金色圆环代表高光经历。</p></div>' +
        '<div class="chart-tools"><select class="select mini" id="viz-term" style="width:130px">' + termOptions(this.state.term, true) + '</select>' +
        '<button class="btn sm" data-png="时间线鱼骨图">' + U.icon('download', 'sm') + '导出 PNG</button></div></div>' +
        '<div class="chart-body">' + KB.charts.fishbone({ events: events }) + '</div>' +
        '<div class="chart-legend">' + legend + '</div>' +
        '<div class="chart-note">' + U.icon('info', 'sm') + '悬停节点查看详情，点击可直接打开经历；共 ' + events.length + ' 条记录。</div>' +
        '</div></div>';
    },

    /* ---------------- matrix ---------------- */
    matrixHTML: function () {
      const store = S();
      const dims = KB.store.ABILITY_DIMS;
      const terms = [1, 2, 3, 4, 5, 6, 7, 8];
      const termTotals = {}, dimTotals = {};
      dims.forEach(function (d) { dimTotals[d.key] = 0; });
      terms.forEach(function (term) {
        let total = 0;
        store.activeEvents().forEach(function (e) {
          if (store.eventTerm(e) !== term) return;
          const w = store.eventWeight(e);
          dims.forEach(function (d) { total += w[d.key] || 0; dimTotals[d.key] += w[d.key] || 0; });
        });
        termTotals[term] = total;
      });
      const bestTerm = terms.slice().sort(function (a, b) { return termTotals[b] - termTotals[a]; })[0];
      const bestDim = dims.slice().sort(function (a, b) { return dimTotals[b.key] - dimTotals[a.key]; })[0];
      const cur = store.currentTerm();
      const emptyNow = dims.filter(function (d) {
        return !store.activeEvents().some(function (e) { return store.eventTerm(e) === cur && (store.eventWeight(e)[d.key] || 0) > .05; });
      });
      return '<div class="viz-panel"><div class="card chart-card">' +
        '<div class="chart-head"><div><h3>能力网格图</h3><p>横轴是学期，纵轴是能力维度。颜色越深，说明该学期在这个维度上的投入越集中。</p></div>' +
        '<div class="chart-tools"><button class="btn sm" id="matrix-xlsx">' + U.icon('table', 'sm') + '导出矩阵</button></div></div>' +
        '<div class="chart-body" style="padding-top:16px">' + KB.charts.matrix({}) + '</div>' +
        '<div class="chart-note">' + U.icon('info', 'sm') + '能力值由分类、关键词、奖项级别与手动标签共同推断，仅用于自我盘点，不作为绝对评价。</div>' +
        '</div>' +
        '<div class="grid g3" style="margin-top:14px">' +
        '<div class="card pad"><p class="eyebrow">投入峰值</p><h3 style="font-size:19px;margin-top:8px">' + U.termLabel(bestTerm) + '</h3><p class="small muted" style="margin-top:5px">这个学期累计产生 ' + Math.round(termTotals[bestTerm]) + ' 个能力权重单位，是你四年里最密集的一段成长期。</p></div>' +
        '<div class="card pad"><p class="eyebrow">最强维度</p><h3 style="font-size:19px;margin-top:8px">' + bestDim.name + '</h3><p class="small muted" style="margin-top:5px">' + Math.round(dimTotals[bestDim.key]) + ' 个权重单位。' + bestDim.desc + '。</p></div>' +
        '<div class="card pad"><p class="eyebrow">本学期空白</p><h3 style="font-size:19px;margin-top:8px">' + (emptyNow.length ? emptyNow.map(function (d) { return d.name; }).join('、') : '没有明显空白') + '</h3><p class="small muted" style="margin-top:5px">' + (emptyNow.length ? '这些维度在本学期还没有新经历支撑，可以考虑用一个小项目或一次分享补齐。' : '五个维度都有新记录，保持均衡。') + '</p></div>' +
        '</div></div>';
    },

    matrixRows: function () {
      const store = S();
      const dims = KB.store.ABILITY_DIMS;
      const cols = dims.map(function (d) { return d.name; });
      const rows = [1, 2, 3, 4, 5, 6, 7, 8].map(function (term) {
        return [U.termLabel(term)].concat(dims.map(function (d) {
          const n = store.activeEvents().filter(function (e) {
            return store.eventTerm(e) === term && (store.eventWeight(e)[d.key] || 0) > .05;
          }).length;
          return n || '';
        }));
      });
      return { cols: ['学期'].concat(cols), rows: rows };
    },

    exportMatrix: function () {
      const m = this.matrixRows();
      KB.export.xlsx([{ name: '能力网格', columns: m.cols.map(function (c) { return { label: c, width: 14 }; }), rows: m.rows }], '青途_能力网格_' + U.todayISO().replace(/-/g, '') + '.xlsx');
      U.toast('能力矩阵已导出');
    },

    /* ---------------- radar ---------------- */
    radarHTML: function () {
      const store = S();
      const term = this.state.radarTerm;
      const events = term === 'all' ? store.activeEvents() : store.termEvents(Number(term));
      const scores = store.abilityScores(events);
      const dims = KB.store.ABILITY_DIMS;
      const sorted = dims.slice().sort(function (a, b) { return scores[b.key] - scores[a.key]; });
      const top = sorted[0], low = sorted[sorted.length - 1];
      const canCompare = term !== 'all' && Number(term) > 1;
      const prevEvents = canCompare ? store.termEvents(Number(term) - 1) : null;
      const compareVals = prevEvents ? store.abilityScores(prevEvents) : null;
      const active = events.length;
      const list = dims.map(function (d) {
        return '<div class="ability-row"><span class="row" style="gap:6px"><i class="dot" style="background:' + (d.key === top.key ? 'var(--brand)' : 'var(--line-2)') + '"></i>' + d.name + '</span>' +
          '<span class="bar"><i style="width:' + scores[d.key] + '%"></i></span><b>' + scores[d.key] + '</b></div>';
      }).join('');
      const evidence = events.filter(function (e) { return (store.eventWeight(e)[top.key] || 0) > .05; })
        .sort(function (a, b) { return (store.eventWeight(b)[top.key] || 0) - (store.eventWeight(a)[top.key] || 0); })
        .slice(0, 3);
      return '<div class="viz-panel"><div class="grid g2" style="gap:14px">' +
        '<div class="card chart-card"><div class="chart-head"><div><h3>能力雷达图</h3><p>基于 ' + active + ' 条经历推断的相对能力画像</p></div>' +
        '<div class="chart-tools"><select class="select mini" id="radar-term" style="width:132px">' + termOptions(term, true) + '</select>' +
        '<button class="btn sm ' + (this.state.compare && compareVals ? 'soft' : '') + '" id="radar-compare" ' + (!canCompare ? 'disabled title="选择具体学期后可对比"' : '') + '>对比上一学期</button></div></div>' +
        '<div class="radar-wrap">' + KB.charts.radar({ values: scores, dims: dims, compare: this.state.compare && compareVals ? { label: U.termLabel(Number(term) - 1), values: compareVals } : null }) + '</div>' +
        '<div class="chart-legend" style="justify-content:center">' + (compareVals && this.state.compare ? '<span class="legend-item"><i class="legend-swatch" style="--c:var(--amber)"></i>' + U.termLabel(Number(term) - 1) + '</span>' : '') + '<span class="legend-item"><i class="legend-swatch" style="--c:var(--brand)"></i>' + (term === 'all' ? '全部经历' : U.termLabel(Number(term))) + '</span></div>' +
        '<div style="padding:0 22px 18px;display:flex;gap:10px;align-items:center;justify-content:center"><button class="btn sm" data-png="能力雷达图">' + U.icon('download', 'sm') + '导出 PNG</button></div></div>' +
        '<div class="card"><div class="card-hd"><div><h3>分数拆解</h3><p>每个维度由哪些经历支撑</p></div></div><div class="card-bd" style="padding-top:14px"><div class="ability-list" style="padding:0">' + list + '</div>' +
        '<div class="divider"></div><div class="callout">' + U.icon('info') + '<span><b>' + top.name + '</b> 是你的相对优势（' + scores[top.key] + ' 分），<b>' + low.name + '</b> 相对偏弱（' + scores[low.key] + ' 分）。' +
        (low.key === 'communicate' ? '可以多争取答辩、宣讲与培训机会。' : low.key === 'organize' ? '可以主动牵头一次小型项目或活动。' : low.key === 'research' ? '可以从复现一篇论文或加入实验室开始。' : low.key === 'practice' ? '建议补充一段实习或真实交付场景。' : '建议围绕一个主工具做深，完成完整项目闭环。') + '</span></div>' +
        (evidence.length ? '<div class="divider"></div><p class="eyebrow" style="margin-bottom:8px">支撑「' + top.name + '」的经历</p><div class="link-list">' + evidence.map(function (e) {
          const c = store.category(e.categoryId);
          return '<button class="link-item" data-event="' + e.id + '" style="--cat-color:' + c.color + '"><i class="dot"></i><span>' + esc(e.title) + '</span><span class="rel">' + U.fmtDate(e.date, 'ym') + '</span></button>';
        }).join('') + '</div>' : '') +
        '</div></div>' +
        '</div></div>';
    },

    /* ---------------- heatmap ---------------- */
    heatRange: function () {
      const store = S();
      const enroll = store.state.profile.enrollYear;
      if (this.state.year === 'last12') {
        const start = new Date(); start.setFullYear(start.getFullYear() - 1); start.setDate(start.getDate() + 1);
        return { start: start.toISOString().slice(0, 10), end: U.todayISO(), label: '近 12 个月' };
      }
      const ay = Number(this.state.year) || enroll;
      const start = ay + '-09-01';
      const endDate = Math.min(new Date(ay + 1, 7, 31).getTime(), Date.now());
      return { start: start, end: new Date(endDate).toISOString().slice(0, 10), label: ay + '-' + (ay + 1) + ' 学年' };
    },

    heatmapHTML: function () {
      const range = this.heatRange();
      const enroll = S().state.profile.enrollYear;
      const startD = U.parseDate(range.start), endD = U.parseDate(range.end);
      const months = [];
      const cur = new Date(startD.getFullYear(), startD.getMonth(), 1);
      while (cur <= endD) {
        const key = cur.getFullYear() + '-' + U.pad(cur.getMonth() + 1);
        const count = S().activeEvents().filter(function (e) { return e.date >= range.start && e.date <= range.end && e.date.slice(0, 7) === key; }).length;
        months.push({ key: key, label: (cur.getMonth() + 1) + '月', count: count, year: cur.getFullYear() });
        cur.setMonth(cur.getMonth() + 1);
      }
      const maxMonth = Math.max.apply(null, months.map(function (m) { return m.count; }).concat([1]));
      const total = months.reduce(function (a, b) { return a + b.count; }, 0);
      const bestMonth = months.slice().sort(function (a, b) { return b.count - a.count; })[0];
      let opts = '<option value="last12"' + (this.state.year === 'last12' ? ' selected' : '') + '>近 12 个月</option>';
      for (let i = 0; i < 4; i++) {
        const ay = enroll + i;
        opts += '<option value="' + ay + '"' + (String(this.state.year) === String(ay) ? ' selected' : '') + '>' + ay + '-' + (ay + 1) + ' 学年</option>';
      }
      return '<div class="viz-panel"><div class="card chart-card">' +
        '<div class="chart-head"><div><h3>成长热力图</h3><p>' + range.label + ' · 每一个小格代表一天，颜色越深记录越密集。</p></div>' +
        '<div class="chart-tools"><select class="select mini" id="heat-year" style="width:150px">' + opts + '</select><button class="btn sm" id="heat-csv">' + U.icon('download', 'sm') + '导出数据</button></div></div>' +
        '<div class="heatmap-wrap">' + KB.charts.heatmap({ start: range.start, end: range.end }) + '</div></div>' +
        '<div class="card"><div class="card-hd"><div><h3>月度节奏</h3><p>' + range.label + ' · 共 ' + total + ' 条记录，平均每月 ' + (total / Math.max(1, months.length)).toFixed(1) + ' 条</p></div>' +
        (bestMonth && bestMonth.count ? '<span class="badge amber">最高产 · ' + bestMonth.year + ' 年 ' + bestMonth.label + '（' + bestMonth.count + ' 条）</span>' : '') + '</div>' +
        '<div class="chart-body" style="padding-top:18px"><div class="vbars" style="height:150px">' + months.map(function (m) {
          return '<div class="vbar" title="' + m.year + ' 年 ' + m.label + ' · ' + m.count + ' 条"><b>' + (m.count || '') + '</b><i style="height:' + Math.max(2, Math.round(m.count / maxMonth * 100)) + '%;' + (m.count ? '' : 'background:var(--surface-3)') + '"></i><span>' + m.label + '</span></div>';
        }).join('') + '</div></div></div></div>';
    },

    exportHeatCSV: function () {
      const range = this.heatRange();
      const counts = {};
      S().activeEvents().forEach(function (e) {
        if (e.date < range.start || e.date > range.end) return;
        counts[e.date.slice(0, 10)] = (counts[e.date.slice(0, 10)] || 0) + 1;
      });
      const rows = Object.keys(counts).sort().map(function (d) {
        const evs = S().activeEvents().filter(function (e) { return e.date.slice(0, 10) === d; });
        return [d, counts[d], evs.map(function (e) { return e.title; }).join('；')];
      });
      KB.export.csv([{ label: '日期' }, { label: '记录数' }, { label: '事件' }], rows, '青途_成长热力数据_' + U.todayISO().replace(/-/g, '') + '.csv');
      U.toast('热力图数据已导出');
    },

    /* ---------------- board ---------------- */
    boardHTML: function () {
      const store = S();
      const st = store.stats();
      const dims = KB.store.ABILITY_DIMS;
      const scores = store.abilityScores();
      const terms = [1, 2, 3, 4, 5, 6, 7, 8];
      const maxTerm = Math.max.apply(null, terms.map(function (t) { return st.byTerm[t] || 0; }).concat([1]));
      const catItems = store.state.categories.map(function (c) {
        return { label: c.name, value: st.byCat[c.id] || 0, color: c.color };
      }).filter(function (x) { return x.value > 0; });
      const levelItems = Object.keys(st.byLevel).map(function (k) {
        return { label: k, value: st.byLevel[k], rank: U.levelRank(k) };
      }).sort(function (a, b) { return b.rank - a.rank; }).slice(0, 6);
      const maxLevel = Math.max.apply(null, levelItems.map(function (l) { return l.value; }).concat([1]));
      const tags = st.topTags.slice(0, 10);

      let html = '<div class="viz-panel">';
      html += '<div class="card"><div class="card-hd"><div><h3>成长仪表盘</h3><p>把四年的记录压缩成一张数据看板</p></div><span class="badge outline">' + (S().state.profile.enrollYear) + ' 级 · ' + U.termLabel(st.currentTerm) + '</span></div>' +
        '<div class="board-grid">' +
        '<div class="board-stat"><span>经历总数</span><b>' + st.total + '</b><small>其中高光 ' + U.sum(store.activeEvents(), function (e) { return e.favorite ? 1 : 0; }) + ' 条</small></div>' +
        '<div class="board-stat"><span>省级以上成果</span><b>' + st.highAwards + '</b><small>竞赛 ' + st.competitions + ' 项 / 荣誉 ' + st.honors + ' 项</small></div>' +
        '<div class="board-stat"><span>知识关联</span><b>' + st.links + '</b><small>' + st.attachments + ' 个附件被挂载</small></div>' +
        '<div class="board-stat"><span>能力综合</span><b>' + Math.round(U.sum(dims, function (d) { return scores[d.key]; }) / dims.length) + '</b><small>优势：' + dims.slice().sort(function (a, b) { return scores[b.key] - scores[a.key]; })[0].name + '</small></div>' +
        '<div class="board-stat"><span>标签数量</span><b>' + st.tagsUsed + '</b><small>标签库共 ' + store.state.tags.length + ' 个</small></div>' +
        '<div class="board-stat"><span>目标达成</span><b>' + st.goalsDone + '/' + st.goals + '</b><small>' + (st.goals ? Math.round(st.goalsDone / st.goals * 100) + '% 完成率' : '去设定目标') + '</small></div>' +
        '</div></div>';

      html += '<div class="grid g2" style="margin-top:14px;align-items:stretch">';
      html += '<div class="card"><div class="card-hd"><div><h3>分类构成</h3><p>八类经历的体量分布</p></div></div><div class="chart-body" style="display:flex;align-items:center;gap:18px;flex-wrap:wrap">' +
        KB.charts.donut({ items: catItems, label: '经历', size: 190 }) +
        '<div class="graph-legend" style="flex:1;min-width:150px">' + catItems.map(function (i) {
          return '<span class="legend-item" style="width:48%"><i class="legend-swatch" style="--c:' + i.color + '"></i>' + esc(i.label) + ' <b style="margin-left:auto;color:var(--ink-2)">' + i.value + '</b></span>';
        }).join('') + '</div></div></div>';

      html += '<div class="card"><div class="card-hd"><div><h3>学期节奏</h3><p>每个学期的记录密度</p></div></div><div class="chart-body">' +
        '<div class="vbars">' + terms.map(function (t) {
          const val = st.byTerm[t] || 0;
          return '<div class="vbar" title="' + U.termLabel(t) + ' · ' + val + ' 条"><b>' + (val || '') + '</b><i style="height:' + Math.round(val / maxTerm * 100) + '%;' + (val === 0 ? 'background:var(--surface-3)' : '') + '"></i><span>' + U.TERM_SHORT[t - 1] + '</span></div>';
        }).join('') + '</div></div></div>';
      html += '</div>';

      html += '<div class="grid g2" style="margin-top:14px">';
      html += '<div class="card"><div class="card-hd"><div><h3>获奖层级</h3><p>竞赛与荣誉的含金量分布</p></div></div><div class="level-bars" style="padding-top:14px">' +
        (levelItems.length ? levelItems.map(function (l) {
          return '<div class="level-bar"><span class="truncate" title="' + esc(l.label) + '">' + esc(l.label) + '</span><span class="bar"><i style="width:' + Math.round(l.value / maxLevel * 100) + '%;background:' + (l.rank >= 5 ? '#dd7a34' : l.rank >= 4 ? '#bd9322' : '#4a76c9') + '"></i></span><b>' + l.value + '</b></div>';
        }).join('') : '<div class="empty" style="padding:20px"><p>还没有竞赛或荣誉记录。</p></div>') + '</div></div>';

      html += '<div class="card"><div class="card-hd"><div><h3>高频标签</h3><p>你的经历围绕哪些关键词展开</p></div></div><div class="card-bd"><div class="tag-cloud">' +
        (tags.length ? tags.map(function (x) {
          const size = 11 + Math.min(4, x.count) * 1.2;
          return '<a class="tag-pill clickable" style="font-size:' + size + 'px;padding:4px 9px" href="#/events?tag=' + x.tag.id + '">' + esc(x.tag.name) + ' <span style="color:var(--faint)">' + x.count + '</span></a>';
        }).join('') : '<span class="muted small">还没有标签。</span>') + '</div></div></div>';
      html += '</div>';

      html += '<div class="callout" style="margin-top:14px">' + U.icon('spark') + '<span>这张看板会随着每一条记录自动更新。想更深入了解某个维度，可回到「能力网格」或让 AI 生成一份学期复盘。</span></div>';
      html += '</div>';
      return html;
    }
  };
})(window.KB);

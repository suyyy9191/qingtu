/* ============================================================
   青途 · dashboard
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;
  const S = function () { return KB.store; };
  const V = KB.views = KB.views || {};

  function greeting() {
    const h = new Date().getHours();
    if (h < 6) return '夜深了';
    if (h < 9) return '早上好';
    if (h < 12) return '上午好';
    if (h < 14) return '中午好';
    if (h < 18) return '下午好';
    return '晚上好';
  }
  function ring(pct, size, color) {
    const r = (size - 8) / 2, c = 2 * Math.PI * r;
    const val = Math.round(c * U.clamp(pct, 0, 100) / 100);
    return '<div class="ring" style="width:' + size + 'px;height:' + size + 'px">' +
      '<svg width="' + size + '" height="' + size + '"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--surface-3)" stroke-width="5"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + (color || 'var(--brand)') + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + val + ' ' + c + '"/></svg>' +
      '<span class="ring-val" style="font-size:' + (size > 60 ? 17 : 12) + 'px">' + pct + '<small>%</small></span></div>';
  }

  V.dashboard = {
    render: function () {
      const store = S();
      const st = store.stats();
      const p = store.state.profile;
      const cur = store.currentTerm();
      const info = U.semesterInfo(cur, p.enrollYear);
      const scores = store.abilityScores();
      const dims = KB.store.ABILITY_DIMS;
      const sortedDims = dims.slice().sort(function (a, b) { return scores[b.key] - scores[a.key]; });
      const topDim = sortedDims[0], lowDim = sortedDims[sortedDims.length - 1];
      const avg = Math.round(U.sum(dims, function (d) { return scores[d.key]; }) / dims.length);
      const recent = store.events({}).slice(0, 6);
      const monthsLeft = Math.max(0, U.monthsBetween(U.todayISO(), (p.gradYear || p.enrollYear + 4) + '-06-30'));
      const yearStart = U.semesterInfo(cur, p.enrollYear).academicYear.split('-')[0] + '-09-01';
      const curYearEvents = store.activeEvents().filter(function (e) { return e.date >= yearStart; });
      const yearLabel = U.semesterInfo(cur, p.enrollYear).academicYear + ' 学年';
      const goals = store.state.goals.slice().sort(function (a, b) {
        const da = store.goalProgress(a).done ? 1 : 0, db = store.goalProgress(b).done ? 1 : 0;
        if (da !== db) return da - db;
        return (Number(b.term) === cur ? 1 : 0) - (Number(a.term) === cur ? 1 : 0);
      }).slice(0, 3);
      const levelStats = Object.keys(st.byLevel).map(function (k) { return { label: k, value: st.byLevel[k] }; })
        .sort(function (a, b) { return U.levelRank(b.label) - U.levelRank(a.label); });
      const maxTerm = Math.max.apply(null, Object.keys(st.byTerm).map(function (k) { return st.byTerm[k]; }).concat([1]));
      const heatStart = new Date(); heatStart.setFullYear(heatStart.getFullYear() - 1); heatStart.setDate(heatStart.getDate() + 1);
      const heatStartISO = heatStart.toISOString().slice(0, 10);
      const mainCategory = store.state.categories.slice().sort(function (a, b) { return (st.byCat[b.id] || 0) - (st.byCat[a.id] || 0); })[0];

      const goalDone = st.goalsDone;
      const goalTotal = st.goals || 1;

      let html = '';
      /* hero */
      html += '<section class="hero">' +
        '<div class="hero-copy">' +
        '<p class="eyebrow">' + info.academicYear + ' · ' + info.short + ' · 第 ' + cur + ' 学期</p>' +
        '<h2 class="hero-title">' + greeting() + '，' + U.esc(p.name) + '<em>。</em></h2>' +
        '<p class="hero-sub">你在这里留下了 <b>' + st.total + '</b> 段经历、<b>' + Object.keys(st.byCat).filter(function (k) { return st.byCat[k] > 0; }).length + '</b> 类成长与 <b>' + st.links + '</b> 条关联。' +
        (monthsLeft > 0 ? '距离毕业还有 <b>' + monthsLeft + '</b> 个月，把剩下的故事写完整。' : '大学的故事已经写完，接下来是被讲述的时候。') + '</p>' +
        '<div class="hero-actions">' +
        '<button class="btn light" data-new-event>' + U.icon('plus') + '记录一段经历</button>' +
        '<a class="btn" href="#/viz">' + U.icon('chart') + '查看成长图谱</a>' +
        '<a class="btn" href="#/assistant?tab=summary">' + U.icon('spark') + '生成学期总结</a>' +
        '</div></div>' +
        '<div class="hero-side">' +
        '<div class="hero-stat"><b>' + st.total + '</b><span>经历总数</span></div>' +
        '<div class="hero-stat"><b>' + st.highAwards + '</b><span>省级以上成果</span></div>' +
        '<div class="hero-stat"><b>' + avg + '<small>分</small></b><span>能力综合</span></div>' +
        '</div></section>';

      /* kpi */
      html += '<div class="kpi-row">';
      html += '<div class="card kpi"><div class="kpi-top"><span class="kpi-label">经历总数</span><span class="kpi-ic">' + U.icon('book') + '</span></div>' +
        '<div class="kpi-num">' + st.total + '<small>条</small></div>' +
        '<div class="kpi-foot"><span><span class="delta">+' + st.thisTerm + '</span> 本学期新增</span>' +
        '<span class="spark">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (t) {
          const v = st.byTerm[t] || 0;
          return '<i style="height:' + Math.max(12, Math.round(v / maxTerm * 100)) + '%"></i>';
        }).join('') + '</span></div></div>';
      html += '<div class="card kpi"><div class="kpi-top"><span class="kpi-label">竞赛成果</span><span class="kpi-ic">' + U.icon('award') + '</span></div>' +
        '<div class="kpi-num">' + st.competitions + '<small>项</small></div>' +
        '<div class="kpi-foot"><span>省级以上 <b style="color:var(--ink-2)">' + st.highAwards + '</b> 项</span><span class="muted">' + (st.competitions ? Math.round(st.highAwards / st.competitions * 100) + '% 高质量' : '待积累') + '</span></div></div>';
      html += '<div class="card kpi"><div class="kpi-top"><span class="kpi-label">能力画像</span><span class="kpi-ic">' + U.icon('chart') + '</span></div>' +
        '<div class="kpi-num">' + avg + '<small>/ 100</small></div>' +
        '<div class="kpi-foot"><span>优势：' + topDim.name + '</span><span class="delta">' + scores[topDim.key] + ' 分</span></div></div>';
      html += '<div class="card kpi"><div class="kpi-top"><span class="kpi-label">目标达成</span><span class="kpi-ic">' + U.icon('target') + '</span></div>' +
        '<div class="kpi-num">' + goalDone + '<small>/ ' + st.goals + '</small></div>' +
        '<div class="kpi-foot"><span>' + (st.goals ? Math.round(goalDone / goalTotal * 100) + '% 完成率' : '尚未设置目标') + '</span><a href="#/goals" style="color:var(--brand);font-size:11px">管理目标 →</a></div></div>';
      html += '</div>';

      /* main grid */
      html += '<div class="dash-grid">';
      html += '<div class="dash-col">';
      /* recent */
      html += '<div class="card"><div class="card-hd"><div><h3>最近发生</h3><p>按时间倒序，最近 6 段经历</p></div><a class="btn ghost sm" href="#/events">全部经历 ' + U.icon('arrow-r') + '</a></div><div class="card-bd"><div class="timeline-mini">';
      if (!recent.length) {
        html += '<div class="empty"><div class="em-ic">' + U.icon('book') + '</div><h3>还没有经历</h3><p>从第一段课程、第一场比赛开始记录。</p><button class="btn primary" data-new-event>记录第一段经历</button></div>';
      } else {
        recent.forEach(function (e) {
          const cat = store.category(e.categoryId);
          const d = U.parseDateParts(e.date);
          html += '<div class="tl-item" data-event="' + e.id + '" style="cursor:pointer">' +
            '<div class="tl-date"><b>' + U.pad(d.m) + '.' + U.pad(d.d) + '</b>' + d.y + '</div>' +
            '<div class="tl-node" style="--cat-color:' + (cat ? cat.color : 'var(--brand)') + '"></div>' +
            '<div class="tl-body"><h4>' + U.esc(e.title) + '</h4>' +
            '<p>' + U.esc(cat ? cat.name : '') + (e.fields.level ? ' · ' + U.esc(e.fields.level) : '') + (e.summary ? ' · ' + U.esc(KB.md.plain(e.summary)).slice(0, 56) : '') + '</p>' +
            '<div class="tl-tags">' + store.tagNames(e).slice(0, 3).map(function (t) { return '<span class="tag-pill">' + U.esc(t) + '</span>'; }).join('') +
            ((e.links || []).length ? '<span class="tag-pill" style="background:transparent">' + U.icon('link', 'sm') + (e.links || []).length + '</span>' : '') + '</div></div></div>';
        });
      }
      html += '</div></div></div>';

      /* category */
      html += '<div class="card"><div class="card-hd"><div><h3>成长分布</h3><p>' + yearLabel + ' · ' + curYearEvents.length + ' 条记录</p></div><a class="btn ghost sm" href="#/tables">查看总表 ' + U.icon('arrow-r') + '</a></div><div class="card-bd">' +
        '<div class="cat-bars">';
      const catMax = Math.max.apply(null, Object.keys(st.byCat).map(function (k) { return st.byCat[k]; }).concat([1]));
      store.state.categories.forEach(function (c) {
        const n = st.byCat[c.id] || 0;
        html += '<a class="cat-bar" href="#/events?cat=' + c.id + '"><span class="cat-bar-name" style="--cat-color:' + c.color + '"><i class="dot"></i>' + U.esc(c.name) + '</span>' +
          '<span class="cat-bar-track"><i class="cat-bar-fill" style="--cat-color:' + c.color + ';width:' + Math.round(n / catMax * 100) + '%"></i></span>' +
          '<span class="cat-bar-num">' + n + '</span></a>';
      });
      html += '</div>';
      if (levelStats.length) {
        html += '<div class="divider"></div><div class="row" style="justify-content:space-between;margin-bottom:8px"><span class="small muted">获奖等级分布</span><span class="small muted">' + levelStats.length + ' 个层级</span></div><div class="row wrap" style="gap:6px">';
        levelStats.slice(0, 6).forEach(function (l) {
          html += '<span class="badge ' + (U.levelClass(l.label) === 'lv-national' ? 'amber' : 'outline') + '">' + U.esc(l.label) + ' · ' + l.value + '</span>';
        });
        html += '</div>';
      }
      html += '</div></div>';
      html += '</div>';

      /* right col */
      html += '<div class="dash-col">';
      html += '<div class="card"><div class="card-hd"><div><h3>能力雷达</h3><p>五维能力的相对画像</p></div><a class="btn ghost sm" href="#/viz?tab=radar">详情 →</a></div>' +
        '<div class="radar-wrap">' + KB.charts.radar({ values: scores, dims: dims }) + '</div>' +
        '<div class="card-bd" style="padding-top:0"><div class="row" style="justify-content:space-between;gap:8px">' +
        '<span class="badge brand">优势 · ' + topDim.name + '</span><span class="badge outline">待补 · ' + lowDim.name + '</span></div></div></div>';

      html += '<div class="card"><div class="card-hd"><div><h3>目标进度</h3><p>' + (goalDone + ' / ' + st.goals + ' 已达成') + '</p></div><a class="btn ghost sm" href="#/goals">管理 →</a></div><div class="card-bd">';
      if (!goals.length) {
        html += '<div class="empty" style="padding:22px"><p>还没有目标。设定一个，让成长有方向。</p><a class="btn soft sm" href="#/goals">新建目标</a></div>';
      } else {
        html += '<div class="goal-mini">';
        goals.forEach(function (g) {
          const pr = store.goalProgress(g);
          html += '<div class="goal-mini-item"><div class="goal-mini-top"><b>' + U.esc(g.title) + '</b><span>' + pr.current + '/' + pr.target + '</span></div>' +
            '<div class="progress ' + (pr.done ? '' : 'amber') + '"><i style="width:' + pr.pct + '%"></i></div></div>';
        });
        html += '</div>';
      }
      html += '</div></div>';

      html += '<div class="card"><div class="card-hd"><div><h3>快速开始</h3></div></div><div class="card-bd"><div class="quick-grid">' +
        '<button class="quick-btn" data-new-event><span class="qic">' + U.icon('plus') + '</span><span><b>记录经历</b><small>课程 / 竞赛 / 实习</small></span></button>' +
        '<a class="quick-btn" href="#/tables?export=1"><span class="qic">' + U.icon('download') + '</span><span><b>场景导出</b><small>综测 / 简历 / 评优</small></span></a>' +
        '<a class="quick-btn" href="#/assistant?tab=polish"><span class="qic">' + U.icon('wand') + '</span><span><b>经历润色</b><small>STAR 法则改写</small></span></a>' +
        '<a class="quick-btn" href="#/graph"><span class="qic">' + U.icon('network') + '</span><span><b>关系网络</b><small>看见经历之间的连接</small></span></a>' +
        '</div></div></div>';
      html += '</div></div>';

      /* heatmap + insights */
      html += '<div class="dash-grid heat-row">';
      html += '<div class="card"><div class="card-hd"><div><h3>成长热力图</h3><p>近 12 个月 · 记录频率与成果密度</p></div><a class="btn ghost sm" href="#/viz?tab=heatmap">放大 →</a></div>' +
        '<div class="heatmap-wrap" style="padding-top:8px">' + KB.charts.heatmap({ start: heatStartISO, end: U.todayISO() }) + '</div></div>';

      html += '<div class="card"><div class="card-hd"><div><h3>值得注意</h3><p>基于当前数据的三个观察</p></div></div><div class="card-bd"><div class="insight">';
      const insights = [];
      insights.push({ icon: 'chart', text: '你的主战场是 <b>' + (mainCategory ? mainCategory.name : '—') + '</b>，共 ' + (mainCategory ? st.byCat[mainCategory.id] : 0) + ' 条记录，占全部的 ' + (mainCategory ? Math.round(st.byCat[mainCategory.id] / Math.max(1, st.total) * 100) : 0) + '%。注意别让单一分类挤占其他维度。' });
      const miss = store.state.categories.filter(function (c) { return !st.byCat[c.id]; }).map(function (c) { return c.name; });
      if (miss.length) insights.push({ icon: 'info', text: '「' + miss.slice(0, 2).join('、') + '」还没有任何记录。空白会削弱成长故事的完整性。' });
      const curGoals = store.state.goals.filter(function (g) { return Number(g.term) === cur; });
      const pending = curGoals.filter(function (g) { return !store.goalProgress(g).done; });
      if (pending.length) insights.push({ icon: 'target', text: '本学期还有 ' + pending.length + ' 个目标在推进，最近的是「' + pending[0].title + '」。' });
      else if (curGoals.length) insights.push({ icon: 'check', text: '本学期的 ' + curGoals.length + ' 个目标全部达成，保持这个节奏。' });
      insights.push({ icon: 'spark', text: '能力最长板是 <b>' + topDim.name + '</b>（' + scores[topDim.key] + ' 分），短板是 <b>' + lowDim.name + '</b>。用一次具体行动补齐它，比收藏十篇攻略有用。' });
      insights.slice(0, 3).forEach(function (it) {
        html += '<div class="insight-item">' + U.icon(it.icon) + '<span>' + it.text + '</span></div>';
      });
      html += '</div><div class="divider"></div><div class="row" style="justify-content:space-between"><span class="small muted">让 AI 帮你读一遍</span><a class="btn soft sm" href="#/assistant?tab=summary">生成复盘 ' + U.icon('arrow-r') + '</a></div></div></div>';
      html += '</div>';

      return html;
    },

    mount: function (el) {
      U.$$('[data-new-event]', el).forEach(function (b) {
        b.addEventListener('click', function () { KB.views.events.openEditor({}); });
      });
      el.querySelectorAll('.cat-bar').forEach(function (a) { /* navigation handled by href */ });
      // ensure hero buttons inside form-less contexts don't submit
      U.$$('button[data-new-event]', el).forEach(function (b) { b.type = 'button'; });
    }
  };
})(window.KB);

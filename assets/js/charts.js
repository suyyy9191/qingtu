/* ============================================================
   青途 · SVG / HTML chart builders (zero dependency)
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;
  const S = function () { return KB.store; };

  function isDark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }
  function theme() {
    const dark = isDark();
    return {
      dark: dark,
      bg: dark ? '#17201c' : '#fdfbf6',
      ink: dark ? '#e8eee9' : '#1b2320',
      ink2: dark ? '#b8c4be' : '#414c46',
      muted: dark ? '#8b9892' : '#78827c',
      faint: dark ? '#6d7a74' : '#9aa39d',
      line: dark ? '#2b3932' : '#e3ded2',
      grid: dark ? '#32423a' : '#e8e3d8',
      surface2: dark ? '#131b17' : '#f7f4ec',
      brand: dark ? '#63b79c' : '#1e6a56',
      brandRGB: dark ? [99, 183, 156] : [30, 106, 86],
      amber: dark ? '#d3a253' : '#b27c2c'
    };
  }
  function catColor(id) { return S().categoryColor(id); }
  function hexToRgb(hex) {
    if (!hex || hex.charAt(0) !== '#') return [120, 130, 124];
    let h = hex.slice(1);
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgbToHex(rgb) {
    return '#' + rgb.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join('');
  }
  function mix(hexA, hexB, t) {
    const a = hexToRgb(hexA), b = hexToRgb(hexB);
    return rgbToHex([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
  }
  function rgba(hex, alpha) {
    const c = hexToRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + alpha + ')';
  }
  function svgWrap(w, h, inner, cls) {
    return '<svg class="' + (cls || 'chart-svg') + '" viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg" role="img">' + inner + '</svg>';
  }

  /* ============================================================ radar */
  function radar(opts) {
    opts = opts || {};
    const dims = opts.dims || KB.store.ABILITY_DIMS;
    const values = opts.values || {};
    const compare = opts.compare || null;
    const W = 460, H = 380, cx = 230, cy = 184, R = 116;
    const n = dims.length;
    const t = theme();
    const angles = dims.map(function (_, i) { return -Math.PI / 2 + i * 2 * Math.PI / n; });
    function pt(i, ratio) { return [cx + Math.cos(angles[i]) * R * ratio, cy + Math.sin(angles[i]) * R * ratio]; }
    function poly(rs) {
      return dims.map(function (_, i) { const p = pt(i, rs[i]); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    }
    let g = '';
    for (let l = 1; l <= 4; l++) {
      g += '<polygon points="' + dims.map(function (_, i) { const p = pt(i, l / 4); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ') + '" fill="' + (l % 2 === 0 ? rgba(t.ink, .018) : 'none') + '" stroke="' + t.grid + '" stroke-width="1"/>';
    }
    dims.forEach(function (_, i) {
      const p = pt(i, 1);
      g += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="' + t.grid + '" stroke-width="1"/>';
    });
    if (compare && compare.values) {
      const cvals = dims.map(function (d) { return U.clamp((compare.values[d.key] || 0) / 100, 0, 1); });
      g += '<polygon points="' + poly(cvals) + '" fill="none" stroke="' + t.amber + '" stroke-width="1.6" stroke-dasharray="4 4" opacity=".8"/>';
    }
    const rs = dims.map(function (d) { return U.clamp((values[d.key] || 0) / 100, 0, 1); });
    g += '<polygon points="' + poly(rs) + '" fill="' + rgba(t.brand, .18) + '" stroke="' + t.brand + '" stroke-width="2.2" stroke-linejoin="round"/>';
    dims.forEach(function (d, i) {
      const p = pt(i, rs[i]);
      const lp = pt(i, 1.28);
      const anchor = Math.abs(lp[0] - cx) < 8 ? 'middle' : (lp[0] > cx ? 'start' : 'end');
      const dy = lp[1] < cy - 20 ? -4 : (lp[1] > cy + 20 ? 12 : 4);
      g += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4" fill="' + t.bg + '" stroke="' + t.brand + '" stroke-width="2"/>';
      g += '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + dy).toFixed(1) + '" text-anchor="' + anchor + '" font-size="12" font-weight="600" fill="' + t.ink + '">' + U.esc(d.name) + '</text>';
      g += '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + dy + 15).toFixed(1) + '" text-anchor="' + anchor + '" font-size="10.5" fill="' + t.muted + '">' + Math.round(values[d.key] || 0) + ' 分</text>';
    });
    g += '<text x="' + cx + '" y="' + (cy + 2) + '" text-anchor="middle" font-size="9" fill="' + t.faint + '">能力画像</text>';
    if (compare && compare.label) {
      g += '<g transform="translate(16,20)"><line x1="0" y1="0" x2="18" y2="0" stroke="' + t.amber + '" stroke-width="1.6" stroke-dasharray="4 4"/><text x="23" y="4" font-size="10" fill="' + t.muted + '">' + U.esc(compare.label) + '</text></g>';
      g += '<g transform="translate(16,38)"><line x1="0" y1="0" x2="18" y2="0" stroke="' + t.brand + '" stroke-width="2.2"/><text x="23" y="4" font-size="10" fill="' + t.muted + '">当前学期</text></g>';
    }
    return svgWrap(W, H, g, 'radar-svg');
  }

  /* ============================================================ fishbone */
  function fishbone(opts) {
    opts = opts || {};
    const store = S();
    const events = (opts.events || store.activeEvents()).filter(function (e) { return !e.deletedAt; });
    const cats = store.state.categories.slice(0, 8);
    const enroll = store.state.profile.enrollYear;
    const terms = [1, 2, 3, 4, 5, 6, 7, 8];
    const t = theme();
    const W = 1200, H = 740;
    const x0 = 132, x1 = W - 42, spineY = 372, laneGap = 64;
    const span = x1 - x0;
    const start = new Date(enroll, 8, 1).getTime();
    const end = new Date(enroll + 4, 5, 30).getTime();
    function xOf(dateStr) {
      const d = U.parseDate(dateStr);
      if (!d) return x0;
      return x0 + U.clamp((d.getTime() - start) / (end - start), 0, 1) * span;
    }
    const bands = terms.map(function (i) {
      const A = enroll + Math.floor((i - 1) / 2);
      const a = (i % 2 === 1 ? new Date(A, 8, 1) : new Date(A + 1, 1, 1)).getTime();
      const b = (i % 2 === 1 ? new Date(A + 1, 1, 1) : new Date(A + 1, 8, 1)).getTime();
      return { i: i, xa: x0 + (a - start) / (end - start) * span, xb: x0 + (b - start) / (end - start) * span };
    });
    let g = '';
    // background term bands
    bands.forEach(function (b, i) {
      const w = Math.max(0, b.xb - b.xa);
      g += '<rect x="' + b.xa.toFixed(1) + '" y="34" width="' + w.toFixed(1) + '" height="' + (H - 74) + '" fill="' + (i % 2 === 0 ? rgba(t.ink, .022) : 'transparent') + '"/>';
      g += '<line x1="' + b.xa.toFixed(1) + '" y1="42" x2="' + b.xa.toFixed(1) + '" y2="' + (H - 40) + '" stroke="' + t.line + '" stroke-width=".7" stroke-dasharray="2 5" opacity=".7"/>';
      const mid = (b.xa + b.xb) / 2;
      g += '<text x="' + mid.toFixed(1) + '" y="' + (spineY - 12) + '" text-anchor="middle" font-size="10.5" fill="' + t.muted + '">' + U.TERM_SHORT[b.i - 1] + '</text>';
      g += '<line x1="' + mid.toFixed(1) + '" y1="' + (spineY - 8) + '" x2="' + mid.toFixed(1) + '" y2="' + (spineY + 8) + '" stroke="' + t.line + '" stroke-width="1"/>';
    });
    // spine
    g += '<line x1="' + (x0 - 44) + '" y1="' + spineY + '" x2="' + (x1 + 4) + '" y2="' + spineY + '" stroke="' + t.ink + '" stroke-width="2" stroke-linecap="round"/>';
    g += '<path d="M' + (x1 + 4) + ' ' + spineY + ' l-9 -5 v10 z" fill="' + t.ink + '"/>';

    const topCount = Math.ceil(cats.length / 2);
    const lanes = cats.map(function (cat, i) {
      const above = i < topCount;
      const k = above ? i : i - topCount;
      const y = above ? spineY - 74 - k * laneGap : spineY + 74 + k * laneGap;
      return { cat: cat, y: y, above: above, i: i };
    });
    lanes.forEach(function (lane) {
      const c = lane.cat;
      const evs = events.filter(function (e) { return e.categoryId === c.id; });
      const color = c.color;
      g += '<line x1="' + x0 + '" y1="' + lane.y + '" x2="' + x1 + '" y2="' + lane.y + '" stroke="' + rgba(color, .32) + '" stroke-width="1.2"/>';
      const anchorX = x0 - 8 - (lane.i % 4) * 5;
      g += '<path d="M' + anchorX + ' ' + spineY + ' Q' + (x0 - 18) + ' ' + (lane.y + (lane.above ? 8 : -8)) + ' ' + x0 + ' ' + lane.y + '" fill="none" stroke="' + rgba(color, .45) + '" stroke-width="1.2"/>';
      g += '<text x="' + (x0 - 12) + '" y="' + (lane.y - 2) + '" text-anchor="end" font-size="12.5" font-weight="600" fill="' + color + '">' + U.esc(c.name) + '</text>';
      g += '<text x="' + (x0 - 12) + '" y="' + (lane.y + 13) + '" text-anchor="end" font-size="10" fill="' + t.faint + '">' + evs.length + ' 条</text>';
      // cluster events by term to avoid overlap
      const groups = {};
      evs.forEach(function (e) {
        const term = store.eventTerm(e);
        (groups[term] = groups[term] || []).push(e);
      });
      Object.keys(groups).forEach(function (term) {
        const list = groups[term].sort(U.byDateDesc);
        const show = list.slice(0, 3);
        show.forEach(function (e, idx) {
          const ex = xOf(e.date);
          const dir = lane.above ? -1 : 1;
          const ey = lane.y + dir * (9 + idx * 12);
          const r = 3.6 + Math.min(2.2, U.levelRank(e.fields.level) * .35);
          g += '<line x1="' + ex.toFixed(1) + '" y1="' + lane.y + '" x2="' + ex.toFixed(1) + '" y2="' + ey.toFixed(1) + '" stroke="' + rgba(color, .5) + '" stroke-width=".9"/>';
          g += '<circle class="fb-node" data-event="' + e.id + '" cx="' + ex.toFixed(1) + '" cy="' + ey.toFixed(1) + '" r="' + r.toFixed(1) + '" fill="' + color + '" stroke="' + t.bg + '" stroke-width="1.4" style="cursor:pointer" data-tip="<b>' + U.esc(e.title) + '</b><br>' + U.fmtDate(e.date, 'long') + (e.fields.level ? ' · ' + U.esc(e.fields.level) : '') + '"><title>' + U.esc(e.title) + '</title></circle>';
          if (e.favorite) {
            g += '<circle cx="' + ex.toFixed(1) + '" cy="' + ey.toFixed(1) + '" r="' + (r + 2.6).toFixed(1) + '" fill="none" stroke="' + rgba(t.amber, .75) + '" stroke-width="1"/>';
          }
        });
        if (list.length > 3) {
          const ex = xOf(list[3].date);
          const ey = lane.y + (lane.above ? -1 : 1) * 46;
          g += '<text x="' + ex.toFixed(1) + '" y="' + (ey + 3).toFixed(1) + '" text-anchor="middle" font-size="9" fill="' + t.muted + '">+' + (list.length - 3) + '</text>';
        }
      });
    });
    // axis caption
    g += '<text x="' + (x1) + '" y="' + (H - 18) + '" text-anchor="end" font-size="10" fill="' + t.faint + '">鱼骨主干 = 学期推进 · 分支 = 八类经历 · 节点大小 = 奖项级别</text>';
    return svgWrap(W, H, g);
  }

  /* ============================================================ capability matrix */
  function matrix(opts) {
    opts = opts || {};
    const store = S();
    const events = (opts.events || store.activeEvents()).filter(function (e) { return !e.deletedAt; });
    const dims = KB.store.ABILITY_DIMS;
    const terms = opts.terms || [1, 2, 3, 4, 5, 6, 7, 8];
    const t = theme();
    const cells = {};
    let max = 0.001;
    dims.forEach(function (d) {
      cells[d.key] = {};
      terms.forEach(function (term) {
        let weight = 0, count = 0, list = [];
        events.forEach(function (e) {
          if (store.eventTerm(e) !== term) return;
          const w = store.eventWeight(e)[d.key] || 0;
          if (w > .05) { weight += w; count += 1; list.push(e); }
        });
        cells[d.key][term] = { weight: weight, count: count, list: list };
        if (weight > max) max = weight;
      });
    });
    let html = '<table class="matrix"><thead><tr><th class="rowh">能力维度</th>';
    terms.forEach(function (term) { html += '<th>' + U.TERM_SHORT[term - 1] + '</th>'; });
    html += '<th>合计</th></tr></thead><tbody>';
    dims.forEach(function (d) {
      html += '<tr><th class="rowh" title="' + U.esc(d.desc) + '">' + U.esc(d.name) + '</th>';
      let rowCount = 0;
      terms.forEach(function (term) {
        const cell = cells[d.key][term];
        rowCount += cell.count;
        if (!cell.count) {
          html += '<td class="empty-cell term-col" data-ability="' + d.key + '" data-term="' + term + '">·</td>';
          return;
        }
        const ratio = Math.pow(cell.weight / max, .75);
        const bg = mix(t.bg, t.brand, .1 + ratio * .78);
        const fg = ratio > .55 ? '#ffffff' : t.ink;
        const tip = '<b>' + U.esc(d.name) + ' · ' + U.TERM_SHORT[term - 1] + '</b><br>' + cell.list.slice(0, 4).map(function (e) { return U.esc(e.title); }).join('<br>') + (cell.list.length > 4 ? '<br>…' : '');
        html += '<td class="term-col" data-ability="' + d.key + '" data-term="' + term + '" style="background:' + bg + '" data-tip="' + tip + '"><span class="cell-val" style="color:' + fg + '">' + cell.count + '</span><span class="cell-sub" style="color:' + fg + ';opacity:.72">项</span></td>';
      });
      const total = events.filter(function (e) { return (store.eventWeight(e)[d.key] || 0) > .05; }).length;
      html += '<td style="background:' + t.surface2 + ';cursor:default"><span class="cell-val">' + total + '</span></td></tr>';
    });
    html += '</tbody></table>';
    html += '<div class="matrix-legend"><span>颜色深浅 = 能力投入强度</span><span class="scale">';
    for (let i = 0; i <= 4; i++) {
      html += '<i style="background:' + mix(t.bg, t.brand, .1 + i * .2) + '"></i>';
    }
    html += '</span><span>数字 = 当学期相关经历数 · 点击格子查看</span></div>';
    return html;
  }

  /* ============================================================ heatmap */
  function heatmap(opts) {
    opts = opts || {};
    const store = S();
    const events = (opts.events || store.activeEvents()).filter(function (e) { return !e.deletedAt; });
    const t = theme();
    const startStr = opts.start || (store.state.profile.enrollYear + '-09-01');
    const endStr = opts.end || U.todayISO();
    const start = U.parseDate(startStr), end = U.parseDate(endStr);
    if (!start || !end || end < start) return '<div class="empty">暂无数据</div>';
    const counts = {};
    events.forEach(function (e) {
      const d = U.parseDate(e.date);
      if (!d || d < start || d > end) return;
      const key = e.date.slice(0, 10);
      counts[key] = (counts[key] || 0) + 1;
    });
    const first = new Date(start);
    first.setDate(first.getDate() - first.getDay());
    const last = new Date(end);
    last.setDate(last.getDate() + (6 - last.getDay()));
    const weeks = [];
    let cur = new Date(first);
    while (cur <= last) {
      const week = [];
      for (let d = 0; d < 7; d++) {
        const day = new Date(cur);
        day.setDate(cur.getDate() + d);
        const key = day.getFullYear() + '-' + U.pad(day.getMonth() + 1) + '-' + U.pad(day.getDate());
        week.push({ date: key, count: counts[key] || 0, outside: day < start || day > end, events: events.filter(function (e) { return e.date.slice(0, 10) === key; }) });
      }
      weeks.push(week);
      cur.setDate(cur.getDate() + 7);
    }
    let monthRow = '';
    let lastMonth = -1;
    weeks.forEach(function (w) {
      const d = U.parseDate(w[0].date);
      const m = d.getMonth();
      let label = '';
      if (m !== lastMonth) { label = (m + 1) + '月'; lastMonth = m; }
      monthRow += '<span style="width:14px;flex:none;font-size:9px;color:' + t.faint + ';white-space:nowrap;overflow:visible">' + label + '</span>';
    });
    const maxCount = Math.max.apply(null, Object.keys(counts).map(function (k) { return counts[k]; }).concat([1]));
    function color(n) {
      if (!n) return t.dark ? '#212d27' : '#efece3';
      const lv = Math.min(4, Math.ceil(n / maxCount * 4));
      return mix(t.bg, t.brand, .22 + lv * .18);
    }
    let grid = '';
    weeks.forEach(function (w) {
      grid += '<div class="hm-week">';
      w.forEach(function (day) {
        const tip = '<b>' + U.fmtDate(day.date, 'long') + '</b><br>' + (day.count ? day.events.slice(0, 3).map(function (e) { return U.esc(e.title); }).join('<br>') + (day.count > 3 ? '<br>…' : '') : '没有记录');
        grid += '<div class="hm-cell" style="background:' + (day.outside ? 'transparent' : color(day.count)) + '" data-tip="' + tip + '" data-date="' + day.date + '"></div>';
      });
      grid += '</div>';
    });
    let streak = 0, best = 0, prev = null, activeDays = 0, busiest = { date: '', count: 0 };
    Object.keys(counts).sort().forEach(function (k) {
      activeDays += 1;
      if (counts[k] > busiest.count) busiest = { date: k, count: counts[k] };
      if (prev) {
        const gap = (U.parseDate(k) - U.parseDate(prev)) / 86400000;
        streak = gap === 1 ? streak + 1 : 1;
      } else streak = 1;
      best = Math.max(best, streak);
      prev = k;
    });
    let html = '<div class="hm-months" style="margin-left:28px;display:flex;gap:0">' + monthRow + '</div>';
    html += '<div class="hm-body"><div class="hm-days"><span></span><span>一</span><span></span><span>三</span><span></span><span>五</span><span></span></div><div class="hm-grid">' + grid + '</div></div>';
    html += '<div class="hm-foot"><span>共 ' + Object.keys(counts).reduce(function (a, k) { return a + counts[k]; }, 0) + ' 条记录 · ' + activeDays + ' 个活跃日 · 最长连续 ' + best + ' 天 · 最忙一天 ' + (busiest.date ? U.fmtDate(busiest.date, 'short') + '（' + busiest.count + ' 条）' : '—') + '</span><span class="hm-scale">少 <i style="background:' + color(0) + '"></i><i style="background:' + color(1) + '"></i><i style="background:' + color(2) + '"></i><i style="background:' + color(3) + '"></i><i style="background:' + color(4) + '"></i> 多</span></div>';
    return html;
  }

  /* ============================================================ donut */
  function donut(opts) {
    opts = opts || {};
    const items = (opts.items || []).filter(function (i) { return i.value > 0; });
    const t = theme();
    const size = opts.size || 210, cx = size / 2, cy = size / 2, r = opts.radius || size / 2 - 16, thick = opts.thickness || 20;
    const total = items.reduce(function (a, b) { return a + b.value; }, 0) || 1;
    let angle = -Math.PI / 2;
    let g = '';
    items.forEach(function (it) {
      const sweep = it.value / total * Math.PI * 2;
      const gap = .025;
      const a0 = angle + gap / 2, a1 = angle + sweep - gap / 2;
      if (a1 > a0) {
        const large = (a1 - a0) > Math.PI ? 1 : 0;
        const p0 = [cx + Math.cos(a0) * r, cy + Math.sin(a0) * r];
        const p1 = [cx + Math.cos(a1) * r, cy + Math.sin(a1) * r];
        const path = 'M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' A' + r + ' ' + r + ' 0 ' + large + ' 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1);
        g += '<path d="' + path + '" fill="none" stroke="' + (it.color || t.brand) + '" stroke-width="' + thick + '" stroke-linecap="round"/>';
      }
      angle += sweep;
    });
    g += '<text x="' + cx + '" y="' + (cy - 4) + '" text-anchor="middle" font-size="10" fill="' + t.muted + '">' + U.esc(opts.label || '总计') + '</text>';
    g += '<text x="' + cx + '" y="' + (cy + 22) + '" text-anchor="middle" font-size="26" font-weight="600" fill="' + t.ink + '" font-family="Palatino Linotype,Georgia,serif">' + total + '</text>';
    return svgWrap(size, size, g, 'donut-svg');
  }

  KB.charts = {
    theme: theme,
    catColor: catColor,
    mix: mix,
    rgba: rgba,
    radar: radar,
    fishbone: fishbone,
    matrix: matrix,
    heatmap: heatmap,
    donut: donut
  };
})(window.KB);

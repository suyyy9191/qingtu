/* ============================================================
   青途 · relationship graph (force-directed, zero dependency)
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;
  const S = function () { return KB.store; };
  const V = KB.views = KB.views || {};
  const esc = U.esc;
  const W = 960, H = 640;

  V.graph = {
    state: { showTags: true, selected: null, zoom: 1, vx: 0, vy: 0 },
    nodes: [], edges: [], sim: null, token: 0,

    render: function () {
      const store = S();
      const st = store.stats();
      return '<div class="page-intro"><div><h2>关系网络</h2><p>经历不该是一座座孤岛。课程、竞赛、技能与项目互相支撑，最终织成你的能力网络。</p></div>' +
        '<div class="actions"><button class="btn" id="graph-export-md">' + U.icon('download') + '导出关系清单</button>' +
        '<button class="btn primary" id="graph-add">' + U.icon('plus') + '记录经历</button></div></div>' +
        '<div class="graph-layout">' +
        '<div class="card graph-card">' +
        '<div class="graph-overlay">' +
        '<button class="btn sm" id="graph-reheat">' + U.icon('wand', 'sm') + '重新布局</button>' +
        '<button class="btn sm ' + (this.state.showTags ? 'soft' : '') + '" id="graph-tags">' + U.icon('tag', 'sm') + '标签节点</button>' +
        '<button class="btn sm" id="graph-fit">' + U.icon('grid', 'sm') + '适应窗口</button>' +
        '</div>' +
        '<svg id="graph-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="经历关系网络">' +
        '<defs><filter id="node-shadow" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-opacity=".2"/></filter></defs>' +
        '<g id="graph-viewport"><g id="graph-edges"></g><g id="graph-nodes"></g></g></svg>' +
        '<div class="graph-hint"><span>拖拽节点调整</span><span>滚轮缩放</span><span>点击节点查看关联</span></div>' +
        '</div>' +
        '<div class="graph-side">' +
        '<div class="card" id="graph-detail"></div>' +
        '<div class="card"><h3 style="margin-bottom:9px">图例</h3><div class="graph-legend" id="graph-legend">' +
        store.state.categories.map(function (c) {
          return '<span><i class="dot" style="background:' + c.color + '"></i>' + esc(c.name) + ' ' + (st.byCat[c.id] || 0) + '</span>';
        }).join('') +
        '<span><i class="dot" style="background:var(--amber)"></i>标签节点</span></div>' +
        '<div class="divider"></div><div class="row" style="justify-content:space-between"><span class="small muted">节点 / 连线</span><span class="small"><b id="graph-stat-n">0</b> / <b id="graph-stat-e">0</b></span></div>' +
        '<p class="small muted" style="margin-top:8px">连线来自双向链接与共同标签。孤立节点说明这段经历还没有和你的其它故事产生联系。</p></div>' +
        '</div></div>';
    },

    mount: function (el) {
      const self = this;
      this.state.selected = null;
      this.state.zoom = 1; this.state.vx = 0; this.state.vy = 0;
      el.querySelector('#graph-add').addEventListener('click', function () { KB.views.events.openEditor({}); });
      el.querySelector('#graph-reheat').addEventListener('click', function () { self.build(); });
      el.querySelector('#graph-tags').addEventListener('click', function () {
        self.state.showTags = !self.state.showTags;
        this.classList.toggle('soft', self.state.showTags);
        self.build();
      });
      el.querySelector('#graph-fit').addEventListener('click', function () { self.fit(); });
      el.querySelector('#graph-export-md').addEventListener('click', function () { self.exportMarkdown(); });
      this.build();
    },

    build: function () {
      const store = S();
      const events = store.activeEvents();
      const showTags = this.state.showTags;
      const nodes = [], edges = [], nodeMap = {};
      const cx = W / 2, cy = H / 2;
      const catIndex = {};
      store.state.categories.forEach(function (c, i) { catIndex[c.id] = i; });
      events.forEach(function (e, i) {
        const c = store.category(e.categoryId) || { color: '#888', name: '' };
        const ci = catIndex[e.categoryId] || 0;
        const angle = (ci / 8) * Math.PI * 2 + (i % 5) * .14;
        const rad = 120 + (i % 7) * 34;
        const node = {
          id: e.id, type: 'event', label: e.title, event: e, color: c.color,
          r: 5 + Math.min(7, (e.links || []).length * 1.1) + Math.min(3, U.levelRank(e.fields.level) * .55),
          x: cx + Math.cos(angle) * rad + (Math.random() - .5) * 40,
          y: cy + Math.sin(angle) * rad * .8 + (Math.random() - .5) * 40,
          vx: 0, vy: 0
        };
        nodes.push(node); nodeMap[e.id] = node;
      });
      const seen = new Set();
      events.forEach(function (e) {
        (e.links || []).forEach(function (l) {
          if (!nodeMap[l.targetId]) return;
          const key = [e.id, l.targetId].sort().join('|');
          if (seen.has(key)) return;
          seen.add(key);
          edges.push({ source: nodeMap[e.id], target: nodeMap[l.targetId], type: 'link' });
        });
      });
      if (showTags) {
        store.state.tags.forEach(function (t, ti) {
          const evs = events.filter(function (e) { return (e.tags || []).indexOf(t.id) >= 0; });
          if (evs.length < 2) return;
          const angle = (ti / Math.max(1, store.state.tags.length)) * Math.PI * 2;
          const rad = 210 + (ti % 4) * 34;
          const node = {
            id: 'tag:' + t.id, type: 'tag', label: '#' + t.name, tag: t,
            color: '#bd9322',
            r: 7 + Math.min(6, evs.length * .8),
            x: cx + Math.cos(angle) * rad,
            y: cy + Math.sin(angle) * rad * .8,
            vx: 0, vy: 0
          };
          nodes.push(node); nodeMap[node.id] = node;
          evs.forEach(function (e) {
            edges.push({ source: nodeMap[e.id], target: node, type: 'tag' });
          });
        });
      }
      const degree = {};
      edges.forEach(function (e) {
        degree[e.source.id] = (degree[e.source.id] || 0) + 1;
        degree[e.target.id] = (degree[e.target.id] || 0) + 1;
      });
      this.degree = degree;
      const ranked = nodes.filter(function (n) { return n.type === 'event'; })
        .sort(function (a, b) { return (degree[b.id] || 0) - (degree[a.id] || 0); });
      const labeled = new Set(ranked.slice(0, 10).map(function (n) { return n.id; }));
      ranked.forEach(function (n) { if (n.event && n.event.favorite) labeled.add(n.id); });
      nodes.filter(function (n) { return n.type === 'tag'; })
        .sort(function (a, b) { return (degree[b.id] || 0) - (degree[a.id] || 0); })
        .slice(0, 6).forEach(function (n) { labeled.add(n.id); });
      this.labeled = labeled;
      this.nodes = nodes; this.edges = edges;
      this.state.selected = null;
      this.draw();
      this.simulate();
      const sn = document.getElementById('graph-stat-n'), se = document.getElementById('graph-stat-e');
      if (sn) sn.textContent = nodes.length;
      if (se) se.textContent = edges.length;
    },

    draw: function () {
      const self = this;
      const edgeLayer = document.getElementById('graph-edges');
      const nodeLayer = document.getElementById('graph-nodes');
      if (!edgeLayer || !nodeLayer) return;
      edgeLayer.innerHTML = '';
      nodeLayer.innerHTML = '';
      const svgNS = 'http://www.w3.org/2000/svg';
      this.edges.forEach(function (e, i) {
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('stroke', e.type === 'tag' ? 'var(--amber)' : 'var(--line-2)');
        line.setAttribute('stroke-width', e.type === 'tag' ? '.9' : '1.1');
        line.setAttribute('opacity', e.type === 'tag' ? '.14' : '.28');
        line.setAttribute('data-edge', i);
        edgeLayer.appendChild(line);
        e.el = line;
      });
      this.nodes.forEach(function (n) {
        const g = document.createElementNS(svgNS, 'g');
        g.setAttribute('class', 'gnode');
        g.setAttribute('data-node', n.id);
        g.style.cursor = 'grab';
        const hit = document.createElementNS(svgNS, 'circle');
        hit.setAttribute('r', n.r + 7);
        hit.setAttribute('fill', 'transparent');
        const circle = document.createElementNS(svgNS, 'circle');
        circle.setAttribute('r', n.r);
        circle.setAttribute('fill', n.color);
        circle.setAttribute('stroke', 'var(--surface)');
        circle.setAttribute('stroke-width', '1.8');
        circle.setAttribute('filter', 'url(#node-shadow)');
        if (n.type === 'tag') { circle.setAttribute('fill-opacity', '.92'); }
        const label = document.createElementNS(svgNS, 'text');
        const minor = !self.labeled || !self.labeled.has(n.id);
        label.setAttribute('class', 'graph-node-label' + (minor ? ' minor' : ''));
        label.setAttribute('x', n.r + 5);
        label.setAttribute('y', 3.5);
        label.setAttribute('font-size', n.type === 'tag' ? '9.5' : '9');
        label.textContent = U.truncate(n.label, n.type === 'tag' ? 9 : 12);
        const titleEl = document.createElementNS(svgNS, 'title');
        titleEl.textContent = (n.type === 'tag' ? n.label + ' · 标签' : n.event.title + ' · ' + U.fmtDate(n.event.date, 'dot'));
        g.appendChild(titleEl);
        g.appendChild(hit); g.appendChild(circle); g.appendChild(label);
        nodeLayer.appendChild(g);
        n.el = g; n.circle = circle; n.label = label;
        g.addEventListener('click', function (ev) {
          ev.stopPropagation();
          if (self._dragged) { self._dragged = false; return; }
          self.select(n.id);
        });
        g.addEventListener('pointerdown', function (ev) {
          ev.preventDefault();
          self._drag = { node: n, moved: false };
          self._dragged = false;
          g.setPointerCapture(ev.pointerId);
          self.sim && (self.sim.alpha = Math.max(self.sim.alpha, .3));
        });
      });
      this.update();
      this.bindInteractions();
      this.select(this.state.selected);
    },

    bindInteractions: function () {
      const self = this;
      const svg = document.getElementById('graph-svg');
      if (!svg || svg.dataset.bound) return;
      svg.dataset.bound = '1';
      const viewport = document.getElementById('graph-viewport');
      function localPoint(ev) {
        const pt = svg.createSVGPoint();
        pt.x = ev.clientX; pt.y = ev.clientY;
        return pt.matrixTransform(svg.getScreenCTM().inverse());
      }
      svg.addEventListener('pointerdown', function (ev) {
        if (ev.target.closest('.gnode')) return;
        self._pan = { start: localPoint(ev), vx: self.state.vx, vy: self.state.vy };
        svg.classList.add('dragging');
      });
      svg.addEventListener('pointermove', function (ev) {
        if (self._drag) {
          const p = localPoint(ev);
          const n = self._drag.node;
          n.x = (p.x - self.state.vx) / self.state.zoom;
          n.y = (p.y - self.state.vy) / self.state.zoom;
          n.vx = 0; n.vy = 0;
          self._drag.moved = true; self._dragged = true;
          self.update();
        } else if (self._pan) {
          const p = localPoint(ev);
          self.state.vx = self._pan.vx + (p.x - self._pan.start.x);
          self.state.vy = self._pan.vy + (p.y - self._pan.start.y);
          self.applyViewport();
        }
      });
      svg.addEventListener('pointerup', function () {
        self._drag = null; self._pan = null;
        svg.classList.remove('dragging');
      });
      svg.addEventListener('pointercancel', function () { self._drag = null; self._pan = null; });
      svg.addEventListener('wheel', function (ev) {
        ev.preventDefault();
        const p = localPoint(ev);
        const dir = ev.deltaY < 0 ? 1.12 : 1 / 1.12;
        const k = U.clamp(self.state.zoom * dir, .45, 2.6);
        self.state.vx = p.x - (p.x - self.state.vx) * (k / self.state.zoom);
        self.state.vy = p.y - (p.y - self.state.vy) * (k / self.state.zoom);
        self.state.zoom = k;
        self.applyViewport();
      }, { passive: false });
    },

    applyViewport: function () {
      const vp = document.getElementById('graph-viewport');
      if (vp) vp.setAttribute('transform', 'translate(' + this.state.vx.toFixed(1) + ',' + this.state.vy.toFixed(1) + ') scale(' + this.state.zoom.toFixed(3) + ')');
    },

    fit: function () {
      this.state.zoom = 1; this.state.vx = 0; this.state.vy = 0;
      this.applyViewport();
      this.reheat();
    },

    reheat: function () {
      if (this.sim) { this.sim.alpha = .9; this.token++; this.animate(this.token); }
    },

    simulate: function () {
      this.sim = { alpha: .95 };
      this.token++;
      this.animate(this.token);
    },

    animate: function (token) {
      const self = this;
      const step = function () {
        if (token !== self.token) return;
        const sim = self.sim;
        for (let i = 0; i < 2; i++) self.tick();
        sim.alpha *= .985;
        self.update();
        if (sim.alpha > .03) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },

    tick: function () {
      const nodes = this.nodes, edges = this.edges;
      const cx = W / 2, cy = H / 2;
      const k = Math.sqrt((W * H) / Math.max(1, nodes.length)) * .82;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          let dx = a.x - b.x, dy = a.y - b.y;
          let d2 = dx * dx + dy * dy;
          if (d2 < 1) { dx = (Math.random() - .5) * 2; dy = (Math.random() - .5) * 2; d2 = dx * dx + dy * dy; }
          const d = Math.sqrt(d2);
          const f = (k * k) / d2 * (a.type === 'tag' && b.type === 'tag' ? 2.2 : (a.type === 'tag' || b.type === 'tag' ? 1.5 : 1));
          const fx = (dx / d) * f, fy = (dy / d) * f;
          a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy;
        }
      }
      edges.forEach(function (e) {
        const a = e.source, b = e.target;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
        const desired = e.type === 'tag' ? 72 : 108;
        const f = (d - desired) * (e.type === 'tag' ? .012 : .006);
        const fx = (dx / d) * f, fy = (dy / d) * f;
        a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy;
      });
      const alpha = this.sim ? this.sim.alpha : .5;
      nodes.forEach(function (n) {
        n.vx += (cx - n.x) * .0018;
        n.vy += (cy - n.y) * .0018;
        n.vx *= .86; n.vy *= .86;
        n.x += n.vx * alpha;
        n.y += n.vy * alpha;
        n.x = U.clamp(n.x, 42, W - 150);
        n.y = U.clamp(n.y, 50, H - 28);
      });
    },

    update: function () {
      this.edges.forEach(function (e) {
        if (!e.el) return;
        e.el.setAttribute('x1', e.source.x.toFixed(1)); e.el.setAttribute('y1', e.source.y.toFixed(1));
        e.el.setAttribute('x2', e.target.x.toFixed(1)); e.el.setAttribute('y2', e.target.y.toFixed(1));
      });
      this.nodes.forEach(function (n) {
        if (!n.el) return;
        n.el.setAttribute('transform', 'translate(' + n.x.toFixed(1) + ',' + n.y.toFixed(1) + ')');
        if (n.label) {
          const right = n.x > W - 180;
          n.label.setAttribute('x', (right ? -(n.r + 5) : (n.r + 5)).toFixed(1));
          n.label.setAttribute('text-anchor', right ? 'end' : 'start');
        }
      });
      this.applyViewport();
    },

    select: function (id) {
      this.state.selected = id;
      const box = document.getElementById('graph-detail');
      if (!box) return;
      const node = this.nodes.find(function (n) { return n.id === id; });
      if (!node) { this.renderDetail(null); return; }
      const neighbors = this.edges.filter(function (e) { return e.source.id === id || e.target.id === id; });
      const connected = new Set([id]);
      neighbors.forEach(function (e) { connected.add(e.source.id); connected.add(e.target.id); });
      this.edges.forEach(function (e) {
        const on = e.source.id === id || e.target.id === id;
        if (e.el) {
          e.el.setAttribute('opacity', on ? (e.type === 'tag' ? .55 : .8) : .05);
          e.el.setAttribute('stroke-width', on ? (e.type === 'tag' ? 1.2 : 1.8) : .8);
        }
      });
      this.nodes.forEach(function (n) {
        if (n.el) n.el.style.opacity = connected.has(n.id) ? 1 : .22;
      });
      if (node.type === 'tag') {
        const evs = this.nodes.filter(function (n) { return n.type === 'event' && (n.event.tags || []).indexOf(node.tag.id) >= 0; });
        box.innerHTML = '<div class="row" style="gap:8px"><span class="badge amber">标签</span><span class="spacer"></span><button class="icon-btn sm" data-unselect>' + U.icon('x', 'sm') + '</button></div>' +
          '<h3 style="margin-top:6px">#' + esc(node.tag.name) + '</h3><p class="small muted" style="margin-top:4px">' + evs.length + ' 条经历共享这个标签</p>' +
          '<div class="divider"></div><div class="link-list">' + evs.map(function (n) {
            const c = S().category(n.event.categoryId);
            return '<button class="link-item" data-goto-node="' + n.id + '" style="--cat-color:' + c.color + '"><i class="dot"></i><span>' + esc(n.event.title) + '</span></button>';
          }).join('') + '</div>';
      } else {
        const e = node.event;
        const c = S().category(e.categoryId) || { name: '', color: '#888' };
        box.innerHTML = '<div class="row" style="gap:8px"><span class="cat-pill" style="--cat-color:' + c.color + '"><i class="dot"></i>' + esc(c.name) + '</span><span class="badge outline">' + U.termLabel(S().eventTerm(e)) + '</span><span class="spacer"></span><button class="icon-btn sm" data-unselect>' + U.icon('x', 'sm') + '</button></div>' +
          '<h3 style="margin-top:8px;line-height:1.45">' + esc(e.title) + '</h3>' +
          '<p class="small muted" style="margin-top:4px">' + U.fmtDate(e.date, 'long') + (e.fields.level ? ' · ' + esc(e.fields.level) : '') + '</p>' +
          (e.summary ? '<p class="small" style="margin-top:8px;color:var(--ink-2);line-height:1.7;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden">' + esc(KB.md.plain(e.summary)) + '</p>' : '') +
          '<div class="divider"></div><p class="eyebrow" style="margin-bottom:7px">关联 ' + (neighbors.length) + ' 条</p><div class="link-list">' +
          neighbors.slice(0, 7).map(function (en) {
            const other = en.source.id === id ? en.target : en.source;
            const oc = other.type === 'tag' ? { color: '#bd9322', name: '标签' } : S().category(other.event.categoryId);
            return '<button class="link-item" data-goto-node="' + other.id + '" style="--cat-color:' + (oc ? oc.color : '#888') + '"><i class="dot"></i><span>' + esc(other.type === 'tag' ? other.label : other.event.title) + '</span><span class="rel">' + (en.type === 'link' ? '链接' : '标签') + '</span></button>';
          }).join('') + '</div>' +
          '<button class="btn primary block sm" data-open-event="' + e.id + '" style="margin-top:12px">打开完整经历</button>';
      }
      box.querySelectorAll('[data-goto-node]').forEach(function (b) {
        b.addEventListener('click', function () {
          const nid = b.getAttribute('data-goto-node');
          const n = V.graph.nodes.find(function (x) { return x.id === nid; });
          if (n) {
            V.graph.state.vx = W / 2 - n.x; V.graph.state.vy = H / 2 - n.y;
            V.graph.applyViewport();
            V.graph.select(nid);
          }
        });
      });
      const openBtn = box.querySelector('[data-open-event]');
      if (openBtn) openBtn.addEventListener('click', function () { KB.views.events.openDetail(openBtn.getAttribute('data-open-event')); });
      const un = box.querySelector('[data-unselect]');
      if (un) un.addEventListener('click', function () { V.graph.select(null); });
    },

    renderDetail: function () {
      const box = document.getElementById('graph-detail');
      if (!box) return;
      const degrees = {};
      this.edges.forEach(function (e) {
        degrees[e.source.id] = (degrees[e.source.id] || 0) + 1;
        degrees[e.target.id] = (degrees[e.target.id] || 0) + 1;
      });
      const top = this.nodes.filter(function (n) { return n.type === 'event'; }).sort(function (a, b) { return (degrees[b.id] || 0) - (degrees[a.id] || 0); }).slice(0, 4);
      const isolated = this.nodes.filter(function (n) { return n.type === 'event' && !degrees[n.id]; }).length;
      this.nodes.forEach(function (n) { if (n.el) n.el.style.opacity = 1; });
      this.edges.forEach(function (e) { if (e.el) { e.el.setAttribute('opacity', e.type === 'tag' ? .14 : .28); e.el.setAttribute('stroke-width', e.type === 'tag' ? .9 : 1.1); } });
      box.innerHTML = '<div class="row" style="gap:8px"><span class="badge brand">关联网络</span><span class="spacer"></span><span class="small muted">' + this.nodes.length + ' 节点</span></div>' +
        '<h3 style="margin-top:8px">你的经历如何连在一起</h3>' +
        '<p class="small muted" style="margin-top:5px">点击任意节点，查看它连接了哪些课程、技能与项目。</p>' +
        '<div class="divider"></div><p class="eyebrow" style="margin-bottom:7px">连接最多</p><div class="link-list">' +
        top.map(function (n) {
          const c = S().category(n.event.categoryId);
          return '<button class="link-item" data-goto-node="' + n.id + '" style="--cat-color:' + c.color + '"><i class="dot"></i><span>' + esc(n.event.title) + '</span><span class="rel">' + (degrees[n.id] || 0) + '</span></button>';
        }).join('') + '</div>' +
        (isolated ? '<div class="callout amber" style="margin-top:12px">' + U.icon('info') + '<span>有 <b>' + isolated + '</b> 段经历还是孤岛。给它们补一条关联，网络会更完整。</span></div>' : '') +
        '<button class="btn soft block sm" style="margin-top:12px" data-addlink>' + U.icon('link', 'sm') + '去事件库补充关联</button>';
      box.querySelectorAll('[data-goto-node]').forEach(function (b) {
        b.addEventListener('click', function () {
          const nid = b.getAttribute('data-goto-node');
          const n = V.graph.nodes.find(function (x) { return x.id === nid; });
          if (n) {
            V.graph.state.vx = W / 2 - n.x; V.graph.state.vy = H / 2 - n.y;
            V.graph.applyViewport();
            V.graph.select(nid);
          }
        });
      });
      const add = box.querySelector('[data-addlink]');
      if (add) add.addEventListener('click', function () { KB.app.go('#/events'); });
    },

    exportMarkdown: function () {
      const store = S();
      let md = '# ' + (store.state.profile.name || '我') + ' · 经历关系清单\n\n';
      md += '> 由青途 QINGTU 生成 · ' + U.fmtDate(U.todayISO(), 'long') + '\n\n';
      store.activeEvents().forEach(function (e) {
        if (!(e.links || []).length) return;
        md += '## ' + e.title + '\n\n';
        md += '- 时间：' + U.fmtDate(e.date, 'long') + '\n';
        e.links.forEach(function (l) {
          const t = store.event(l.targetId);
          if (t) md += '- ' + (l.relation || '相关') + ' → ' + t.title + '\n';
        });
        md += '\n';
      });
      KB.export.markdown(md, '青途_关系清单_' + U.todayISO().replace(/-/g, '') + '.md');
      U.toast('关系清单已导出');
    }
  };
})(window.KB);

/* ============================================================
   青途 · AI growth assistant
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;
  const S = function () { return KB.store; };
  const V = KB.views = KB.views || {};
  const esc = U.esc;

  const SUGGESTIONS = [
    '我大二上学期拿了哪些奖',
    '我参加过哪些竞赛',
    '我的能力短板是什么',
    '帮我总结大三下',
    '本学期目标完成得怎么样',
    '接下来该补什么'
  ];

  V.assistant = {
    messages: null,
    tab: 'ask',
    summaryTerm: null,
    polishEventId: null,
    pending: false,

    render: function (params) {
      const store = S();
      this.tab = ['ask', 'summary', 'polish'].indexOf(params.tab) >= 0 ? params.tab : 'ask';
      if (!this.messages) {
        this.messages = [{
          role: 'ai',
          text: '你好，我是青途的成长助手。\n\n我可以直接读你的 **' + store.activeEvents().length + ' 条经历**，帮你查记录、做复盘、改简历。所有查询默认在本地完成，数据不会离开这台电脑。\n\n试试问我：**“我大二上学期拿了哪些奖？”**',
          events: []
        }];
      }
      if (!this.summaryTerm) this.summaryTerm = store.currentTerm();
      if (!this.polishEventId) {
        const fav = store.activeEvents().find(function (e) { return e.favorite && e.categoryId === 'competition'; }) || store.activeEvents()[0];
        this.polishEventId = fav ? fav.id : '';
      }

      let html = '<div class="page-intro"><div><h2>AI 成长助手</h2><p>基于你的真实经历回答、总结与润色。默认使用本地规则引擎，可接入兼容 OpenAI 的大模型增强。</p></div>' +
        '<div class="actions"><div class="btn-group" id="ai-tabs">' +
        '<button data-tab="ask" class="' + (this.tab === 'ask' ? 'on' : '') + '">智能问答</button>' +
        '<button data-tab="summary" class="' + (this.tab === 'summary' ? 'on' : '') + '">学期总结</button>' +
        '<button data-tab="polish" class="' + (this.tab === 'polish' ? 'on' : '') + '">经历润色</button>' +
        '</div></div></div>';

      html += '<div class="ai-layout"><div class="dash-col" id="ai-main">';
      if (this.tab === 'ask') html += this.askHTML();
      else if (this.tab === 'summary') html += this.summaryHTML();
      else html += this.polishHTML();
      html += '</div>';
      html += '<div class="dash-col">';
      html += '<div class="card ai-side-card"><div class="card-hd"><div><h3>运行模式</h3><p>' + (KB.ai.isEnabled() ? '大模型增强已启用' : '本地推理 · 数据不出设备') + '</p></div></div><div class="card-bd" style="padding-top:12px">' +
        '<div class="ai-mode">' + U.icon(KB.ai.isEnabled() ? 'spark' : 'db') + '<span>' + (KB.ai.isEnabled() ? '<b>' + esc(S().state.settings.ai.model) + '</b> · 仅发送当前问题相关的经历摘要' : '<b>本地规则引擎</b> · 零网络请求') + '</span></div>' +
        '<div class="divider"></div><div class="row" style="justify-content:space-between"><span class="small muted">可检索经历</span><b>' + S().activeEvents().length + ' 条</b></div>' +
        '<div class="row" style="justify-content:space-between;margin-top:6px"><span class="small muted">知识关联</span><b>' + S().stats().links + ' 条</b></div>' +
        '<a class="btn soft block sm" style="margin-top:12px" href="#/settings?section=ai">配置大模型增强</a></div></div>';

      html += '<div class="card ai-side-card"><div class="card-hd"><div><h3>你可以这样问</h3><p>自然语言即可，不需要记筛选条件</p></div></div><div class="card-bd" style="padding-top:12px"><div class="suggest-list">' +
        SUGGESTIONS.map(function (q) { return '<button class="suggest-q" data-suggest="' + esc(q) + '">' + U.icon('spark') + '<span>' + esc(q) + '</span></button>'; }).join('') +
        '</div></div></div>';

      html += '<div class="card ai-side-card"><div class="card-hd"><div><h3>隐私说明</h3></div></div><div class="card-bd" style="padding-top:12px"><p class="small muted" style="line-height:1.75">所有经历默认保存在浏览器本地数据库。启用大模型后，仅在你主动提问或生成总结时，将与问题相关的经历摘要发送到你配置的接口；不包含附件原文件。</p></div></div>';
      html += '</div></div>';
      return html;
    },

    askHTML: function () {
      return '<div class="card chat-card"><div class="chat-head"><span class="ai-avatar">' + U.icon('spark') + '</span><div style="flex:1"><b>青途助手</b><small>' + (KB.ai.isEnabled() ? '大模型增强 · ' + esc(S().state.settings.ai.model) : '本地引擎 · 即时响应') + '</small></div>' +
        '<span class="badge brand">在线</span></div>' +
        '<div class="chat-scroll" id="chat-scroll">' + this.messagesHTML() + '</div>' +
        '<div class="composer"><div class="composer-box"><textarea id="chat-input" rows="1" placeholder="问点什么，比如：我大三下参加过哪些竞赛？"></textarea>' +
        '<button class="btn primary" id="chat-send" aria-label="发送">' + U.icon('arrow-r') + '</button></div>' +
        '<div class="composer-hint"><span>Enter 发送 · Shift + Enter 换行</span><span class="spacer"></span><span>基于 ' + S().activeEvents().length + ' 条本地记录</span></div></div></div>';
    },

    messagesHTML: function () {
      const self = this;
      let h = this.messages.map(function (m) {
        if (m.role === 'user') {
          return '<div class="msg user"><span class="who">我</span><div class="msg-bubble">' + esc(m.text).replace(/\n/g, '<br>') + '</div></div>';
        }
        return '<div class="msg ai"><span class="who">' + U.icon('spark', 'sm') + '</span><div class="msg-bubble"><div class="md">' + KB.md.render(m.text) + '</div>' +
          ((m.events || []).length ? '<div class="row wrap" style="margin-top:8px;gap:4px">' + m.events.slice(0, 6).map(function (e) {
            return '<button class="ev-ref" data-event="' + e.id + '">' + U.icon('file', 'sm') + esc(U.truncate(e.title, 20)) + '</button>';
          }).join('') + '</div>' : '') +
          (m.mode === 'llm' ? '<div class="small muted" style="margin-top:8px;font-size:10px">由 ' + esc(S().state.settings.ai.model) + ' 生成</div>' : '') +
          '</div></div>';
      }).join('');
      if (this.pending) {
        h += '<div class="msg ai"><span class="who">' + U.icon('spark', 'sm') + '</span><div class="msg-bubble"><span class="ocr-status"><span class="spin"></span>正在翻你的经历库…</span></div></div>';
      }
      return h;
    },

    mount: function (el, params) {
      const self = this;
      const tabs = el.querySelector('#ai-tabs');
      if (tabs) tabs.addEventListener('click', function (e) {
        const b = e.target.closest('[data-tab]');
        if (!b) return;
        KB.app.go('#/assistant?tab=' + b.getAttribute('data-tab'));
      });
      U.$$('[data-suggest]', el).forEach(function (b) {
        b.addEventListener('click', function () {
          if (self.tab !== 'ask') { KB.app.go('#/assistant?tab=ask'); setTimeout(function () { self.send(b.getAttribute('data-suggest')); }, 80); }
          else self.send(b.getAttribute('data-suggest'));
        });
      });
      if (this.tab === 'ask') this.mountChat(el);
      if (this.tab === 'summary') this.mountSummary(el);
      if (this.tab === 'polish') this.mountPolish(el);
    },

    mountChat: function (el) {
      const self = this;
      const input = el.querySelector('#chat-input');
      const send = el.querySelector('#chat-send');
      const scroll = el.querySelector('#chat-scroll');
      scroll.scrollTop = scroll.scrollHeight;
      function doSend() {
        const q = input.value.trim();
        if (!q) return;
        input.value = ''; input.style.height = 'auto';
        self.send(q);
      }
      send.addEventListener('click', doSend);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); doSend(); }
      });
      input.addEventListener('input', function () {
        input.style.height = 'auto';
        input.style.height = Math.min(120, input.scrollHeight) + 'px';
      });
      input.focus();
    },

    send: async function (q) {
      q = String(q || '').trim();
      if (!q) return;
      this.messages.push({ role: 'user', text: q });
      this.pending = true;
      const scroll = document.getElementById('chat-scroll');
      if (scroll) { scroll.innerHTML = this.messagesHTML(); scroll.scrollTop = scroll.scrollHeight; }
      const local = KB.ai.askLocal(q);
      let text = local.text, mode = 'local', events = local.events || [];
      if (KB.ai.isEnabled()) {
        try {
          const ctx = (events.length ? events : KB.store.events({}).slice(0, 12)).map(function (e) {
            return {
              title: e.title, date: e.date, category: (KB.store.category(e.categoryId) || {}).name,
              level: e.fields.level || '', role: e.fields.role || '', summary: U.truncate(KB.md.plain(e.summary || e.fields.output || e.fields.duty || ''), 160)
            };
          });
          const llm = await KB.ai.enrich('ask', { context: JSON.stringify(ctx), question: q });
          if (llm) { text = llm; mode = 'llm'; }
        } catch (err) {
          U.toast(err.message || '大模型请求失败，已回退到本地引擎', 'error');
        }
      }
      this.messages.push({ role: 'ai', text: text, events: events, mode: mode });
      this.pending = false;
      const sc = document.getElementById('chat-scroll');
      if (sc) { sc.innerHTML = this.messagesHTML(); sc.scrollTo({ top: sc.scrollHeight, behavior: 'smooth' }); }
    },

    summaryHTML: function () {
      const store = S();
      return '<div class="card"><div class="chart-head"><div><h3>学期成长总结</h3><p>从记录里提炼成果、数据与下一步，可导出为复盘材料。</p></div>' +
        '<div class="chart-tools"><select class="select mini" id="sum-term" style="width:132px">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (t) {
          return '<option value="' + t + '"' + (Number(V.assistant.summaryTerm) === t ? ' selected' : '') + '>' + U.termLabel(t) + '</option>';
        }).join('') + '</select><button class="btn sm primary" id="sum-gen">' + U.icon('wand', 'sm') + '生成</button></div></div>' +
        '<div class="card-bd" style="padding-top:14px"><div id="sum-body"></div></div>' +
        '<div class="card-head" style="display:flex;align-items:center;gap:8px;padding:0 22px 18px;flex-wrap:wrap">' +
        '<button class="btn sm" id="sum-copy">' + U.icon('copy', 'sm') + '复制</button>' +
        '<button class="btn sm" id="sum-md">' + U.icon('download', 'sm') + 'Markdown</button>' +
        '<button class="btn sm" id="sum-pdf">' + U.icon('printer', 'sm') + '打印 / PDF</button>' +
        (KB.ai.isEnabled() ? '<button class="btn sm soft" id="sum-llm">' + U.icon('spark', 'sm') + '用大模型重写</button>' : '') +
        '<span class="spacer" style="flex:1"></span><a class="btn sm ghost" href="#/goals">目标报告 →</a></div></div>';
    },

    mountSummary: function (el) {
      const self = this;
      const gen = el.querySelector('#sum-gen');
      gen.addEventListener('click', function () {
        self.summaryTerm = Number(el.querySelector('#sum-term').value);
        self.renderSummary();
      });
      el.querySelector('#sum-term').addEventListener('change', function () {
        self.summaryTerm = Number(this.value);
        self.renderSummary();
      });
      el.querySelector('#sum-copy').addEventListener('click', function () {
        U.copyText(self._lastSummary || '').then(function (ok) { U.toast(ok ? '总结已复制' : '复制失败'); });
      });
      el.querySelector('#sum-md').addEventListener('click', function () {
        if (!self._lastSummary) return;
        const info = U.semesterInfo(self.summaryTerm, S().state.profile.enrollYear);
        KB.export.markdown(self._lastSummary, '青途_学期总结_' + info.short + '.md');
      });
      el.querySelector('#sum-pdf').addEventListener('click', function () {
        if (!self._lastSummary) return;
        const info = U.semesterInfo(self.summaryTerm, S().state.profile.enrollYear);
        KB.export.printDoc({ title: '学期成长总结 · ' + info.short, subtitle: (S().state.profile.name || '') + ' · ' + info.academicYear + ' ' + info.termName, landscape: false, body: '<div class="rpt">' + KB.md.render(self._lastSummary) + '</div>' });
      });
      const llmBtn = el.querySelector('#sum-llm');
      if (llmBtn) llmBtn.addEventListener('click', async function () {
        const info = U.semesterInfo(self.summaryTerm, S().state.profile.enrollYear);
        const events = S().termEvents(self.summaryTerm).map(function (e) {
          return { title: e.title, date: e.date, category: (S().category(e.categoryId) || {}).name, level: e.fields.level || '', role: e.fields.role || '', summary: U.truncate(KB.md.plain(e.summary || e.fields.output || e.fields.duty || ''), 180) };
        });
        llmBtn.disabled = true; llmBtn.textContent = '生成中…';
        try {
          const md = await KB.ai.enrich('summary', JSON.stringify({ term: info.short, events: events }));
          if (md) {
            self._lastSummary = md;
            el.querySelector('#sum-body').innerHTML = '<div class="md report-box">' + KB.md.render(md) + '</div>';
            U.toast('已用大模型重写');
          }
        } catch (e) { U.toast(e.message || '生成失败', 'error'); }
        llmBtn.disabled = false; llmBtn.innerHTML = U.icon('spark', 'sm') + '用大模型重写';
      });
      this.renderSummary();
    },

    renderSummary: function () {
      const body = document.getElementById('sum-body');
      if (!body) return;
      const md = KB.ai.summary(this.summaryTerm);
      this._lastSummary = md;
      const display = md.replace(/^##[^\n]*\n+/, '');
      body.innerHTML = '<div class="report-head"><div><h2>' + U.semesterInfo(this.summaryTerm, S().state.profile.enrollYear).short + ' · 成长总结</h2><p>' + S().state.profile.name + ' · ' + S().state.profile.major + '</p></div><span class="badge outline">' + S().termEvents(this.summaryTerm).length + ' 条记录</span></div><div class="md report-box">' + KB.md.render(display) + '</div>';
    },

    polishHTML: function () {
      const store = S();
      const events = store.events({}).slice();
      const selected = store.event(this.polishEventId) || events[0];
      return '<div class="card"><div class="chart-head"><div><h3>经历润色</h3><p>把原始记录改写成 STAR 表述或简历要点，事实不变，表达更有结构。</p></div></div>' +
        '<div class="card-bd" style="padding-top:14px"><div class="field"><label>选择一段经历</label><select class="select" id="polish-event">' +
        events.map(function (e) { return '<option value="' + e.id + '"' + (selected && selected.id === e.id ? ' selected' : '') + '>' + U.fmtDate(e.date, 'ym') + ' · ' + esc(U.truncate(e.title, 34)) + '</option>'; }).join('') +
        '</select></div>' +
        '<div class="row wrap" style="margin-top:10px;gap:6px"><button class="btn sm primary" id="polish-star">' + U.icon('wand', 'sm') + '生成 STAR 表述</button>' +
        '<button class="btn sm" id="polish-resume">' + U.icon('file', 'sm') + '生成简历要点</button>' +
        (KB.ai.isEnabled() ? '<button class="btn sm soft" id="polish-llm">' + U.icon('spark', 'sm') + '大模型润色</button>' : '') +
        '<span class="spacer" style="flex:1"></span><button class="btn sm ghost" id="polish-original">查看原始记录</button></div>' +
        '<div id="polish-meta" class="callout" style="margin-top:12px"></div>' +
        '<textarea class="textarea" id="polish-out" style="margin-top:12px;min-height:320px;line-height:1.85" placeholder="选择上方按钮生成结果，可直接编辑后复制。"></textarea>' +
        '<div class="row" style="margin-top:10px"><button class="btn sm" id="polish-copy">' + U.icon('copy', 'sm') + '复制结果</button><span class="spacer" style="flex:1"></span><span class="small muted">建议保留数字与具体动作，删掉形容词。</span></div>' +
        '</div></div>';
    },

    mountPolish: function (el) {
      const self = this;
      const sel = el.querySelector('#polish-event');
      const out = el.querySelector('#polish-out');
      const meta = el.querySelector('#polish-meta');
      function current() { return S().event(sel.value) || null; }
      function paintMeta() {
        const e = current();
        if (!e) { meta.innerHTML = '还没有可润色的经历。'; return; }
        const c = S().category(e.categoryId);
        meta.innerHTML = '<div><b>' + esc(e.title) + '</b><br><span class="muted">' + (c ? esc(c.name) : '') + ' · ' + U.fmtDate(e.date, 'long') + (e.fields.level ? ' · ' + esc(e.fields.level) : '') + ' · ' + S().tagNames(e).map(function (t) { return '#' + t; }).join(' ') + '</span></div>';
      }
      function generate(kind) {
        const e = current();
        if (!e) return;
        if (kind === 'resume') {
          out.value = KB.ai.resumeBullet(e) + '\n\n' + (e.fields.output ? '补充素材：' + KB.md.plain(e.fields.output) : '');
        } else {
          out.value = KB.ai.star(e);
        }
        U.toast('已生成，可继续编辑');
      }
      sel.addEventListener('change', function () { self.polishEventId = sel.value; paintMeta(); out.value = ''; });
      el.querySelector('#polish-star').addEventListener('click', function () { generate('star'); });
      el.querySelector('#polish-resume').addEventListener('click', function () { generate('resume'); });
      el.querySelector('#polish-copy').addEventListener('click', function () {
        if (!out.value.trim()) { U.toast('还没有结果', 'warn'); return; }
        U.copyText(out.value).then(function (ok) { U.toast(ok ? '已复制到剪贴板' : '复制失败'); });
      });
      el.querySelector('#polish-original').addEventListener('click', function () {
        const e = current();
        if (e) KB.views.events.openDetail(e.id);
      });
      const llm = el.querySelector('#polish-llm');
      if (llm) llm.addEventListener('click', async function () {
        const e = current();
        if (!e) return;
        const payload = JSON.stringify({
          title: e.title, date: e.date, category: (S().category(e.categoryId) || {}).name,
          fields: e.fields, summary: e.summary, tags: S().tagNames(e)
        });
        llm.disabled = true; llm.textContent = '润色中…';
        try {
          const txt = await KB.ai.enrich('star', payload);
          if (txt) out.value = txt;
          U.toast('大模型润色完成');
        } catch (err) { U.toast(err.message || '润色失败', 'error'); }
        llm.disabled = false; llm.innerHTML = U.icon('spark', 'sm') + '大模型润色';
      });
      paintMeta();
      generate('star');
    }
  };
})(window.KB);

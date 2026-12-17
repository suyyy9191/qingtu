/* ============================================================
   青途 · data model + store
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;

  const ABILITY_DIMS = [
    { key: 'tech', name: '专业技能', short: '专业', desc: '设计建模、工程实现、工具掌握' },
    { key: 'research', name: '科研能力', short: '科研', desc: '问题发现、实验分析、论文专利' },
    { key: 'organize', name: '组织能力', short: '组织', desc: '统筹规划、团队管理、项目推进' },
    { key: 'communicate', name: '沟通表达', short: '表达', desc: '汇报答辩、协作沟通、文字输出' },
    { key: 'practice', name: '实践能力', short: '实践', desc: '落地执行、实习实践、社会服务' }
  ];
  const TERM_NAMES = U.TERM_SHORT;

  const CATEGORY_SEED = [
    { id: 'academic', name: '学业课程', icon: 'book', color: '#4a76c9', desc: '课程成绩、知识收获与课程项目', fields: [
      { key: 'courseName', label: '课程名称', type: 'text', placeholder: '如：机械原理' },
      { key: 'score', label: '成绩 / 绩点', type: 'text', placeholder: '如：92 / 4.2' },
      { key: 'credit', label: '学分', type: 'number', placeholder: '如：4' },
      { key: 'knowledge', label: '收获知识点', type: 'textarea', placeholder: '这门课让你掌握了什么？' },
      { key: 'relatedProject', label: '关联项目', type: 'text', placeholder: '课程设计 / 关联竞赛' }
    ] },
    { id: 'competition', name: '学科竞赛', icon: 'award', color: '#dd7a34', desc: '赛事、奖项、角色与核心产出', fields: [
      { key: 'level', label: '奖项等级', type: 'select', options: U.LEVELS },
      { key: 'role', label: '担任角色', type: 'text', placeholder: '队长 / 结构设计 / 答辩手' },
      { key: 'organizer', label: '主办单位', type: 'text', placeholder: '如：教育部高等教育司' },
      { key: 'teammates', label: '队友信息', type: 'text', placeholder: '姓名、分工' },
      { key: 'output', label: '核心产出', type: 'textarea', placeholder: '作品、方案、数据、排名…' }
    ] },
    { id: 'research', name: '科研项目', icon: 'layers', color: '#7a63bd', desc: '大创、课题、论文与专利', fields: [
      { key: 'level', label: '项目级别', type: 'select', options: ['国家级', '省级', '校级', '院级', '实验室课题', '其他'] },
      { key: 'role', label: '承担角色', type: 'text', placeholder: '负责人 / 核心成员' },
      { key: 'advisor', label: '指导教师', type: 'text', placeholder: '姓名 / 职称' },
      { key: 'period', label: '项目周期', type: 'text', placeholder: '2024.03 – 2025.06' },
      { key: 'stage', label: '当前阶段', type: 'select', options: ['申报中', '进行中', '已结题', '已发表', '已授权'] },
      { key: 'outcome', label: '成果产出', type: 'textarea', placeholder: '论文、专利、软著、样机…' }
    ] },
    { id: 'internship', name: '实习实践', icon: 'briefcase', color: '#2f9384', desc: '企业实习、社会实践与志愿服务', fields: [
      { key: 'org', label: '单位 / 组织', type: 'text', placeholder: '如：三一重工股份有限公司' },
      { key: 'position', label: '岗位 / 角色', type: 'text', placeholder: '结构设计实习生' },
      { key: 'period', label: '起止时间', type: 'text', placeholder: '2025.07 – 2025.09' },
      { key: 'duty', label: '主要职责', type: 'textarea', placeholder: '负责什么？用到什么方法？' },
      { key: 'result', label: '成果量化', type: 'textarea', placeholder: '用数字说明结果，如效率提升 18%' },
      { key: 'mentor', label: '证明人 / 导师', type: 'text', placeholder: '姓名 · 联系方式' }
    ] },
    { id: 'studentwork', name: '学生工作', icon: 'users', color: '#c65f83', desc: '班委、社团、学生会与组织经历', fields: [
      { key: 'org', label: '组织 / 部门', type: 'text', placeholder: '如：院学生会科技部' },
      { key: 'position', label: '职务', type: 'text', placeholder: '部长 / 班长' },
      { key: 'period', label: '任职时间', type: 'text', placeholder: '2024.09 – 2025.06' },
      { key: 'duty', label: '主要工作', type: 'textarea', placeholder: '策划了哪些活动？' },
      { key: 'impact', label: '影响与数据', type: 'text', placeholder: '覆盖人数、活动场次、满意度' }
    ] },
    { id: 'honor', name: '荣誉奖项', icon: 'star', color: '#bd9322', desc: '奖学金、荣誉称号与表彰', fields: [
      { key: 'level', label: '奖项级别', type: 'select', options: ['国家级', '省级', '市级', '校级', '院级'] },
      { key: 'issuer', label: '颁奖单位', type: 'text', placeholder: '如：学生工作部' },
      { key: 'scope', label: '评选范围', type: 'text', placeholder: '专业前 5% / 全院 2 人' },
      { key: 'proof', label: '佐证材料', type: 'text', placeholder: '证书编号 / 文件名称' }
    ] },
    { id: 'skill', name: '技能证书', icon: 'check', color: '#4b9459', desc: '语言、软件、职业资格与技能', fields: [
      { key: 'issuer', label: '颁发机构', type: 'text', placeholder: '如：教育部考试中心' },
      { key: 'level', label: '等级 / 分数', type: 'text', placeholder: 'CET-6 · 542' },
      { key: 'validUntil', label: '有效期至', type: 'text', placeholder: '长期有效 / 2027.06' },
      { key: 'proof', label: '证书编号', type: 'text', placeholder: '可选' }
    ] },
    { id: 'life', name: '生活成长', icon: 'heart', color: '#74838e', desc: '阅读、运动、旅行与自我突破', fields: [
      { key: 'kind', label: '类型', type: 'select', options: ['阅读', '运动', '旅行', '兴趣', '公益', '其他'] },
      { key: 'gains', label: '收获与反思', type: 'textarea', placeholder: '这段经历改变了你什么？' },
      { key: 'place', label: '地点 / 场景', type: 'text', placeholder: '可选' }
    ] }
  ];

  const CAT_WEIGHTS = {
    academic: { tech: .7, research: .3 },
    competition: { tech: .5, practice: .5, communicate: .25, organize: .2 },
    research: { research: .9, tech: .4 },
    internship: { practice: .7, tech: .35, communicate: .3 },
    studentwork: { organize: .9, communicate: .6 },
    honor: { tech: .25, research: .25, organize: .25, communicate: .25, practice: .25 },
    skill: { tech: .8, practice: .2 },
    life: { communicate: .2, practice: .35 }
  };
  const KEYWORD_ABILITIES = [
    { re: /队长|负责人|主席|部长|班长|统筹|组织|策划/, dims: { organize: .7, communicate: .3 } },
    { re: /答辩|宣讲|汇报|展示|路演|讲解|主持/, dims: { communicate: .7 } },
    { re: /论文|专利|实验|仿真|数据分析|课题|科研/, dims: { research: .6 } },
    { re: /建模|设计|编程|开发|结构|电路|加工|算法|SolidWorks|CAD|Python|MATLAB/i, dims: { tech: .6 } },
    { re: /实习|实践|志愿|支教|调研|落地|生产/, dims: { practice: .55 } },
    { re: /奖学金|三好|优秀|标兵/, dims: { tech: .15, research: .15, organize: .15, communicate: .15, practice: .15 } }
  ];

  const S = KB.store = {
    state: null,
    ready: false,
    mode: 'memory',
    _subs: [],
    _saveTimer: null,
    _saving: false,

    /* ---------------- init ---------------- */
    init: async function () {
      const mode = await KB.db.init();
      this.mode = mode;
      let state = await KB.db.getState();
      if (!state) {
        state = KB.seed.build();
        state.meta = Object.assign({}, state.meta, { demo: true, firstRun: new Date().toISOString() });
      }
      this.state = this._normalize(state);
      if (this.state.meta.demo && !this.state.meta.demoFiles) {
        await this._seedDemoFiles();
      }
      await KB.db.setState(this.state);
      this.ready = true;
      this.emit();
      return this.state;
    },

    _seedDemoFiles: async function () {
      const demoName = this.state.profile.name || '林知远';
      const demoSchool = this.state.profile.school || '江南理工大学';
      const makeCert = function (opts) {
        const canvas = document.createElement('canvas');
        canvas.width = 960; canvas.height = 640;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fdfaf0'; ctx.fillRect(0, 0, 960, 640);
        ctx.strokeStyle = '#b89a5a'; ctx.lineWidth = 3; ctx.strokeRect(28, 28, 904, 584);
        ctx.strokeStyle = '#d8c69a'; ctx.lineWidth = 1; ctx.strokeRect(40, 40, 880, 560);
        ctx.fillStyle = '#b89a5a'; ctx.font = '600 13px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('C E R T I F I C A T E', 480, 104);
        ctx.fillStyle = '#1e4d3f'; ctx.font = '600 48px "Songti SC","SimSun",serif';
        ctx.fillText('荣  誉  证  书', 480, 186);
        ctx.strokeStyle = '#b89a5a'; ctx.beginPath(); ctx.moveTo(390, 212); ctx.lineTo(570, 212); ctx.stroke();
        ctx.fillStyle = '#2b332e'; ctx.font = '20px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.fillText('兹有  ' + demoName + '  同学', 480, 275);
        // wrap event name
        const max = 700;
        let line = '', lines = [];
        for (const ch of opts.event) {
          if (ctx.measureText(line + ch).width > max) { lines.push(line); line = ch; }
          else line += ch;
        }
        if (line) lines.push(line);
        let y = 330;
        ctx.font = '22px "PingFang SC","Microsoft YaHei",sans-serif';
        lines.forEach(function (l, i) {
          ctx.fillText((i === 0 ? '在「' : '') + l + (i === lines.length - 1 ? '」中' : ''), 480, y);
          y += 36;
        });
        ctx.fillStyle = '#8a5a12'; ctx.font = '600 26px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.fillText('荣获  ' + opts.level, 480, y + 18);
        ctx.fillStyle = '#5b665f'; ctx.font = '17px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.fillText('特发此证，以资鼓励', 480, y + 66);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#3c453f'; ctx.font = '17px "PingFang SC","Microsoft YaHei",sans-serif';
        ctx.fillText(opts.issuer, 610, 540);
        ctx.fillText(opts.date, 610, 570);
        // seal
        ctx.strokeStyle = 'rgba(176, 58, 46, .72)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(818, 512, 52, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(176, 58, 46, .8)'; ctx.font = '600 16px "Songti SC","SimSun",serif'; ctx.textAlign = 'center';
        ctx.fillText(demoSchool, 818, 506); ctx.font = '11px "PingFang SC",sans-serif'; ctx.fillText('学生工作部', 818, 528);
        return canvas.toDataURL('image/png');
      };
      const samples = [
        { ev: 'ev-12', id: 'file-demo-12', name: '成图大赛国赛证书.png', event: '全国大学生先进成图技术与产品信息建模创新大赛', level: '国家级二等奖', issuer: '中国图学学会', date: '2024 年 8 月' },
        { ev: 'ev-15', id: 'file-demo-15', name: '工创赛省赛证书.png', event: '中国大学生工程实践与创新能力大赛', level: '省级一等奖', issuer: '教育部工程训练教学指导委员会', date: '2026 年 10 月' },
        { ev: 'ev-30', id: 'file-demo-30', name: '国家励志奖学金证书.png', event: '国家励志奖学金', level: '国家级荣誉', issuer: '教育部 · 学生工作部', date: '2024 年 11 月' }
      ];
      for (const s of samples) {
        const event = this.state.events.find(function (e) { return e.id === s.ev; });
        if (!event) continue;
        try {
          const dataUrl = makeCert(s);
          const rec = { id: s.id, name: s.name, type: 'image/png', size: Math.round(dataUrl.length * .75), kind: 'image', dataUrl: dataUrl };
          await KB.db.putFile(rec);
          if (!(event.attachments || []).some(function (a) { return a.id === s.id; })) {
            event.attachments.push({ id: s.id, name: s.name, type: 'image/png', size: rec.size, kind: 'image' });
          }
        } catch (e) { console.warn('demo attachment failed', e); }
      }
      this.state.meta.demoFiles = true;
    },

    _normalize: function (s) {
      s = s && typeof s === 'object' ? s : {};
      s.version = s.version || 1;
      s.profile = Object.assign({
        name: '同学', school: '', major: '', enrollYear: new Date().getFullYear() - 1,
        gradYear: new Date().getFullYear() + 3, bio: '', email: ''
      }, s.profile || {});
      s.profile.enrollYear = Number(s.profile.enrollYear) || new Date().getFullYear() - 1;
      s.categories = Array.isArray(s.categories) && s.categories.length ? s.categories : JSON.parse(JSON.stringify(CATEGORY_SEED));
      s.events = Array.isArray(s.events) ? s.events : [];
      s.tags = Array.isArray(s.tags) ? s.tags : [];
      s.goals = Array.isArray(s.goals) ? s.goals : [];
      s.settings = Object.assign({
        theme: 'auto',
        ai: { enabled: false, baseURL: 'https://api.deepseek.com/v1', model: 'deepseek-chat', key: '', temperature: .5 },
        ocr: { enabled: false, lang: 'chi_sim' },
        view: { events: 'list', viz: 'fishbone' }
      }, s.settings || {});
      s.meta = Object.assign({ demo: false }, s.meta || {});
      s.events.forEach(function (e) {
        e.id = e.id || U.uid('ev');
        e.fields = e.fields || {};
        e.tags = (e.tags || []).map(function (t) {
          if (s.tags.some(function (x) { return x.id === t; })) return t;
          const found = s.tags.find(function (x) { return x.name === t; });
          if (found) return found.id;
          const nt = { id: 'tag-' + Math.random().toString(36).slice(2, 8), name: String(t), parentId: null };
          s.tags.push(nt);
          return nt.id;
        });
        e.attachments = e.attachments || [];
        e.links = e.links || [];
        e.abilities = e.abilities || [];
        e.favorite = !!e.favorite;
        e.deletedAt = e.deletedAt || null;
        e.createdAt = e.createdAt || U.nowISO();
        e.updatedAt = e.updatedAt || e.createdAt;
      });
      s.goals.forEach(function (g) {
        g.id = g.id || U.uid('goal');
        g.term = g.term === undefined ? 0 : Number(g.term) || 0;
        g.target = Number(g.target) || 1;
        g.createdAt = g.createdAt || U.nowISO();
      });
      return s;
    },

    emit: function () {
      this._subs.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
    },
    on: function (fn) { this._subs.push(fn); return function () { S._subs = S._subs.filter(function (x) { return x !== fn; }); }; },

    save: function (immediate) {
      const self = this;
      if (!this.state) return;
      this.state.updatedAt = U.nowISO();
      this.emit();
      clearTimeout(this._saveTimer);
      const run = function () {
        self._saving = true;
        KB.db.setState(self.state).then(function () {
          self._saving = false;
          document.dispatchEvent(new CustomEvent('kb:save', { detail: { ok: true, mode: self.mode } }));
        }).catch(function (err) {
          self._saving = false;
          U.toast(err.message || '本地保存失败', 'error');
          document.dispatchEvent(new CustomEvent('kb:save', { detail: { ok: false, error: err } }));
        });
      };
      if (immediate) run(); else this._saveTimer = setTimeout(run, 260);
    },

    /* ---------------- getters ---------------- */
    category: function (id) { return this.state.categories.find(function (c) { return c.id === id; }) || null; },
    tag: function (id) { return this.state.tags.find(function (t) { return t.id === id; }) || null; },
    event: function (id) { return this.state.events.find(function (e) { return e.id === id; }) || null; },
    goal: function (id) { return this.state.goals.find(function (g) { return g.id === id; }) || null; },
    tagName: function (id) { const t = this.tag(id); return t ? t.name : id; },
    tagNames: function (ev) { return (ev.tags || []).map(function (id) { return S.tagName(id); }); },
    eventTerm: function (ev) { return U.semesterOf(ev.date, this.state.profile.enrollYear) || 1; },
    termOf: function (date) { return U.semesterOf(date, this.state.profile.enrollYear) || 1; },
    currentTerm: function () { return U.currentSemester(this.state.profile.enrollYear); },
    categoryColor: function (id) { const c = this.category(id); return c ? c.color : 'var(--brand)'; },
    activeEvents: function () {
      return this.state.events.filter(function (e) { return !e.deletedAt; });
    },
    trashEvents: function () {
      return this.state.events.filter(function (e) { return !!e.deletedAt; })
        .sort(function (a, b) { return String(b.deletedAt || '').localeCompare(String(a.deletedAt || '')); });
    },
    trashCount: function () {
      return this.state.events.filter(function (e) { return !!e.deletedAt; }).length;
    },
    trashBytes: function () {
      return U.sum(this.trashEvents(), function (e) {
        return U.sum(e.attachments || [], function (a) { return a.size || 0; });
      });
    },

    events: function (opts) {
      opts = opts || {};
      let list = this.state.events.filter(function (e) {
        if (opts.trash) return !!e.deletedAt;
        if (opts.includeDeleted) return true;
        return !e.deletedAt;
      });
      if (opts.categoryId && opts.categoryId !== 'all') list = list.filter(function (e) { return e.categoryId === opts.categoryId; });
      if (opts.term && opts.term !== 'all') list = list.filter(function (e) { return S.eventTerm(e) === Number(opts.term); });
      if (opts.tag) {
        list = list.filter(function (e) {
          return (e.tags || []).some(function (tid) {
            if (tid === opts.tag) return true;
            const t = S.tag(tid);
            return t && t.parentId === opts.tag;
          });
        });
      }
      if (opts.favorite) list = list.filter(function (e) { return e.favorite; });
      if (opts.q) {
        const q = String(opts.q).toLowerCase();
        list = list.filter(function (e) { return S.searchText(e).toLowerCase().indexOf(q) >= 0; });
      }
      if (opts.sort === 'date-asc') list.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
      else if (opts.sort === 'created') list.sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); });
      else if (opts.sort === 'deleted') list.sort(function (a, b) { return String(b.deletedAt).localeCompare(String(a.deletedAt)); });
      else if (opts.sort === 'title') list.sort(function (a, b) { return String(a.title).localeCompare(String(b.title), 'zh'); });
      else list.sort(U.byDateDesc);
      return list;
    },

    searchText: function (ev) {
      const cat = S.category(ev.categoryId);
      const fieldText = Object.keys(ev.fields || {}).map(function (k) { return ev.fields[k]; }).join(' ');
      return [ev.title, ev.summary, cat ? cat.name : '', S.tagNames(ev).join(' '), fieldText].join(' ');
    },

    search: function (q, limit) {
      q = String(q || '').trim();
      if (!q) return [];
      const words = q.toLowerCase().split(/\s+/).filter(Boolean);
      const out = [];
      this.state.events.forEach(function (e) {
        if (e.deletedAt) return;
        const title = String(e.title || '').toLowerCase();
        const tags = S.tagNames(e).join(' ').toLowerCase();
        const text = S.searchText(e).toLowerCase();
        let score = 0, hit = true;
        words.forEach(function (w) {
          if (title.indexOf(w) >= 0) score += 12;
          else if (tags.indexOf(w) >= 0) score += 7;
          else if (text.indexOf(w) >= 0) score += 3;
          else hit = false;
        });
        if (hit) out.push({ event: e, score: score });
      });
      out.sort(function (a, b) { return b.score - a.score; });
      return out.slice(0, limit || 8);
    },

    /* ---------------- events ---------------- */
    addEvent: function (data) {
      const now = U.nowISO();
      const ev = Object.assign({
        id: U.uid('ev'), categoryId: 'academic', title: '未命名经历', date: U.todayISO(),
        summary: '', fields: {}, tags: [], attachments: [], links: [], abilities: [], favorite: false,
        deletedAt: null, createdAt: now, updatedAt: now
      }, data);
      ev.id = U.uid('ev');
      this.state.events.unshift(ev);
      this.save();
      return ev;
    },
    updateEvent: function (id, patch) {
      const ev = this.event(id);
      if (!ev) return null;
      Object.assign(ev, patch, { updatedAt: U.nowISO() });
      this.save();
      return ev;
    },
    removeEvent: function (id) {
      return this.trashEvent(id);
    },
    trashEvent: function (id) {
      const ev = this.event(id);
      if (!ev) return null;
      if (!ev.deletedAt) {
        ev.deletedAt = U.nowISO();
        ev.updatedAt = ev.deletedAt;
      }
      this.save(true);
      return ev;
    },
    restoreEvent: function (id) {
      const ev = this.event(id);
      if (!ev) return null;
      ev.deletedAt = null;
      ev.updatedAt = U.nowISO();
      this.save(true);
      return ev;
    },
    purgeEvent: function (id) {
      const ev = this.event(id);
      if (!ev || !ev.deletedAt) return false;
      (ev.attachments || []).forEach(function (a) { KB.db.deleteFile(a.id); });
      this.state.events = this.state.events.filter(function (e) { return e.id !== id; });
      this.state.events.forEach(function (e) {
        e.links = (e.links || []).filter(function (l) { return l.targetId !== id; });
      });
      this.save(true);
      return true;
    },
    emptyTrash: function () {
      const trash = this.trashEvents();
      if (!trash.length) return 0;
      const ids = new Set(trash.map(function (e) { return e.id; }));
      trash.forEach(function (ev) {
        (ev.attachments || []).forEach(function (a) { KB.db.deleteFile(a.id); });
      });
      this.state.events = this.state.events.filter(function (e) { return !ids.has(e.id); });
      this.state.events.forEach(function (e) {
        e.links = (e.links || []).filter(function (l) { return !ids.has(l.targetId); });
      });
      this.save(true);
      return trash.length;
    },
    restoreAllTrash: function () {
      const trash = this.trashEvents();
      trash.forEach(function (ev) { ev.deletedAt = null; ev.updatedAt = U.nowISO(); });
      if (trash.length) this.save(true);
      return trash.length;
    },
    toggleFavorite: function (id) {
      const ev = this.event(id);
      if (!ev) return;
      ev.favorite = !ev.favorite;
      this.save();
    },
    addLink: function (fromId, targetId, relation) {
      const ev = this.event(fromId);
      if (!ev || fromId === targetId || ev.deletedAt) return false;
      const target = this.event(targetId);
      if (target && target.deletedAt) return false;
      if (!ev.links) ev.links = [];
      if (ev.links.some(function (l) { return l.targetId === targetId; })) return false;
      ev.links.push({ targetId: targetId, relation: relation || '相关' });
      if (target) {
        if (!target.links) target.links = [];
        if (!target.links.some(function (l) { return l.targetId === fromId; })) {
          target.links.push({ targetId: fromId, relation: relation || '相关' });
        }
      }
      this.save();
      return true;
    },
    removeLink: function (fromId, targetId) {
      const ev = this.event(fromId);
      if (ev) ev.links = (ev.links || []).filter(function (l) { return l.targetId !== targetId; });
      const t = this.event(targetId);
      if (t) t.links = (t.links || []).filter(function (l) { return l.targetId !== fromId; });
      this.save();
    },
    setLinkRelation: function (fromId, targetId, relation) {
      let changed = false;
      const ev = this.event(fromId);
      if (ev) {
        const link = (ev.links || []).find(function (l) { return l.targetId === targetId; });
        if (link && link.relation !== relation) { link.relation = relation; changed = true; }
      }
      const target = this.event(targetId);
      if (target) {
        const back = (target.links || []).find(function (l) { return l.targetId === fromId; });
        if (back && back.relation !== relation) { back.relation = relation; changed = true; }
      }
      if (changed) this.save();
      return changed;
    },

    /* ---------------- attachments ---------------- */
    saveAttachment: async function (file) {
      if (!file) throw new Error('未选择文件');
      const isImg = /^image\//.test(file.type);
      let rec = { id: U.uid('file'), name: file.name || '附件', type: file.type || 'application/octet-stream', size: file.size, createdAt: U.nowISO() };
      if (isImg) {
        try {
          const comp = await U.compressImage(file, 1500, .84);
          rec.dataUrl = comp.dataUrl;
          rec.size = Math.round(comp.dataUrl.length * .75);
          rec.width = comp.width; rec.height = comp.height;
          rec.kind = 'image';
        } catch (e) {
          rec.blob = file; rec.kind = 'image';
        }
      } else {
        const limit = this.mode === 'local' ? 1024 * 1024 : 8 * 1024 * 1024;
        if (file.size > limit) throw new Error('文件过大（上限 ' + U.bytes(limit) + '），请压缩后上传');
        rec.blob = file; rec.kind = /pdf/.test(file.type) ? 'pdf' : 'file';
      }
      if (this.mode !== 'idb' && rec.blob) {
        rec.dataUrl = await U.readFile(file);
        delete rec.blob;
      }
      await KB.db.putFile(rec);
      return { id: rec.id, name: rec.name, type: rec.type, size: rec.size, kind: rec.kind };
    },
    attachmentURL: async function (id) {
      const rec = await KB.db.getFile(id);
      return KB.db.fileURL(rec);
    },
    attachmentRecord: function (id) { return KB.db.getFile(id); },

    /* ---------------- tags ---------------- */
    addTag: function (name, parentId) {
      name = String(name || '').trim().replace(/^#/, '');
      if (!name) return null;
      const exist = this.state.tags.find(function (t) { return t.name === name; });
      if (exist) return exist;
      const tag = { id: U.uid('tag'), name: name, parentId: parentId || null, createdAt: U.nowISO() };
      this.state.tags.push(tag);
      this.save();
      return tag;
    },
    renameTag: function (id, name) {
      const t = this.tag(id);
      if (!t || !name.trim()) return;
      t.name = name.trim();
      this.save();
    },
    removeTag: function (id) {
      this.state.tags = this.state.tags.filter(function (t) { return t.id !== id && t.parentId !== id; });
      this.state.events.forEach(function (e) { e.tags = (e.tags || []).filter(function (t) { return t !== id; }); });
      this.state.goals.forEach(function (g) { if (g.tagId === id) g.tagId = ''; });
      this.save();
    },
    tagUsage: function (id) {
      return this.state.events.filter(function (e) { return !e.deletedAt && (e.tags || []).indexOf(id) >= 0; }).length;
    },
    tagTree: function () {
      const parents = this.state.tags.filter(function (t) { return !t.parentId; });
      return parents.map(function (p) {
        return { tag: p, children: S.state.tags.filter(function (t) { return t.parentId === p.id; }) };
      });
    },

    /* ---------------- categories ---------------- */
    addCategory: function (data) {
      const cat = {
        id: data.id || U.uid('cat'),
        name: data.name || '新分类',
        icon: data.icon || 'layers',
        color: data.color || '#74838e',
        desc: data.desc || '自定义分类',
        fields: data.fields || [],
        custom: true
      };
      this.state.categories.push(cat);
      this.save(true);
      return cat;
    },
    updateCategory: function (id, patch) {
      const c = this.category(id);
      if (!c) return;
      Object.assign(c, patch);
      this.save(true);
    },
    removeCategory: function (id) {
      const removed = this.state.events.filter(function (e) { return e.categoryId === id; });
      removed.forEach(function (ev) {
        (ev.attachments || []).forEach(function (a) { KB.db.deleteFile(a.id); });
      });
      const ids = new Set(removed.map(function (e) { return e.id; }));
      this.state.categories = this.state.categories.filter(function (c) { return c.id !== id; });
      this.state.events = this.state.events.filter(function (e) { return e.categoryId !== id; });
      this.state.events.forEach(function (e) {
        e.links = (e.links || []).filter(function (l) { return !ids.has(l.targetId); });
      });
      this.save(true);
    },

    /* ---------------- goals ---------------- */
    addGoal: function (data) {
      const g = Object.assign({
        id: U.uid('goal'), title: '新目标', term: this.currentTerm(), categoryId: '', tagId: '',
        keyword: '', levelMin: '', target: 1, manualValue: 0, mode: 'auto', note: '', createdAt: U.nowISO()
      }, data);
      g.id = U.uid('goal');
      this.state.goals.push(g);
      this.save();
      return g;
    },
    updateGoal: function (id, patch) {
      const g = this.goal(id);
      if (!g) return;
      Object.assign(g, patch);
      this.save();
    },
    removeGoal: function (id) {
      this.state.goals = this.state.goals.filter(function (g) { return g.id !== id; });
      this.save(true);
    },
    goalProgress: function (goal) {
      if (!goal) return { current: 0, target: 1, events: [], pct: 0, done: false };
      if (goal.mode === 'manual') {
        const cur = Number(goal.manualValue) || 0;
        return { current: cur, target: goal.target || 1, events: [], pct: U.clamp(Math.round(cur / (goal.target || 1) * 100), 0, 100), done: cur >= (goal.target || 1) };
      }
      const events = this.state.events.filter(function (e) {
        if (e.deletedAt) return false;
        if (goal.term && Number(goal.term) !== 0 && S.eventTerm(e) !== Number(goal.term)) return false;
        if (goal.categoryId && e.categoryId !== goal.categoryId) return false;
        if (goal.tagId && (e.tags || []).indexOf(goal.tagId) < 0) return false;
        if (goal.keyword && S.searchText(e).toLowerCase().indexOf(String(goal.keyword).toLowerCase()) < 0) return false;
        if (goal.levelMin) {
          const lv = e.fields.level || '';
          if (U.levelRank(lv) < U.levelRank(goal.levelMin)) return false;
        }
        return true;
      });
      const target = Number(goal.target) || 1;
      return { current: events.length, target: target, events: events.sort(U.byDateDesc), pct: U.clamp(Math.round(events.length / target * 100), 0, 100), done: events.length >= target };
    },

    /* ---------------- profile / settings ---------------- */
    updateProfile: function (patch) {
      Object.assign(this.state.profile, patch);
      this.save();
    },
    updateSettings: function (patch) {
      this.state.settings = Object.assign({}, this.state.settings, patch);
      this.save();
    },
    setTheme: function (theme) {
      this.state.settings.theme = theme;
      this.save();
    },

    /* ---------------- stats ---------------- */
    stats: function () {
      const self = this;
      const evs = this.activeEvents();
      const activeIds = new Set(evs.map(function (e) { return e.id; }));
      const byCat = {}, byTerm = {}, byLevel = {};
      this.state.categories.forEach(function (c) { byCat[c.id] = 0; });
      evs.forEach(function (e) {
        byCat[e.categoryId] = (byCat[e.categoryId] || 0) + 1;
        const t = S.eventTerm(e);
        byTerm[t] = (byTerm[t] || 0) + 1;
        const lv = e.fields && e.fields.level;
        if (lv && (e.categoryId === 'competition' || e.categoryId === 'honor')) byLevel[lv] = (byLevel[lv] || 0) + 1;
      });
      const cur = this.currentTerm();
      const prev = cur - 1;
      const honors = evs.filter(function (e) { return e.categoryId === 'honor'; });
      const comps = evs.filter(function (e) { return e.categoryId === 'competition'; });
      const skills = evs.filter(function (e) { return e.categoryId === 'skill'; });
      const links = U.sum(evs, function (e) { return (e.links || []).filter(function (l) { return activeIds.has(l.targetId); }).length; }) / 2;
      const attachments = U.sum(evs, function (e) { return (e.attachments || []).length; });
      const tagsUsed = U.uniq(evs.flatMap(function (e) { return e.tags || []; })).length;
      const topTags = this.state.tags.map(function (t) {
        return { tag: t, count: S.tagUsage(t.id) };
      }).filter(function (x) { return x.count > 0; }).sort(function (a, b) { return b.count - a.count; }).slice(0, 12);
      const highAwards = comps.concat(honors).filter(function (e) { return U.levelRank(e.fields.level) >= 4; });
      return {
        total: evs.length,
        byCat: byCat,
        byTerm: byTerm,
        byLevel: byLevel,
        currentTerm: cur,
        thisTerm: byTerm[cur] || 0,
        lastTerm: byTerm[prev] || 0,
        honors: honors.length,
        competitions: comps.length,
        skills: skills.length,
        highAwards: highAwards.length,
        links: links,
        attachments: attachments,
        tagsUsed: tagsUsed,
        trash: this.trashCount(),
        trashBytes: this.trashBytes(),
        topTags: topTags,
        goals: this.state.goals.length,
        goalsDone: this.state.goals.filter(function (g) { return S.goalProgress(g).done; }).length,
        avgAbility: this.abilityScores()
      };
    },

    eventWeight: function (ev) {
      const cat = this.category(ev.categoryId);
      const text = S.searchText(ev);
      const base = Object.assign({}, CAT_WEIGHTS[cat ? cat.id : ''] || {});
      KEYWORD_ABILITIES.forEach(function (rule) {
        if (rule.re.test(text)) {
          Object.keys(rule.dims).forEach(function (k) { base[k] = (base[k] || 0) + rule.dims[k]; });
        }
      });
      (ev.abilities || []).forEach(function (k) { base[k] = (base[k] || 0) + 1.1; });
      const lv = (ev.fields && ev.fields.level) || '';
      const strength = 1 + U.levelRank(lv) * .14 + (/队长|负责人|主席|部长/.test(text) ? .35 : 0);
      Object.keys(base).forEach(function (k) { base[k] = base[k] * strength; });
      return base;
    },

    abilityScores: function (events) {
      const evs = (events || this.activeEvents()).filter(function (e) { return !e.deletedAt; });
      const raw = {};
      ABILITY_DIMS.forEach(function (d) { raw[d.key] = 0; });
      evs.forEach(function (e) {
        const w = S.eventWeight(e);
        Object.keys(w).forEach(function (k) { if (raw[k] !== undefined) raw[k] += w[k]; });
      });
      const max = Math.max.apply(null, Object.keys(raw).map(function (k) { return raw[k]; }).concat([0.001]));
      const scores = {};
      ABILITY_DIMS.forEach(function (d) {
        scores[d.key] = raw[d.key] <= 0 ? 0 : Math.round(26 + 68 * Math.sqrt(raw[d.key] / max));
      });
      return scores;
    },

    abilityRaw: function (events) {
      const evs = (events || this.activeEvents()).filter(function (e) { return !e.deletedAt; });
      const raw = {};
      ABILITY_DIMS.forEach(function (d) { raw[d.key] = 0; });
      evs.forEach(function (e) {
        const w = S.eventWeight(e);
        Object.keys(w).forEach(function (k) { if (raw[k] !== undefined) raw[k] += w[k]; });
      });
      return raw;
    },

    termEvents: function (term) {
      return this.events({ term: term });
    },

    /* ---------------- data io ---------------- */
    toJSON: async function (includeFiles) {
      const clone = JSON.parse(JSON.stringify(this.state));
      if (includeFiles) {
        const files = {};
        for (const ev of clone.events) {
          for (const a of ev.attachments || []) {
            const dataUrl = await KB.db.fileToDataURL(a.id);
            if (dataUrl) files[a.id] = { name: a.name, type: a.type, dataUrl: dataUrl };
          }
        }
        clone.files = files;
      }
      clone.exportedAt = U.nowISO();
      clone.app = '青途 QINGTU';
      return clone;
    },

    importJSON: async function (obj) {
      if (!obj || !Array.isArray(obj.events) || !Array.isArray(obj.categories)) throw new Error('文件格式不正确，需为青途导出的 JSON');
      const files = obj.files || {};
      delete obj.files;
      this.state = this._normalize(obj);
      for (const id of Object.keys(files)) {
        const f = files[id];
        if (!f || !f.dataUrl) continue;
        let blob = null;
        try {
          const res = await fetch(f.dataUrl);
          blob = await res.blob();
        } catch (e) { blob = null; }
        if (blob) await KB.db.putFile({ id: id, name: f.name, type: f.type, size: blob.size, blob: blob });
      }
      await KB.db.setState(this.state);
      this.emit();
    },

    exportMarkdown: function () {
      const self = this;
      const p = this.state.profile;
      const st = this.stats();
      const lines = [];
      lines.push('# ' + (p.name || '我') + ' · 个人成长知识库');
      lines.push('');
      lines.push('> 由青途 QINGTU 导出 · ' + U.fmtDate(U.todayISO(), 'long') + ' · 共 ' + st.total + ' 条经历');
      lines.push('');
      lines.push('## 概览');
      lines.push('');
      lines.push('| 指标 | 数值 |');
      lines.push('| --- | --- |');
      lines.push('| 记录总数 | ' + st.total + ' |');
      lines.push('| 学科竞赛 | ' + st.competitions + ' |');
      lines.push('| 荣誉奖项 | ' + st.honors + ' |');
      lines.push('| 技能证书 | ' + st.skills + ' |');
      lines.push('| 标签数量 | ' + st.tagsUsed + ' |');
      lines.push('| 目标达成 | ' + st.goalsDone + ' / ' + st.goals + ' |');
      lines.push('');
      const byTerm = U.groupBy(this.activeEvents(), function (e) { return S.eventTerm(e); });
      Object.keys(byTerm).sort(function (a, b) { return Number(a) - Number(b); }).forEach(function (t) {
        const info = U.semesterInfo(Number(t), p.enrollYear);
        lines.push('## ' + info.short + ' · ' + info.academicYear + ' ' + info.termName);
        lines.push('');
        const byCat = U.groupBy(byTerm[t], function (e) { return e.categoryId; });
        self.state.categories.forEach(function (cat) {
          const list = byCat[cat.id];
          if (!list) return;
          lines.push('### ' + cat.name);
          lines.push('');
          list.sort(U.byDateDesc).forEach(function (e) {
            lines.push('#### ' + e.title);
            lines.push('');
            lines.push('- 时间：' + U.fmtDate(e.date, 'long'));
            if (e.fields && Object.keys(e.fields).length) {
              cat.fields.forEach(function (f) {
                if (e.fields[f.key]) lines.push('- ' + f.label + '：' + e.fields[f.key]);
              });
            }
            if (e.tags && e.tags.length) lines.push('- 标签：' + S.tagNames(e).map(function (n) { return '#' + n; }).join(' '));
            if (e.summary) { lines.push(''); lines.push(e.summary); }
            lines.push('');
          });
        });
      });
      return lines.join('\n');
    },

    reset: async function (demo) {
      this.state = demo ? this._normalize(KB.seed.build()) : this._normalize({ profile: this.state.profile, categories: this.state.categories, settings: this.state.settings });
      if (demo) {
        this.state.meta.demo = true;
        this.state.meta.demoFiles = false;
      }
      await KB.db.clearAll();
      if (demo) await this._seedDemoFiles();
      await KB.db.setState(this.state);
      this.emit();
    }
  };

  S.ABILITY_DIMS = ABILITY_DIMS;
  S.CATEGORY_SEED = CATEGORY_SEED;
  S.TERM_NAMES = TERM_NAMES;
  KB.abilityName = function (key) { const d = ABILITY_DIMS.find(function (x) { return x.key === key; }); return d ? d.name : key; };
})(window.KB);

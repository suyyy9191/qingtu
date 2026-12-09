/* ============================================================
   青途 · growth assistant (local reasoning engine + optional LLM)
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;
  const S = function () { return KB.store; };
  const DIMS = KB.store.ABILITY_DIMS;

  const CAT_WORDS = [
    { re: /奖学金|荣誉|称号|三好|优秀|表彰|获奖$/, cats: ['honor'] },
    { re: /竞赛|比赛|大赛|赛事|挑战杯|赛$/, cats: ['competition', 'honor'] },
    { re: /课程|成绩|绩点|学分|上课|专业课/, cats: ['academic'] },
    { re: /科研|论文|专利|大创|课题|实验室|投稿/, cats: ['research'] },
    { re: /实习|实践|志愿|支教|工作经历|企业/, cats: ['internship'] },
    { re: /学生工作|学生会|社团|班委|班长|部长|协会|组织工作/, cats: ['studentwork'] },
    { re: /技能|证书|四六级|六级|四级|CET|SolidWorks|CAD|普通话|计算机二级/i, cats: ['skill'] },
    { re: /生活|阅读|读书|运动|旅行|马拉松|兴趣/, cats: ['life'] }
  ];

  function parseQuery(q) {
    const store = S();
    const text = String(q || '').trim();
    const f = { terms: [], year: 0, cats: [], levelScope: '', tagIds: [], intent: 'list', text: text };
    const cur = store.currentTerm();

    const m1 = text.match(/大([一二三四五])\s*(上|下)?/);
    if (m1) {
      const grade = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5 }[m1[1]];
      if (m1[2]) f.terms = [(grade - 1) * 2 + (m1[2] === '上' ? 1 : 2)];
      else f.terms = [(grade - 1) * 2 + 1, (grade - 1) * 2 + 2];
    } else if (/本学期|这学期|当前学期/.test(text)) f.terms = [cur];
    else if (/上学期|上一学期/.test(text)) f.terms = [Math.max(1, cur - 1)];
    else if (/下学期|下一学期/.test(text)) f.terms = [cur + 1];

    const ym = text.match(/(20\d{2})\s*年/);
    if (ym) f.year = Number(ym[1]);
    else if (/今年/.test(text)) f.year = new Date().getFullYear();
    else if (/去年/.test(text)) f.year = new Date().getFullYear() - 1;

    CAT_WORDS.forEach(function (c) { if (c.re.test(text)) f.cats = f.cats.concat(c.cats); });
    if (/奖/.test(text) && !f.cats.length) f.cats = ['competition', 'honor'];
    f.cats = U.uniq(f.cats);

    if (/国家|全国/.test(text)) f.levelScope = '国家级';
    else if (/省级|全省/.test(text)) f.levelScope = '省级';
    else if (/校级|全校/.test(text)) f.levelScope = '校级';
    else if (/院级/.test(text)) f.levelScope = '院级';

    store.state.tags.forEach(function (t) {
      if (t.name && text.indexOf(t.name) >= 0) f.tagIds.push(t.id);
    });

    if (/多少|几项|几个|几次|数量|统计/.test(text)) f.intent = 'count';
    if (/最高|最好|最强|最牛|最有含金量/.test(text)) f.intent = 'best';
    return f;
  }

  function matchEvents(f) {
    const store = S();
    return store.state.events.filter(function (e) {
      if (e.deletedAt) return false;
      if (f.terms.length && f.terms.indexOf(store.eventTerm(e)) < 0) return false;
      if (f.year) {
        const d = U.parseDate(e.date);
        if (!d || d.getFullYear() !== f.year) return false;
      }
      if (f.cats.length && f.cats.indexOf(e.categoryId) < 0) return false;
      if (f.levelScope) {
        const lv = e.fields.level || '';
        if (lv.indexOf(f.levelScope.replace('级', '')) < 0 && lv.indexOf(f.levelScope) < 0) return false;
      }
      if (f.tagIds.length) {
        const tags = e.tags || [];
        const hit = f.tagIds.some(function (tid) {
          if (tags.indexOf(tid) >= 0) return true;
          return tags.some(function (x) { const t = store.tag(x); return t && t.parentId === tid; });
        });
        if (!hit) return false;
      }
      return true;
    });
  }

  function periodLabel(f) {
    if (f.terms.length === 1) {
      const info = U.semesterInfo(f.terms[0], S().state.profile.enrollYear);
      return info.short + '（' + info.academicYear + ' ' + info.termName + '）';
    }
    if (f.terms.length === 2) {
      const a = U.semesterInfo(f.terms[0], S().state.profile.enrollYear);
      const b = U.semesterInfo(f.terms[1], S().state.profile.enrollYear);
      return a.short.replace(/[上下]$/, '') + '（' + a.academicYear + '）';
    }
    if (f.year) return f.year + ' 年';
    return '全部经历';
  }

  function catName(id) { const c = S().category(id); return c ? c.name : id; }
  function evLine(e, i) {
    const level = e.fields.level || '';
    const lv = level && String(e.title).indexOf(level) < 0 && String(e.title).indexOf(level.replace('级', '')) < 0 ? ' · ' + level : '';
    return (i + 1) + '. **' + U.fmtDate(e.date, 'dot') + '** · ' + e.title + '（' + catName(e.categoryId) + lv + '）';
  }

  function abilityAnswer() {
    const store = S();
    const scores = store.abilityScores();
    const sorted = DIMS.slice().sort(function (a, b) { return scores[b.key] - scores[a.key]; });
    const top = sorted[0], low = sorted[sorted.length - 1];
    const counts = {};
    store.activeEvents().forEach(function (e) {
      const w = store.eventWeight(e);
      Object.keys(w).forEach(function (k) { counts[k] = (counts[k] || 0) + w[k]; });
    });
    let text = '从你目前 **' + store.activeEvents().length + '** 条经历来看，能力画像呈现出这样的结构：\n\n';
    text += '- **优势维度：' + top.name + '（' + scores[top.key] + ' / 100）** — ' + top.desc + '。\n';
    text += '- **相对短板：' + low.name + '（' + scores[low.key] + ' / 100）** — ' + low.desc + '。\n\n';
    text += '**判断依据**\n';
    sorted.forEach(function (d) {
      text += '- ' + d.name + '：' + scores[d.key] + ' 分，累计 ' + (counts[d.key] || 0).toFixed(1) + ' 个权重单位\n';
    });
    text += '\n**可以怎么做**\n';
    text += '- 优势维度继续用「竞赛 + 项目 + 论文」形成证据链，别只停留在课程里。\n';
    if (low.key === 'communicate') text += '- 表达短板可以通过答辩、社团培训、组会汇报快速补齐，每次只练一个结构（背景—动作—结果）。\n';
    else if (low.key === 'organize') text += '- 组织能力建议从一次小型活动开始：定目标、拆任务、留复盘，不需要等“当上负责人”。\n';
    else if (low.key === 'research') text += '- 科研能力可以先用「复现一篇论文」起步，把过程记录成一个可展示的项目。\n';
    else if (low.key === 'practice') text += '- 实践能力建议补充一段实习或真实项目，把“会做”变成“做过并交付”。\n';
    else text += '- 专业技能建议围绕一个主工具做深，例如完成 3 个完整建模 + 出图项目。\n';
    return text;
  }

  function goalsAnswer() {
    const store = S();
    const goals = store.state.goals;
    if (!goals.length) return '你还没有设定目标。可以在「目标管理」里添加一个本学期目标，我会自动匹配经历并追踪完成度。';
    let text = '当前共有 **' + goals.length + '** 个目标：\n\n';
    goals.forEach(function (g) {
      const p = store.goalProgress(g);
      text += '- ' + (p.done ? '✅' : '◻️') + ' **' + g.title + '** — ' + p.current + '/' + p.target + '（' + p.pct + '%）' + (g.term ? ' · ' + U.termLabel(g.term) : '') + '\n';
    });
    const pending = goals.filter(function (g) { return !store.goalProgress(g).done; });
    if (pending.length) text += '\n最需要推进的是 **' + pending[0].title + '**。建议把它拆成每周可执行的一小步，并在事件库里留下过程记录。';
    else text += '\n所有目标都已达成，可以开始规划下一阶段了。';
    return text;
  }

  function askLocal(query) {
    const store = S();
    const q = String(query || '').trim();
    if (!q) return { text: '想了解什么？可以问我“我大二上学期拿了哪些奖”。', events: [], filters: null, mode: 'local' };

    if (/能力|短板|优势|雷达|画像/.test(q) && !/奖|竞赛|实习/.test(q)) {
      return { text: abilityAnswer(), events: [], filters: null, mode: 'local' };
    }
    if (/目标|进度|完成得怎么样/.test(q)) {
      return { text: goalsAnswer(), events: [], filters: null, mode: 'local' };
    }
    if (/总结|复盘|回顾|这一学期|本学期怎么样/.test(q)) {
      const f0 = parseQuery(q);
      const term = f0.terms[0] || store.currentTerm();
      return { text: summary(term), events: [], filters: null, mode: 'local' };
    }
    if (/建议|规划|接下来|怎么办/.test(q) && !/奖|竞赛|课程/.test(q)) {
      return { text: suggestions(), events: [], filters: null, mode: 'local' };
    }

    const f = parseQuery(q);
    let events = matchEvents(f);
    let usedSearch = false;
    if (!events.length && !f.cats.length && !f.terms.length && !f.year && !f.tagIds.length) {
      const hits = store.search(q, 8);
      events = hits.map(function (h) { return h.event; });
      usedSearch = true;
    }
    events.sort(U.byDateDesc);

    const period = periodLabel(f);
    const cats = f.cats.length ? f.cats.map(catName).join(' / ') : '';
    if (!events.length) {
      let text = '在 **' + period + '**' + (cats ? '的「' + cats + '」' : '') + '范围内，没有找到匹配的记录。\n\n';
      text += '可以试试：\n- “我大二上学期拿了哪些奖”\n- “我参加过哪些竞赛”\n- “帮我总结大三下”';
      return { text: text, events: [], filters: f, mode: 'local' };
    }

    if (f.intent === 'best') {
      events.sort(function (a, b) { return U.levelRank(b.fields.level) - U.levelRank(a.fields.level); });
      const top = events[0];
      let text = '在 **' + period + '** 里，含金量最高的一项应该是：\n\n**' + top.title + '**\n\n';
      text += '- 时间：' + U.fmtDate(top.date, 'long') + '\n';
      if (top.fields.level) text += '- 级别：' + top.fields.level + '\n';
      if (top.fields.role) text += '- 角色：' + top.fields.role + '\n';
      if (top.fields.output) text += '- 产出：' + U.truncate(KB.md.plain(top.fields.output), 120) + '\n';
      text += '\n选择它不只看级别，也看你在其中的不可替代性。如果答辩或面试要用，建议突出「你具体解决了什么问题」。';
      return { text: text, events: events.slice(0, 5), filters: f, mode: 'local' };
    }

    let text = '在 **' + period + '**' + (cats ? '的「' + cats + '」' : '') + '中，共找到 **' + events.length + '** 条记录：\n\n';
    const show = events.slice(0, 8);
    show.forEach(function (e, i) { text += evLine(e, i) + '\n'; });
    if (events.length > show.length) text += '\n… 还有 ' + (events.length - show.length) + ' 条，可在「事件库」中查看。';

    if (f.intent === 'count') {
      text = '一共 **' + events.length + '** 条。\n\n' + text;
    }
    if (usedSearch) text = '我按关键词「' + q + '」找到了 **' + events.length + '** 条相关经历：\n\n' + show.map(evLine).join('\n');
    return { text: text, events: events.slice(0, 8), filters: f, mode: 'local' };
  }

  function summary(term) {
    const store = S();
    const idx = Number(term) || store.currentTerm();
    const info = U.semesterInfo(idx, store.state.profile.enrollYear);
    const events = store.termEvents(idx).sort(U.byDateDesc);
    const prev = store.termEvents(idx - 1);
    if (!events.length) {
      return '## ' + info.short + ' · 成长总结\n\n这一学期还没有记录。\n\n从「记录经历」开始，哪怕只写一条课程收获，学期末也能拼出完整的成长轨迹。';
    }
    const byCat = U.groupBy(events, function (e) { return e.categoryId; });
    const comps = events.filter(function (e) { return e.categoryId === 'competition'; })
      .sort(function (a, b) { return U.levelRank(b.fields.level) - U.levelRank(a.fields.level); });
    const honors = events.filter(function (e) { return e.categoryId === 'honor'; });
    const raw = store.abilityRaw(events);
    const topDim = DIMS.slice().sort(function (a, b) { return raw[b.key] - raw[a.key]; })[0];
    const topTags = U.groupBy(events.flatMap(function (e) { return e.tags || []; }), function (x) { return x; });
    const tagNames = Object.keys(topTags).map(function (id) { return { name: store.tagName(id), n: topTags[id].length }; })
      .sort(function (a, b) { return b.n - a.n; }).slice(0, 4).map(function (x) { return x.name; });

    let md = '## ' + info.short + ' · 成长总结\n\n';
    md += '**' + info.academicYear + ' 学年 ' + info.termName + '** · ' + events.length + ' 条记录' + (tagNames.length ? ' · 关键词：' + tagNames.join('、') : '') + '\n\n';
    md += '### 一句话概括\n\n';
    md += '这个学期，你把主要精力放在了 **' + (topDim ? topDim.name : '专业学习') + '** 上，';
    if (comps.length) md += '拿下了 **' + comps.length + '** 项竞赛成果' + (comps[0].fields.level ? '，最高为' + comps[0].fields.level : '') + '；';
    if (honors.length) md += '同时收获了 **' + honors.length + '** 项荣誉；';
    md += '整体呈现出「' + (comps.length ? '以赛促学' : '稳扎稳打') + '」的节奏。\n\n';

    md += '### 核心成果\n\n';
    const highlights = events.slice().sort(function (a, b) {
      return (U.levelRank(b.fields.level) + (b.favorite ? 1.5 : 0)) - (U.levelRank(a.fields.level) + (a.favorite ? 1.5 : 0));
    }).slice(0, 4);
    highlights.forEach(function (e) {
      const level = e.fields.level || '';
      const lv = level && String(e.title).indexOf(level) < 0 && String(e.title).indexOf(level.replace('级', '')) < 0 ? '（' + level + '）' : '';
      md += '- **' + e.title + '**' + lv + ' — ' + U.truncate(KB.md.plain(e.summary || e.fields.output || e.fields.gains || ''), 80) + '\n';
    });

    md += '\n### 数据画像\n\n';
    md += '| 维度 | 数据 |\n| --- | --- |\n';
    md += '| 记录总数 | ' + events.length + ' 条（上学期 ' + prev.length + ' 条） |\n';
    md += '| 分类分布 | ' + Object.keys(byCat).map(function (k) { return catName(k) + ' ' + byCat[k].length; }).join('、') + ' |\n';
    md += '| 获奖/荣誉 | ' + (comps.length + honors.length) + ' 项 |\n';
    md += '| 能力投入 | 主要集中在' + (topDim ? topDim.name : '—') + ' |\n';
    md += '| 知识关联 | ' + U.sum(events, function (e) { return (e.links || []).length; }) + ' 条双向链接 |\n';

    const missing = store.state.categories.filter(function (c) { return !byCat[c.id]; });
    md += '\n### 值得注意的空白\n\n';
    if (missing.length) {
      const names = missing.slice(0, 3).map(function (c) { return c.name; }).join('、');
      md += '- 本学期没有记录「' + names + '」。空白本身也是信息：是确实没做，还是做了但没沉淀？\n';
    } else {
      md += '- 八大分类都有记录，覆盖得相当完整。接下来要关注的是「深度」而不是「数量」。\n';
    }
    if (idx >= 7) md += '- 已进入毕业学年，建议把竞赛、实习、毕设串成一条主线，而不是继续横向铺开。\n';
    else if (events.length < 4) md += '- 本学期记录偏少，可能有很多小的成长没有被看见。\n';

    md += '\n### 下一步建议\n\n';
    const suggestionsList = [];
    if (idx >= 7) {
      suggestionsList.push('把毕业设计当成一个可展示的项目来记录：问题、方案、验证、结果各留一条。');
      suggestionsList.push('秋招材料优先从「竞赛 + 实习」里抽 STAR 故事，准备 3 个能讲 3 分钟的版本。');
    } else if (idx >= 5) {
      suggestionsList.push('开始把分散的竞赛/科研收束到一个主方向，形成可讲述的个人标签。');
      suggestionsList.push('补一段真实场景的实习，验证自己的技能在工业环境里是否成立。');
    } else {
      suggestionsList.push('保持每学期至少 1 项竞赛 + 1 个课程项目，先积累数量再谈方向。');
      suggestionsList.push('把课程中的高分项目整理成可展示的案例，它们是未来简历的原材料。');
    }
    if (!byCat.internship) suggestionsList.push('下学期优先补一段实习或社会实践，它能显著提升经历的可信度。');
    if (!byCat.research) suggestionsList.push('尝试加入一个实验室或大创项目，科研经历是保研与研发岗的硬通货。');
    suggestionsList.forEach(function (s, i) { md += (i + 1) + '. ' + s + '\n'; });

    return md;
  }

  function suggestions() {
    const store = S();
    const st = store.stats();
    const cands = [];
    if (!st.byCat.internship) cands.push('你目前没有实习实践记录，建议本学期优先补一段与目标岗位相关的实习，并记录量化成果。');
    if (!st.byCat.research) cands.push('科研经历还是空白，可以从「加入实验室 + 复现一篇论文」开始，成本比想象中低。');
    const scores = store.abilityScores();
    const low = DIMS.slice().sort(function (a, b) { return scores[a.key] - scores[b.key]; })[0];
    cands.push('能力画像中「' + low.name + '」相对偏弱，建议用一次具体行动补齐，而不是只收藏课程。');
    if (st.competitions && !st.highAwards) cands.push('你有 ' + st.competitions + ' 项竞赛记录，但还没有省级以上奖项。可以聚焦一个赛事做深，而不是广撒网。');
    if (st.thisTerm < st.lastTerm) cands.push('本学期记录数（' + st.thisTerm + '）低于上学期（' + st.lastTerm + '），注意别让经历只发生在朋友圈里。');
    if (!cands.length) cands.push('目前数据比较完整，建议开始做「主线叙事」：用 3 条经历讲清楚你是谁、能做什么、想做什么。');
    return '基于你现有的 **' + st.total + '** 条经历，给你 3 条不太客气的建议：\n\n' + cands.slice(0, 3).map(function (c, i) { return (i + 1) + '. ' + c; }).join('\n');
  }

  function cleanSentence(s) {
    return String(s || '').replace(/\s+/g, ' ').trim().replace(/[。；;，,]+$/, '');
  }

  function star(event) {
    if (!event) return '';
    const f = event.fields || {};
    const date = U.fmtDate(event.date, 'long');
    const role = f.role || f.position || '核心成员';
    const org = f.organizer || f.org || f.advisor || '项目团队';
    const award = f.level && f.level !== '其他' ? f.level : '';
    const isComp = event.categoryId === 'competition';
    const isResearch = event.categoryId === 'research';
    const isIntern = event.categoryId === 'internship';
    const s1 = 'S（情境）：' + (f.period ? cleanSentence(f.period) + '，' : date + '，') + '我以「' + role + '」身份参与「' + event.title + '」' + (org ? '，依托' + org : '') + '。';

    let t1;
    if (f.duty) t1 = 'T（任务）：我的核心任务是：' + cleanSentence(f.duty) + '。';
    else if (isComp) t1 = 'T（任务）：作为' + role + '，我需要在' + org + '主办的赛事中，把方案推进到可现场交付的状态，并对最终结果负责。';
    else if (isResearch) t1 = 'T（任务）：作为' + role + '，我需要在' + (f.advisor ? f.advisor + '的指导下' : '团队中') + '推进课题，产出可验证、可展示的研究成果。';
    else if (isIntern) t1 = 'T（任务）：作为' + role + '，我需要在真实业务场景中承担明确交付，把课堂方法转化为可用成果。';
    else t1 = 'T（任务）：作为' + role + '，我需要把「' + event.title + '」从想法推进到可交付的结果。';

    let a1;
    if (f.duty && cleanSentence(f.duty) !== cleanSentence(f.output)) {
      a1 = 'A（行动）：我主要通过「' + cleanSentence(f.duty) + '」推进，过程中拆解关键问题、快速验证方案，并与团队保持节点对齐。';
    } else if (f.teammates && f.teammates !== '—') {
      a1 = 'A（行动）：我组织' + cleanSentence(f.teammates) + '分工协作，完成需求拆解、方案对比、原型迭代与现场调试，持续把问题收敛成可执行的动作。';
    } else if (isComp) {
      a1 = 'A（行动）：我先把目标拆成结构、控制与展示三条线，再通过多轮方案评审和样机迭代验证关键假设，最后完成现场调试与答辩。';
    } else {
      a1 = 'A（行动）：我通过资料调研、方案对比和小步验证推进，把模糊的问题收敛成可执行、可验证的方案。';
    }

    const parts = [];
    if (award && !/等奖|金奖|银奖|铜奖/.test(f.output || '')) parts.push('获得' + award);
    if (f.result) parts.push(cleanSentence(f.result));
    if (f.outcome) parts.push(cleanSentence(f.outcome));
    if (f.output) {
      const o = cleanSentence(f.output);
      if (!parts.join(' ').replace(/\s/g, '').includes(o.replace(/\s/g, '').slice(0, 18))) parts.push(o);
    }
    if (f.impact) parts.push(cleanSentence(f.impact));
    if (!parts.length) parts.push('完成既定目标，并形成可复用的方法与材料');
    const r1 = 'R（结果）：' + parts.join('；') + '。';
    return [s1, t1, a1, r1].join('\n\n');
  }

  function resumeBullet(event) {
    if (!event) return '';
    const f = event.fields || {};
    const role = f.role || f.position || '核心成员';
    const isComp = event.categoryId === 'competition';
    const action = f.duty || (isComp ? '负责方案设计、结构实现与现场答辩' : (f.knowledge || '负责核心模块的设计与落地'));
    let result = f.result || f.outcome || f.impact || '';
    if (!result) result = f.level && f.level !== '其他' ? '获' + f.level : (f.output || '完成交付');
    const nums = String(result + ' ' + (f.output || '')).match(/[\d.]+%|[\d.]+\s*(项|台|张|人|天|公里|km|小时|分|篇|次)/g);
    const metric = nums ? '（' + nums.slice(0, 2).join('、') + '）' : '';
    let line = '· 作为' + role + '，' + U.truncate(cleanSentence(action), 58) + '，' + U.truncate(cleanSentence(result), 60) + metric + '。';
    const tags = S().tagNames(event).slice(0, 4);
    if (tags.length) line += '\n· 关键词：' + tags.join('、');
    return line;
  }

  function goalReport(term) {
    const store = S();
    const idx = Number(term) || store.currentTerm();
    const info = U.semesterInfo(idx, store.state.profile.enrollYear);
    const goals = store.state.goals.filter(function (g) { return !g.term || Number(g.term) === idx; });
    let md = '## ' + info.short + ' · 目标达成报告\n\n';
    if (!goals.length) {
      return md + '这一学期还没有设定目标。可以在「目标管理」中新建目标，系统会自动匹配事件并统计完成度。';
    }
    const done = goals.filter(function (g) { return store.goalProgress(g).done; });
    md += '**达成率：' + done.length + ' / ' + goals.length + '（' + Math.round(done.length / goals.length * 100) + '%）**\n\n';
    md += '| 目标 | 进度 | 状态 |\n| --- | --- | --- |\n';
    goals.forEach(function (g) {
      const p = store.goalProgress(g);
      md += '| ' + g.title + ' | ' + p.current + ' / ' + p.target + ' | ' + (p.done ? '已达成' : p.pct >= 60 ? '推进中' : '待加速') + ' |\n';
    });
    md += '\n### 复盘\n\n';
    if (done.length) {
      md += '- 已达成目标说明你的「计划—执行」链路是通的，注意把成果沉淀成可展示的证据，而不只是勾选完成。\n';
    }
    const pending = goals.filter(function (g) { return !store.goalProgress(g).done; });
    if (pending.length) {
      md += '- 未达成的「' + pending[0].title + '」需要拆小：把目标从结果指标改成过程指标，例如每周投递 3 家、每周推进 1 个模块。\n';
    }
    md += '- 目标数量建议控制在 3–5 个，过多会让注意力稀释，反而不利于复盘。\n';
    return md;
  }

  /* ---------------- optional LLM ---------------- */
  async function llmChat(messages, opts) {
    const cfg = S().state.settings.ai || {};
    if (!cfg.enabled || !cfg.key) throw new Error('尚未启用大模型增强');
    const base = String(cfg.baseURL || '').replace(/\/+$/, '');
    const res = await fetch(base + '/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.key },
      body: JSON.stringify({
        model: cfg.model || 'deepseek-chat',
        messages: messages,
        temperature: cfg.temperature === undefined ? .5 : cfg.temperature,
        max_tokens: (opts && opts.maxTokens) || 1400
      })
    });
    if (!res.ok) {
      const t = await res.text().catch(function () { return ''; });
      throw new Error('AI 请求失败（' + res.status + '）' + (t ? '：' + t.slice(0, 120) : ''));
    }
    const data = await res.json();
    return (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
  }

  async function enrich(kind, payload) {
    const cfg = S().state.settings.ai || {};
    if (!cfg.enabled || !cfg.key) return null;
    let sys = '你是「青途」个人成长知识库的成长教练，服务对象是中国大学生。回答要具体、诚实、有数据依据，不说空话。使用简体中文，可用 Markdown。';
    let user = '';
    if (kind === 'summary') {
      user = '请基于以下经历数据，写一份学期成长总结，包含：一句话概括、核心成果、数据画像、短板提醒、3 条下一步建议。不要编造数据。\n\n' + payload;
    } else if (kind === 'star') {
      user = '请把这段经历改写成 STAR 法则表述，并给出一条适合简历的要点。事实不得编造，缺失信息用「待补充」标注。\n\n' + payload;
    } else if (kind === 'ask') {
      user = '基于以下个人经历数据回答问题，只使用给定数据，找不到就明确说没有记录。\n\n数据：\n' + payload.context + '\n\n问题：' + payload.question;
    }
    return llmChat([{ role: 'system', content: sys }, { role: 'user', content: user }]);
  }

  KB.ai = {
    parseQuery: parseQuery,
    matchEvents: matchEvents,
    askLocal: askLocal,
    ask: askLocal,
    summary: summary,
    suggestions: suggestions,
    star: star,
    resumeBullet: resumeBullet,
    goalReport: goalReport,
    llmChat: llmChat,
    enrich: enrich,
    isEnabled: function () { const a = S().state.settings.ai; return !!(a && a.enabled && a.key); }
  };
})(window.KB);

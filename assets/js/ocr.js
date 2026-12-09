/* ============================================================
   青途 · OCR adapter
   Optional in-browser OCR (Tesseract.js, loaded on demand) +
   a deterministic certificate-text parser that also works with
   text pasted from any other OCR source.
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;
  const CDN = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
  let scriptPromise = null;
  let worker = null;
  let workerLang = '';

  function loadScript() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (scriptPromise) return scriptPromise;
    scriptPromise = new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = CDN;
      s.async = true;
      s.onload = function () { window.Tesseract ? resolve(window.Tesseract) : reject(new Error('OCR 引擎加载异常')); };
      s.onerror = function () { scriptPromise = null; reject(new Error('OCR 引擎下载失败，请检查网络后重试，或直接粘贴证书文字')); };
      document.head.appendChild(s);
      setTimeout(function () { if (!window.Tesseract) { reject(new Error('OCR 引擎加载超时，请检查网络')); } }, 25000);
    });
    return scriptPromise;
  }

  async function recognize(dataUrl, lang, onProgress) {
    const T = await loadScript();
    if (!worker || workerLang !== lang) {
      if (worker) { try { await worker.terminate(); } catch (e) {} }
      worker = await T.createWorker(lang || 'chi_sim', 1, {
        logger: function (m) {
          if (onProgress && typeof m.progress === 'number') onProgress(m);
        }
      });
      workerLang = lang || 'chi_sim';
    }
    if (onProgress) onProgress({ status: 'recognizing text', progress: 0 });
    const res = await worker.recognize(dataUrl);
    return { text: (res.data && res.data.text) || '', confidence: (res.data && res.data.confidence) || 0 };
  }

  /* ---------------- certificate text parser ---------------- */
  const CN_NUM = { '〇': 0, '零': 0, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
  function normalize(text) {
    let t = String(text || '');
    t = t.replace(/[ \t\u3000]+/g, ' ');
    t = t.replace(/[：]/g, ':');
    t = t.replace(/[（]/g, '(').replace(/[）]/g, ')');
    return t;
  }
  function chineseYear(s) {
    return String(s || '').split('').map(function (c) { return CN_NUM[c] !== undefined ? CN_NUM[c] : c; }).join('');
  }
  function parseDate(text) {
    let m = text.match(/(20\d{2})\s*[年.\-\/]\s*(\d{1,2})\s*(?:[月.\-\/]\s*(\d{1,2})\s*日?)?/);
    if (m) {
      return m[1] + '-' + U.pad(Math.min(12, Math.max(1, Number(m[2])))) + (m[3] ? '-' + U.pad(Math.min(31, Math.max(1, Number(m[3])))) : '');
    }
    m = text.match(/([二〇零一二三四五六七八九]{4})\s*年\s*([一二三四五六七八九十]{1,3})\s*月(?:\s*([一二三四五六七八九十]{1,3})\s*日)?/);
    if (m) {
      const y = chineseYear(m[1]);
      const mm = chineseToInt(m[2]);
      const dd = m[3] ? chineseToInt(m[3]) : 0;
      return y + '-' + U.pad(mm) + (dd ? '-' + U.pad(dd) : '');
    }
    return '';
  }
  function chineseToInt(s) {
    if (!s) return 0;
    if (s === '十') return 10;
    if (/^十/.test(s)) return 10 + (CN_NUM[s[1]] || 0);
    if (/十$/.test(s)) return (CN_NUM[s[0]] || 0) * 10;
    if (/^[一二三四五六七八九]十[一二三四五六七八九]$/.test(s)) return (CN_NUM[s[0]] || 0) * 10 + (CN_NUM[s[2]] || 0);
    return CN_NUM[s] || Number(s) || 0;
  }
  function parseLevel(text) {
    const scopeMap = { '国家': '国家级', '国家级': '国家级', '全国': '国家级', '省': '省级', '省级': '省级', '全省': '省级', '市': '市级', '市级': '市级', '校': '校级', '校级': '校级', '全校': '校级', '院': '院级', '院级': '院级' };
    let scope = '', grade = '';
    const m = text.match(/(国家级|国家|全国|省级|省|全省|市级|市|校级|校|全校|院级|院)\s*(?:组)?\s*(特等奖|一等奖|二等奖|三等奖|优秀奖|入围奖|金奖|银奖|铜奖)/);
    if (m) { scope = scopeMap[m[1]] || ''; grade = m[2]; }
    if (!grade) {
      if (/特等奖|特等/.test(text)) grade = '特等奖';
      else if (/一等奖|金奖|第一名/.test(text)) grade = '一等奖';
      else if (/二等奖|银奖|第二名/.test(text)) grade = '二等奖';
      else if (/三等奖|铜奖|第三名/.test(text)) grade = '三等奖';
      else if (/优秀奖|优胜奖/.test(text)) grade = '优秀奖';
      else if (/入围奖|提名奖/.test(text)) grade = '入围奖';
    }
    if (!scope) {
      if (/国家级|全国|国家/.test(text)) scope = '国家级';
      else if (/省级|全省|省赛|赛区/.test(text)) scope = '省级';
      else if (/市级|全市/.test(text)) scope = '市级';
      else if (/校级|全校/.test(text)) scope = '校级';
      else if (/院级|院/.test(text)) scope = '院级';
    }
    let competitionLevel = '';
    if (scope && grade) competitionLevel = scope + grade;
    else if (grade) competitionLevel = grade;
    else if (scope) competitionLevel = scope;
    return { scope: scope, grade: grade, competitionLevel: competitionLevel, honorLevel: scope };
  }
  function cleanTitle(t) {
    return String(t || '')
      .replace(/^[\s：:，,、]+|[\s，,。；;、]+$/g, '')
      .replace(/^在\s*/, '')
      .replace(/^(?:兹有)?[\u4e00-\u9fa5]{2,4}(?:同学|同志)[，,、]?/, '')
      .replace(/^\d{4}\s*年(?:\s*\d{1,2}\s*月(?:\s*\d{1,2}\s*日)?)?[，,]?/, '')
      .replace(/^(?:于|在)/, '')
      .replace(/(?:中|上)$/, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function extractTitle(raw, lines) {
    const flat = raw.replace(/\n+/g, ' ').replace(/\s+/g, ' ');
    const pats = [
      /举办的\s*([^，,。；;]{4,60}?)\s*(?:中|上)?[，,]\s*(?:荣获|获得|获)/,
      /参加(?:了)?\s*([^，,。；;]{3,60}?)\s*[，,]\s*(?:荣获|获得|获)/,
      /(?:在|于)\s*(?:\d{4}\s*年(?:\s*\d{1,2}\s*月(?:\s*\d{1,2}\s*日)?)?\s*)?[，,]?\s*([^，,。；;]{2,60}?(?:大赛|竞赛|比赛|活动))[，,]?\s*(?:中|上)?\s*(?:荣获|获得|获)/,
      /([^，,。；;\n]{2,60}?(?:大赛|竞赛|比赛|活动))[，,]?\s*(?:荣获|获得|获)/
    ];
    for (let i = 0; i < pats.length; i++) {
      const m = flat.match(pats[i]);
      if (m) {
        const t = cleanTitle(m[1]);
        if (t.length >= 4 && t.length <= 60) return t;
      }
    }
    const candidates = lines.filter(function (l) {
      return /(大赛|竞赛|比赛|挑战杯|奖学金|称号|荣誉|认证|证书|项目|活动|训练营|夏令营)/.test(l) &&
        !/^荣誉证书$|^证书$|^奖状$|特发此证|以资鼓励|兹有/.test(l) && l.length <= 60;
    }).map(cleanTitle).filter(function (t) { return t.length >= 4; });
    return candidates[0] || '';
  }
  function cleanLine(s) {
    return String(s || '').replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+|[^\u4e00-\u9fa5A-Za-z0-9)）]+$/g, '').trim();
  }
  function parse(text) {
    const raw = normalize(text);
    if (!raw.trim()) return { raw: raw, title: '', date: '', level: '', issuer: '', proof: '', confidence: 0 };
    const lines = raw.split(/\n+/).map(cleanLine).filter(function (l) { return l && l.length > 1; });
    const joined = lines.join(' ');
    const date = parseDate(raw);
    const lv = parseLevel(joined);

    const issuerKeys = /(大学|学院|学校|委员会|协会|学会|中心|教育部|教育厅|教育局|团委|学生工作部|研究生院|部|厅|局|研究院|集团|公司)/;
    const issuerLine = lines.filter(function (l) {
      return issuerKeys.test(l) && !/姓名|同学|兹有|证书编号|编号/.test(l) && l.length <= 40 && !/(大赛|竞赛|比赛|活动)$/.test(l);
    }).sort(function (a, b) { return b.length - a.length; })[0] || '';

    let title = extractTitle(raw, lines);
    if (!title && lines.length) {
      title = lines.slice().sort(function (a, b) { return b.length - a.length; })[0] || '';
    }
    if (title.length > 48) title = title.slice(0, 48);

    let proof = '';
    const pm = raw.match(/(?:证书编号|证书号|编号|No\.?|NO\.?)\s*[:：]?\s*([A-Za-z0-9\-—－]{4,})/);
    if (pm) proof = pm[1].replace(/[—－]/g, '-');

    let name = '';
    const nm = raw.match(/兹(?:有|证明)\s*([\u4e00-\u9fa5]{2,4}?)\s*(?:同学|同志)/);
    if (nm) name = nm[1];
    else {
      const nm2 = raw.match(/姓名\s*[:：]?\s*([\u4e00-\u9fa5]{2,4})/);
      if (nm2) name = nm2[1];
    }

    let confidence = 0;
    if (date) confidence += 30;
    if (lv.competitionLevel) confidence += 30;
    if (title) confidence += 25;
    if (issuerLine) confidence += 15;
    return {
      raw: raw,
      name: name,
      title: title,
      date: date,
      level: lv.competitionLevel,
      honorLevel: lv.honorLevel,
      issuer: issuerLine,
      proof: proof,
      confidence: confidence
    };
  }

  KB.ocr = {
    cdn: CDN,
    loaded: function () { return !!window.Tesseract; },
    load: loadScript,
    recognize: recognize,
    parse: parse,
    parseDate: parseDate,
    parseLevel: parseLevel,
    sample: '荣誉证书\n兹有 林知远 同学：\n在 2025 年 8 月 20 日 举办的第十届全国大学生机械创新设计大赛中，荣获 国家级二等奖。\n特发此证，以资鼓励。\n教育部高等教育司\n2025年8月'
  };
})(window.KB);

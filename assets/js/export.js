/* ============================================================
   青途 · export engine
   XLSX (zero-dependency OOXML + ZIP), CSV, Markdown, PDF(print), PNG(SVG)
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;

  /* ---------------- CRC32 + ZIP (stored) ---------------- */
  const CRC_TABLE = (function () {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[i] = c >>> 0;
    }
    return t;
  })();
  function crc32(bytes) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }
  function dosDateTime() {
    const d = new Date();
    const time = ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xFFFF;
    const date = (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xFFFF;
    return { time: time, date: date };
  }
  function zip(files) {
    const enc = new TextEncoder();
    const chunks = [], central = [];
    let offset = 0;
    const dt = dosDateTime();
    files.forEach(function (f) {
      const nameBytes = enc.encode(f.name);
      const data = f.data instanceof Uint8Array ? f.data : enc.encode(f.data);
      const crc = crc32(data);
      const local = new Uint8Array(30 + nameBytes.length);
      const dv = new DataView(local.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(6, 0x0800, true);
      dv.setUint16(8, 0, true);
      dv.setUint16(10, dt.time, true);
      dv.setUint16(12, dt.date, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, data.length, true);
      dv.setUint32(22, data.length, true);
      dv.setUint16(26, nameBytes.length, true);
      dv.setUint16(28, 0, true);
      local.set(nameBytes, 30);
      chunks.push(local, data);

      const cd = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(cd.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dt.time, true);
      cv.setUint16(14, dt.date, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cd.set(nameBytes, 46);
      central.push(cd);
      offset += local.length + data.length;
    });
    let cdSize = 0;
    central.forEach(function (c) { cdSize += c.length; });
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, central.length, true);
    ev.setUint16(10, central.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    const all = chunks.concat(central, [end]);
    let total = 0;
    all.forEach(function (c) { total += c.length; });
    const out = new Uint8Array(total);
    let p = 0;
    all.forEach(function (c) { out.set(c, p); p += c.length; });
    return out;
  }

  /* ---------------- XLSX ---------------- */
  function xmlEsc(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }
  function colLetter(n) {
    let s = '';
    n = n + 1;
    while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
  function sheetName(name, i, used) {
    let n = String(name || ('Sheet' + (i + 1))).replace(/[\\\/\?\*\[\]:]/g, ' ').slice(0, 31) || ('Sheet' + (i + 1));
    let base = n, k = 1;
    while (used.has(n)) { n = (base.slice(0, 28) + '_' + k).slice(0, 31); k++; }
    used.add(n);
    return n;
  }

  const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<fonts count="3"><font><sz val="11"/><name val="Calibri"/><color theme="1"/></font>' +
    '<font><b/><sz val="11"/><name val="Calibri"/><color rgb="FFFFFFFF"/></font>' +
    '<font><sz val="10"/><name val="Calibri"/><color rgb="FF5B665F"/></font></fonts>' +
    '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF1E6A56"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF5F2E9"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left/><right/><top/><bottom style="thin"><color rgb="FFE3DED2"/></bottom><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="4">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
    '<xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  function workbookXML(sheets) {
    let s = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>';
    sheets.forEach(function (sh, i) {
      s += '<sheet name="' + xmlEsc(sh.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
    });
    s += '</sheets></workbook>';
    return s;
  }

  function sheetXML(sh) {
    const cols = sh.columns || [];
    const rows = sh.rows || [];
    const lastCol = Math.max(0, cols.length - 1);
    let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetViews><sheetView workbookViewId="0" tabSelected="' + (sh.selected ? 1 : 0) + '">' +
      '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>';
    if (cols.length) {
      x += '<cols>';
      cols.forEach(function (c, i) {
        const w = c.width || Math.min(42, Math.max(10, String(c.label || '').length * 2 + 4));
        x += '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>';
      });
      x += '</cols>';
    }
    x += '<sheetData>';
    x += '<row r="1" ht="26" customHeight="1">';
    cols.forEach(function (c, i) {
      x += '<c r="' + colLetter(i) + '1" t="inlineStr" s="1"><is><t>' + xmlEsc(c.label) + '</t></is></c>';
    });
    x += '</row>';
    rows.forEach(function (row, ri) {
      const r = ri + 2;
      x += '<row r="' + r + '" ht="22" customHeight="1">';
      cols.forEach(function (c, ci) {
        const val = row[ci];
        if (val === undefined || val === null || val === '') {
          x += '<c r="' + colLetter(ci) + r + '" s="2"/>';
        } else {
          x += '<c r="' + colLetter(ci) + r + '" t="inlineStr" s="2"><is><t xml:space="preserve">' + xmlEsc(val) + '</t></is></c>';
        }
      });
      x += '</row>';
    });
    x += '</sheetData>';
    if (cols.length) {
      x += '<autoFilter ref="A1:' + colLetter(lastCol) + (rows.length + 1) + '"/>';
    }
    x += '</worksheet>';
    return x;
  }

  function buildXLSX(sheets) {
    const used = new Set();
    const prepared = sheets.map(function (sh, i) {
      return { name: sheetName(sh.name, i, used), columns: sh.columns || [], rows: sh.rows || [], selected: i === 0 };
    });
    const files = [];
    files.push({
      name: '[Content_Types].xml',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
        prepared.map(function (_, i) {
          return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
        }).join('') +
        '</Types>'
    });
    files.push({
      name: '_rels/.rels',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>'
    });
    files.push({ name: 'xl/workbook.xml', data: workbookXML(prepared) });
    files.push({
      name: 'xl/_rels/workbook.xml.rels',
      data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        prepared.map(function (_, i) {
          return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>';
        }).join('') +
        '<Relationship Id="rId' + (prepared.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
        '</Relationships>'
    });
    files.push({ name: 'xl/styles.xml', data: STYLES });
    prepared.forEach(function (sh, i) {
      files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: sheetXML(sh) });
    });
    return zip(files);
  }

  /* ---------------- PDF / print ---------------- */
  function printDoc(opts) {
    const title = opts.title || '青途导出';
    const subtitle = opts.subtitle || '';
    const landscape = opts.landscape !== false;
    const body = opts.body || '';
    const doc = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>' + U.esc(title) + '</title><style>' +
      '*{box-sizing:border-box}body{font-family:"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif;color:#1b2320;margin:0;padding:26px 30px;font-size:10.5px;line-height:1.6;background:#fff}' +
      'h1{font-size:20px;margin:0 0 4px;letter-spacing:.02em;font-weight:650}' +
      '.meta{display:flex;justify-content:space-between;gap:16px;color:#6f7a73;font-size:9.5px;border-bottom:1.5px solid #1e6a56;padding-bottom:10px;margin-bottom:14px}' +
      '.meta .brand{letter-spacing:.16em;color:#1e6a56;font-weight:600}' +
      'table{width:100%;border-collapse:collapse;font-size:9px}' +
      'th{background:#1e6a56;color:#fff;text-align:left;padding:6px 7px;font-weight:600;white-space:nowrap;font-size:8.5px}' +
      'td{border-bottom:1px solid #e3ded2;padding:5px 7px;vertical-align:top;word-break:break-word}' +
      'tr:nth-child(even) td{background:#faf8f2}' +
      '.foot{margin-top:14px;display:flex;justify-content:space-between;color:#98a19b;font-size:8px;border-top:1px solid #e3ded2;padding-top:6px}' +
      '.rpt h2{font-size:14px;margin:16px 0 6px;color:#164f41}.rpt h3{font-size:11.5px;margin:12px 0 4px}.rpt p{margin:5px 0}' +
      '.rpt ul{padding-left:18px;margin:5px 0}.rpt li{margin:2px 0}' +
      '@page{size:A4 ' + (landscape ? 'landscape' : 'portrait') + ';margin:12mm}' +
      '@media print{body{padding:0}}' +
      '</style></head><body>' +
      '<h1>' + U.esc(title) + '</h1>' +
      '<div class="meta"><span>' + (subtitle || '青途 · 个人成长知识库') + '</span><span class="brand">青途 QINGTU</span></div>' +
      body +
      '<div class="foot"><span>由青途 QINGTU 生成 · 数据保存在本地</span><span>' + U.fmtDate(U.todayISO(), 'long') + '</span></div>' +
      '</body></html>';
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;';
    document.body.appendChild(iframe);
    const win = iframe.contentWindow;
    win.document.open();
    win.document.write(doc);
    win.document.close();
    const run = function () {
      try {
        win.focus();
        win.print();
      } catch (e) { U.toast('打印窗口打开失败，请检查浏览器设置', 'error'); }
      setTimeout(function () { iframe.remove(); }, 60000);
    };
    if (win.document.readyState === 'complete') setTimeout(run, 260);
    else win.onload = function () { setTimeout(run, 260); };
    return true;
  }

  function printTable(title, subtitle, columns, rows, landscape) {
    const head = '<tr>' + columns.map(function (c) { return '<th>' + U.esc(c.label || c) + '</th>'; }).join('') + '</tr>';
    const body = rows.map(function (r) {
      return '<tr>' + columns.map(function (c, i) {
        return '<td>' + U.esc(Array.isArray(r) ? r[i] : r[c.key]) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return printDoc({ title: title, subtitle: subtitle, landscape: landscape !== false, body: '<table><thead>' + head + '</thead><tbody>' + body + '</tbody></table>' });
  }

  /* ---------------- SVG -> PNG ---------------- */
  function svgToPng(svg, filename, scale) {
    return new Promise(function (resolve, reject) {
      try {
        const clone = svg.cloneNode(true);
        const vb = svg.getAttribute('viewBox');
        let w = 0, h = 0;
        if (vb) {
          const p = vb.split(/[\s,]+/).map(Number);
          w = p[2]; h = p[3];
        } else {
          const box = svg.getBoundingClientRect();
          w = box.width; h = box.height;
        }
        if (!w || !h) { w = 1200; h = 700; }
        const ratio = scale || 2;
        const W = Math.round(w * ratio), H = Math.round(h * ratio);
        clone.setAttribute('width', W);
        clone.setAttribute('height', H);
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.style.fontFamily = '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';
        const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        bg.setAttribute('x', 0); bg.setAttribute('y', 0);
        bg.setAttribute('width', '100%'); bg.setAttribute('height', '100%');
        bg.setAttribute('fill', '#fdfbf6');
        clone.insertBefore(bg, clone.firstChild);
        const xml = new XMLSerializer().serializeToString(clone);
        const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = function () {
          const canvas = document.createElement('canvas');
          canvas.width = W; canvas.height = H;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#fdfbf6';
          ctx.fillRect(0, 0, W, H);
          ctx.drawImage(img, 0, 0, W, H);
          URL.revokeObjectURL(url);
          canvas.toBlob(function (b) {
            if (!b) { reject(new Error('图片生成失败')); return; }
            U.download(b, filename);
            resolve(true);
          }, 'image/png');
        };
        img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('图片渲染失败')); };
        img.src = url;
      } catch (e) { reject(e); }
    });
  }

  function toCSV(columns, rows) {
    const lines = [columns.map(function (c) { return U.csvCell(c.label || c); }).join(',')];
    rows.forEach(function (r) {
      lines.push(columns.map(function (c, i) {
        return U.csvCell(Array.isArray(r) ? r[i] : (c.key ? r[c.key] : ''));
      }).join(','));
    });
    return '\uFEFF' + lines.join('\r\n');
  }

  KB.export = {
    xlsx: function (sheets, filename) {
      const data = buildXLSX(sheets);
      U.download(new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), filename);
    },
    csv: function (columns, rows, filename) {
      U.downloadText(toCSV(columns, rows), filename, 'text/csv');
    },
    json: function (obj, filename) {
      U.downloadText(JSON.stringify(obj, null, 2), filename, 'application/json');
    },
    markdown: function (text, filename) {
      U.downloadText(text, filename, 'text/markdown');
    },
    printTable: printTable,
    printDoc: printDoc,
    svgToPng: svgToPng,
    buildXLSX: buildXLSX
  };
})(window.KB);

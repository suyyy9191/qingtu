/* ============================================================
   青途 · tiny safe markdown renderer (no dependency)
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const esc = KB.util.esc;

  function inline(s) {
    let t = esc(s);
    t = t.replace(/`([^`]+)`/g, function (_, c) { return '<code>' + c + '</code>'; });
    t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, function (_, pre, c) { return pre + '<em>' + c + '</em>'; });
    t = t.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    t = t.replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, function (_, pre, url) {
      return pre + '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + url + '</a>';
    });
    return t;
  }

  function splitRow(row) {
    return String(row).trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (s) { return s.trim(); });
  }

  function renderTable(header, rows) {
    let h = '<div class="md-table-wrap"><table class="md-table"><thead><tr>' +
      header.map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') + '</tr></thead><tbody>';
    rows.forEach(function (r) {
      h += '<tr>' + header.map(function (_, i) { return '<td>' + inline(r[i] || '') + '</td>'; }).join('') + '</tr>';
    });
    h += '</tbody></table></div>';
    return h;
  }

  function render(src) {
    if (!src) return '';
    const lines = String(src).replace(/\r\n/g, '\n').split('\n');
    const out = [];
    let listType = null, listItems = [], para = [];

    function flushPara() {
      if (para.length) {
        out.push('<p>' + para.map(inline).join('<br>') + '</p>');
        para = [];
      }
    }
    function flushList() {
      if (listType) {
        out.push('<' + listType + '>' + listItems.map(function (it) { return '<li>' + inline(it) + '</li>'; }).join('') + '</' + listType + '>');
        listType = null; listItems = [];
      }
    }

    let i = 0;
    while (i < lines.length) {
      const raw = lines[i];
      const line = raw.replace(/\s+$/, '');
      let m;
      // table: header row + separator row
      if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|?[\s:\-|]+\|?\s*$/.test(lines[i + 1]) && lines[i + 1].indexOf('-') >= 0) {
        flushPara(); flushList();
        const header = splitRow(line);
        const rows = [];
        i += 2;
        while (i < lines.length && /^\s*\|/.test(lines[i])) {
          rows.push(splitRow(lines[i]));
          i++;
        }
        out.push(renderTable(header, rows));
        continue;
      }
      if (!line.trim()) { flushPara(); flushList(); i++; continue; }
      if (/^###\s+/.test(line)) { flushPara(); flushList(); out.push('<h3>' + inline(line.replace(/^###\s+/, '')) + '</h3>'); i++; continue; }
      if (/^##\s+/.test(line)) { flushPara(); flushList(); out.push('<h2>' + inline(line.replace(/^##\s+/, '')) + '</h2>'); i++; continue; }
      if (/^#\s+/.test(line)) { flushPara(); flushList(); out.push('<h1>' + inline(line.replace(/^#\s+/, '')) + '</h1>'); i++; continue; }
      if (/^>\s?/.test(line)) { flushPara(); flushList(); out.push('<blockquote>' + inline(line.replace(/^>\s?/, '')) + '</blockquote>'); i++; continue; }
      if (/^(-{3,}|\*{3,})$/.test(line.trim())) { flushPara(); flushList(); out.push('<hr>'); i++; continue; }
      if ((m = line.match(/^[-*+]\s+(.+)$/))) {
        flushPara();
        if (listType && listType !== 'ul') flushList();
        listType = 'ul'; listItems.push(m[1]); i++; continue;
      }
      if ((m = line.match(/^\d+[.)]\s+(.+)$/))) {
        flushPara();
        if (listType && listType !== 'ol') flushList();
        listType = 'ol'; listItems.push(m[1]); i++; continue;
      }
      if (listType) flushList();
      para.push(line);
      i++;
    }
    flushPara(); flushList();
    return out.join('');
  }

  function plain(src) {
    return String(src || '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/\|/g, ' ')
      .replace(/[#>*_~\-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  KB.md = { render: render, plain: plain, inline: inline };
})(window.KB);

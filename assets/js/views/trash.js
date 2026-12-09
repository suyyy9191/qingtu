/* ============================================================
   青途 · recycle bin
   Soft-deleted events stay here until explicitly purged.
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;
  const S = function () { return KB.store; };
  const V = KB.views = KB.views || {};
  const esc = U.esc;

  function catOf(e) { return S().category(e.categoryId) || { name: '未分类', color: 'var(--muted)' }; }
  function attachmentCount(e) { return (e.attachments || []).length; }
  function attachmentBytes(e) { return U.sum(e.attachments || [], function (a) { return a.size || 0; }); }

  V.trash = {
    render: function () {
      const store = S();
      const list = store.trashEvents();
      const bytes = store.trashBytes();
      const recent = list[0];
      const oldest = list[list.length - 1];
      let html = '<div class="page-intro"><div><h2>回收站</h2><p>删除的经历会先来到这里。只有在这里「彻底删除」后，才会真正从软件中移除。</p></div>' +
        '<div class="actions"><a class="btn" href="#/events">' + U.icon('book') + '返回事件库</a>' +
        (list.length ? '<button class="btn" id="trash-restore-all">' + U.icon('check') + '全部恢复</button>' +
          '<button class="btn danger" id="trash-empty">' + U.icon('trash') + '清空回收站</button>' : '') +
        '</div></div>';

      html += '<div class="kpi-row trash-kpis">' +
        '<div class="card kpi"><div class="kpi-top"><span class="kpi-label">回收站条目</span><span class="kpi-ic">' + U.icon('trash') + '</span></div><div class="kpi-num">' + list.length + '<small>条</small></div><div class="kpi-foot"><span>保留经历与附件，等待你确认</span></div></div>' +
        '<div class="card kpi"><div class="kpi-top"><span class="kpi-label">占用空间</span><span class="kpi-ic">' + U.icon('db') + '</span></div><div class="kpi-num" style="font-size:27px">' + U.bytes(bytes) + '</div><div class="kpi-foot"><span>彻底删除后释放</span></div></div>' +
        '<div class="card kpi"><div class="kpi-top"><span class="kpi-label">最近移入</span><span class="kpi-ic">' + U.icon('clock') + '</span></div><div class="kpi-num" style="font-size:22px">' + (recent ? U.relative(recent.deletedAt) : '—') + '</div><div class="kpi-foot"><span>' + (!recent ? '还没有被删除的经历' : list.length === 1 ? '这是目前唯一被删除的经历' : '最早：' + U.fmtDate(oldest.deletedAt, 'short')) + '</span></div></div>' +
        '</div>';

      if (!list.length) {
        html += '<div class="card" style="margin-top:16px"><div class="empty"><div class="em-ic">' + U.icon('trash') + '</div><h3>回收站是空的</h3><p>在事件库或经历详情中点击「移入回收站」的经历会出现在这里。彻底删除前，随时可以恢复。</p><a class="btn primary" href="#/events">' + U.icon('book') + '回到事件库</a></div></div>';
        return html;
      }

      html += '<div class="callout amber" style="margin-top:16px">' + U.icon('info') + '<span><b>移入回收站 ≠ 删除。</b>这里的经历不会出现在总表、图表和 AI 检索中，但仍然保存在本地，附件也不会释放。只有点击「彻底删除」或「清空回收站」，才会永久移除。</span></div>';

      html += '<div class="sec-head"><h2>已删除的经历</h2><p>共 ' + list.length + ' 条 · ' + U.bytes(bytes) + ' 附件占用</p></div>';
      html += '<div class="trash-list">' + list.map(function (e) {
        const c = catOf(e);
        const tags = S().tagNames(e).slice(0, 4);
        const files = attachmentCount(e);
        return '<article class="card trash-card" style="--cat-color:' + c.color + '">' +
          '<div class="trash-rail"></div>' +
          '<div class="trash-body">' +
          '<div class="trash-top"><span class="cat-pill" style="--cat-color:' + c.color + '"><i class="dot"></i>' + esc(c.name) + '</span>' +
          (e.fields && e.fields.level ? '<span class="level-badge ' + U.levelClass(e.fields.level) + '">' + esc(e.fields.level) + '</span>' : '') +
          '<span class="badge outline">' + U.icon('clock', 'sm') + (U.relative(e.deletedAt) + '删除') + '</span>' +
          '<span class="spacer"></span><span class="small muted">' + U.fmtDate(e.deletedAt, 'dot') + '</span></div>' +
          '<h3>' + esc(e.title) + '</h3>' +
          '<div class="ev-sub"><span>' + U.fmtDate(e.date, 'long') + '</span><i class="sep"></i><span>' + U.termLabel(S().eventTerm(e)) + '</span>' +
          (files ? '<i class="sep"></i><span>' + U.icon('clip', 'sm') + ' ' + files + ' 个附件 · ' + U.bytes(attachmentBytes(e)) + '</span>' : '') +
          '</div>' +
          (tags.length ? '<div class="ev-tags">' + tags.map(function (t) { return '<span class="tag-pill">' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
          '</div>' +
          '<div class="trash-actions">' +
          '<button class="btn sm" data-restore="' + e.id + '">' + U.icon('check', 'sm') + '恢复</button>' +
          '<button class="btn sm danger" data-purge="' + e.id + '">' + U.icon('trash', 'sm') + '彻底删除</button>' +
          '</div></article>';
      }).join('') + '</div>';

      html += '<div class="meta-foot">提示：彻底删除会同时移除该经历挂载的附件文件与双向链接，操作不可撤销。建议先在「设置 → 数据与备份」中导出 JSON 备份。</div>';
      return html;
    },

    mount: function () {
      const self = this;
      const list = S().trashEvents();

      U.$$('[data-restore]').forEach(function (b) {
        b.addEventListener('click', function () {
          const id = b.getAttribute('data-restore');
          S().restoreEvent(id);
          KB.app.refresh(true);
          U.toast('已恢复到事件库');
        });
      });

      U.$$('[data-purge]').forEach(function (b) {
        b.addEventListener('click', async function () {
          const id = b.getAttribute('data-purge');
          const ev = S().event(id);
          if (!ev) return;
          const files = attachmentCount(ev);
          const ok = await U.confirm({
            title: '彻底删除这段经历？',
            message: '「' + esc(ev.title) + '」将从软件中永久移除' + (files ? '，并删除 ' + files + ' 个附件（' + U.bytes(attachmentBytes(ev)) + '）' : '') + '，同时清理相关双向链接。此操作不可恢复。',
            confirmText: '彻底删除',
            danger: true
          });
          if (!ok) return;
          S().purgeEvent(id);
          KB.app.refresh(true);
          U.toast('已彻底删除');
        });
      });

      const restoreAll = document.getElementById('trash-restore-all');
      if (restoreAll) restoreAll.addEventListener('click', async function () {
        const ok = await U.confirm({
          title: '恢复全部经历？',
          message: '回收站中的 ' + list.length + ' 条经历将全部回到事件库、总表与图表中。',
          confirmText: '全部恢复',
          danger: false
        });
        if (!ok) return;
        const n = S().restoreAllTrash();
        KB.app.refresh(true);
        U.toast('已恢复 ' + n + ' 条经历');
      });

      const empty = document.getElementById('trash-empty');
      if (empty) empty.addEventListener('click', async function () {
        const bytes = S().trashBytes();
        const files = U.sum(list, attachmentCount);
        const ok = await U.confirm({
          title: '清空回收站？',
          message: '将永久删除回收站中的 ' + list.length + ' 条经历' + (files ? '、' + files + ' 个附件（' + U.bytes(bytes) + '）' : '') + '，并清理相关链接。此操作不可恢复。',
          confirmText: '清空回收站',
          danger: true
        });
        if (!ok) return;
        const n = S().emptyTrash();
        KB.app.refresh(true);
        U.toast('已彻底删除 ' + n + ' 条经历');
      });
    }
  };
})(window.KB);

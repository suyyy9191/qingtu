/* ============================================================
   青途 · settings
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;
  const S = function () { return KB.store; };
  const V = KB.views = KB.views || {};
  const esc = U.esc;

  const SECTIONS = [
    { id: 'profile', label: '个人资料', icon: 'user' },
    { id: 'categories', label: '分类与字段', icon: 'layers' },
    { id: 'tags', label: '标签体系', icon: 'tag' },
    { id: 'data', label: '数据与备份', icon: 'db' },
    { id: 'ai', label: 'AI 增强', icon: 'spark' },
    { id: 'ocr', label: 'OCR 识别', icon: 'camera' },
    { id: 'about', label: '关于青途', icon: 'info' }
  ];

  V.settings = {
    section: 'profile',

    render: function (params) {
      const ids = SECTIONS.map(function (s) { return s.id; });
      this.section = ids.indexOf(params.section) >= 0 ? params.section : 'profile';
      const store = S();
      let html = '<div class="page-intro"><div><h2>设置</h2><p>调整资料、分类与字段，管理本地数据，配置可选的 AI 与 OCR 能力。</p></div>' +
        '<div class="actions"><span class="badge ' + (store.mode === 'idb' ? 'brand' : 'outline') + '">' + (store.mode === 'idb' ? 'IndexedDB 已连接' : store.mode === 'local' ? '本地存储模式' : '内存模式') + '</span></div></div>';
      html += '<div class="set-layout"><div class="set-nav">' + SECTIONS.map(function (s) {
        return '<button data-section="' + s.id + '" class="' + (V.settings.section === s.id ? 'on' : '') + '">' + U.icon(s.icon, 'sm') + s.label + '</button>';
      }).join('') + '</div><div class="set-panel" id="set-panel">' + this.sectionHTML() + '</div></div>';
      return html;
    },

    sectionHTML: function () {
      const store = S();
      const p = store.state.profile;
      const sec = this.section;
      if (sec === 'profile') {
        return '<div class="card set-section"><div class="card-hd"><div><h3>个人资料</h3><p>用于总表与导出材料的署名信息，只保存在本地。</p></div></div><div class="card-bd">' +
          '<div class="row" style="gap:14px;margin-bottom:18px"><span class="avatar" style="width:52px;height:52px;font-size:22px">' + esc((p.name || '同').slice(0, 1)) + '</span><div><b style="font-size:14px">' + esc(p.name || '同学') + '</b><p class="small muted">' + esc(p.school || '未填写学校') + ' · ' + esc(p.major || '未填写专业') + '</p></div></div>' +
          '<div class="form-grid">' +
          '<div class="field"><label>姓名</label><input class="input" id="p-name" value="' + esc(p.name) + '"></div>' +
          '<div class="field"><label>学校</label><input class="input" id="p-school" value="' + esc(p.school) + '" placeholder="如：江南理工大学"></div>' +
          '<div class="field"><label>专业</label><input class="input" id="p-major" value="' + esc(p.major) + '" placeholder="如：机械设计制造及其自动化"></div>' +
          '<div class="field"><label>学历</label><select class="select" id="p-degree"><option' + (p.degree === '本科' ? ' selected' : '') + '>本科</option><option' + (p.degree === '硕士' ? ' selected' : '') + '>硕士</option><option' + (p.degree === '博士' ? ' selected' : '') + '>博士</option><option' + (p.degree === '专科' ? ' selected' : '') + '>专科</option></select></div>' +
          '<div class="field"><label>入学年份</label><input class="input" id="p-enroll" type="number" min="2000" max="2100" value="' + p.enrollYear + '"><span class="hint">决定学期与学年的换算方式</span></div>' +
          '<div class="field"><label>毕业年份</label><input class="input" id="p-grad" type="number" min="2000" max="2100" value="' + p.gradYear + '"></div>' +
          '<div class="field span2"><label>一句话简介</label><input class="input" id="p-bio" value="' + esc(p.bio || '') + '" placeholder="如：把每一次经历，变成看得见的成长。"></div>' +
          '</div><div class="row" style="margin-top:18px"><button class="btn primary" id="p-save">' + U.icon('check', 'sm') + '保存资料</button><span class="small muted">修改入学年份会重新计算所有经历的学期归属</span></div>' +
          '</div></div>';
      }
      if (sec === 'categories') {
        return '<div class="card set-section"><div class="card-hd"><div><h3>分类与字段</h3><p>八大默认分类可自定义字段；也可以添加自己的分类。</p></div><div class="row"><button class="btn sm" id="cat-add">' + U.icon('plus', 'sm') + '新增分类</button></div></div><div class="card-bd">' +
          '<div class="cat-manage">' + store.state.categories.map(function (c) {
            const count = store.activeEvents().filter(function (e) { return e.categoryId === c.id; }).length;
            return '<div class="cat-manage-row" style="--cat-color:' + c.color + '"><i class="cdot"></i><div style="flex:1;min-width:0"><b>' + esc(c.name) + '</b><small>' + (c.fields || []).length + ' 个字段 · ' + count + ' 条记录' + (c.custom ? ' · 自定义' : '') + '</small></div>' +
              '<button class="btn sm ghost" data-cat-edit="' + c.id + '">' + U.icon('edit', 'sm') + '编辑</button>' +
              (c.custom ? '<button class="btn sm ghost" data-cat-del="' + c.id + '">' + U.icon('trash', 'sm') + '</button>' : '') + '</div>';
          }).join('') + '</div>' +
          '<div class="callout" style="margin-top:14px">' + U.icon('info') + '<span>字段决定录入表单与总表列。删除字段不会删除已有数据，但该字段将不再显示。</span></div>' +
          '</div></div>';
      }
      if (sec === 'tags') {
        const tree = store.tagTree();
        return '<div class="card set-section"><div class="card-hd"><div><h3>标签体系</h3><p>两级标签，用来横向聚合经历、驱动关联网络。</p></div></div><div class="card-bd">' +
          '<div class="row" style="gap:8px;margin-bottom:16px"><input class="input" id="tag-new" placeholder="新标签名称" style="max-width:200px"><select class="select" id="tag-parent" style="max-width:180px"><option value="">作为一级标签</option>' +
          store.state.tags.filter(function (t) { return !t.parentId; }).map(function (t) { return '<option value="' + t.id + '">' + esc(t.name) + ' 下</option>'; }).join('') + '</select><button class="btn primary" id="tag-add">' + U.icon('plus', 'sm') + '添加</button></div>' +
          '<div class="cat-manage">' + tree.map(function (node) {
            let h = '<div class="cat-manage-row" style="background:var(--surface)"><b>' + esc(node.tag.name) + '</b><span class="count-pill">' + store.tagUsage(node.tag.id) + '</span><span class="spacer"></span><button class="icon-btn sm" data-tag-rename="' + node.tag.id + '">' + U.icon('edit', 'sm') + '</button><button class="icon-btn sm" data-tag-del="' + node.tag.id + '">' + U.icon('trash', 'sm') + '</button></div>';
            node.children.forEach(function (t) {
              h += '<div class="cat-manage-row" style="margin-left:16px;background:var(--surface-2)"><span class="tag-pill">' + esc(t.name) + '</span><span class="count-pill">' + store.tagUsage(t.id) + ' 条</span><span class="spacer"></span><button class="icon-btn sm" data-tag-rename="' + t.id + '">' + U.icon('edit', 'sm') + '</button><button class="icon-btn sm" data-tag-del="' + t.id + '">' + U.icon('trash', 'sm') + '</button></div>';
            });
            return h;
          }).join('') + '</div></div></div>';
      }
      if (sec === 'data') {
        const atts = U.sum(store.state.events, function (e) { return (e.attachments || []).length; });
        return '<div class="card set-section"><div class="card-hd"><div><h3>数据与备份</h3><p>本地优先。建议每月导出一份 JSON 备份到个人云盘。</p></div></div><div class="card-bd">' +
          '<div class="row" style="justify-content:space-between;padding:4px 0 14px;border-bottom:1px solid var(--line)"><div><div class="storage-big" id="set-storage">—</div><p class="small muted">' + (store.mode === 'idb' ? 'IndexedDB 本地数据库' : store.mode === 'local' ? '浏览器 localStorage（容量有限）' : '内存模式（刷新即丢失）') + ' · ' + atts + ' 个附件</p></div><span class="badge brand">' + store.activeEvents().length + ' 条记录' + (store.trashCount() ? ' · 回收站 ' + store.trashCount() : '') + '</span></div>' +
          '<div class="set-row"><div class="set-label"><b>附件另存到系统文件夹</b><small id="folder-status">' + esc(KB.folder ? KB.folder.statusText() : '当前浏览器不支持文件夹另存') + '</small></div><div class="set-ctrl" style="flex-wrap:wrap;justify-content:flex-end"><button class="btn sm" id="data-folder-choose">选择文件夹</button><button class="btn sm" id="data-folder-export">现有附件另存</button><button class="btn sm ghost" id="data-folder-clear">断开</button></div></div>' +
          '<div class="callout" style="margin:4px 0 10px">' + U.icon('info') + '<span>选择文件夹后，新上传的照片会<b>同时另存一份真实文件</b>到该文件夹（建议新建 <code>D:\\青途照片</code>）。文件名会自动带上<b>日期、经历标题、分类、奖项等级和原文件名</b>；清理浏览器数据不会删除文件夹里的副本，应用内删除附件也不会自动删除文件夹里的文件，避免误删。</span></div>' +
          '<div class="set-row"><div class="set-label"><b>完整备份（JSON）</b><small>包含所有经历、分类、标签、目标与附件文件，可用于换设备迁移。</small></div><div class="set-ctrl"><button class="btn sm primary" id="data-json-full">' + U.icon('download', 'sm') + '导出</button></div></div>' +
          '<div class="set-row"><div class="set-label"><b>轻量备份（JSON）</b><small>仅结构化数据，不含附件，文件体积小。</small></div><div class="set-ctrl"><button class="btn sm" id="data-json">' + U.icon('download', 'sm') + '导出</button></div></div>' +
          '<div class="set-row"><div class="set-label"><b>Markdown 全库</b><small>按学期与分类整理的纯文本版本，便于长期归档与阅读。</small></div><div class="set-ctrl"><button class="btn sm" id="data-md">' + U.icon('book', 'sm') + '导出</button></div></div>' +
          '<div class="set-row"><div class="set-label"><b>导入 JSON</b><small>从青途导出的备份恢复，将覆盖当前本地数据。</small></div><div class="set-ctrl"><input type="file" id="data-import" accept="application/json,.json" style="display:none"><button class="btn sm" id="data-import-btn">' + U.icon('upload', 'sm') + '选择文件</button></div></div>' +
          '<div class="set-row"><div class="set-label"><b>重新载入示例数据</b><small>载入一套完整的大学四年示例，用于体验全部功能。</small></div><div class="set-ctrl"><button class="btn sm" id="data-demo">载入示例</button></div></div>' +
          '<div class="set-row"><div class="set-label"><b class="danger">清空所有数据</b><small>删除全部经历、标签、目标与附件，保留个人资料与分类配置。</small></div><div class="set-ctrl"><button class="btn sm danger" id="data-clear">清空</button></div></div>' +
          '</div></div>';
      }
      if (sec === 'ai') {
        const ai = store.state.settings.ai || {};
        return '<div class="card set-section"><div class="card-hd"><div><h3>AI 增强</h3><p>可选。接入兼容 OpenAI Chat Completions 的接口，用于更自然的问答与总结。</p></div></div><div class="card-bd">' +
          '<div class="set-row"><div class="set-label"><b>启用大模型增强</b><small>关闭时使用完全离线的本地规则引擎，功能不受影响。</small></div><div class="set-ctrl"><button class="switch ' + (ai.enabled ? 'on' : '') + '" id="ai-enabled" role="switch" aria-checked="' + !!ai.enabled + '"></button></div></div>' +
          '<div class="form-grid" style="margin-top:12px">' +
          '<div class="field span2"><label>接口地址（Base URL）</label><input class="input" id="ai-base" value="' + esc(ai.baseURL || '') + '" placeholder="https://api.deepseek.com/v1"><span class="hint">需以 /v1 结尾，实际请求路径为 /chat/completions</span></div>' +
          '<div class="field"><label>模型</label><input class="input" id="ai-model" value="' + esc(ai.model || '') + '" placeholder="deepseek-chat"></div>' +
          '<div class="field"><label>API Key</label><input class="input" id="ai-key" type="password" value="' + esc(ai.key || '') + '" placeholder="sk-…"></div>' +
          '<div class="field"><label>温度</label><input class="input" id="ai-temp" type="number" min="0" max="1.5" step="0.1" value="' + (ai.temperature === undefined ? .5 : ai.temperature) + '"></div>' +
          '<div class="field"><label>快速填入</label><div class="row wrap" style="gap:6px"><button class="chip" data-ai-preset="deepseek">DeepSeek</button><button class="chip" data-ai-preset="openai">OpenAI</button></div></div>' +
          '</div>' +
          '<div class="row" style="margin-top:16px;flex-wrap:wrap"><button class="btn primary" id="ai-save">' + U.icon('check', 'sm') + '保存配置</button><button class="btn" id="ai-test">测试连接</button><span class="small muted" id="ai-status">' + (KB.ai.isEnabled() ? '已启用 · 请求会发送到你的接口' : '未启用 · 完全本地运行') + '</span></div>' +
          '<div class="callout amber" style="margin-top:16px">' + U.icon('info') + '<span>API Key 仅保存在本机浏览器数据库中，不会上传到青途服务器（也不存在青途服务器）。若浏览器直连接口遇到 CORS 限制，可改用支持跨域的服务或本地代理。</span></div>' +
          '</div></div>';
      }
      if (sec === 'ocr') {
        const ocr = store.state.settings.ocr || {};
        return '<div class="card set-section"><div class="card-hd"><div><h3>OCR 识别</h3><p>上传奖状、证书图片，自动提取时间、奖项与颁发单位。</p></div></div><div class="card-bd">' +
          '<div class="set-row"><div class="set-label"><b>识别语言</b><small>中英文混合证书建议使用「简体中文（含英文）」。</small></div><div class="set-ctrl"><select class="select" id="ocr-lang" style="width:180px"><option value="chi_sim">简体中文（含英文）</option><option value="eng">仅英文</option></select></div></div>' +
          '<div class="set-row"><div class="set-label"><b>识别引擎</b><small>Tesseract.js 在浏览器内运行。首次使用需联网下载中文模型（约 15MB），之后可离线复用。</small></div><div class="set-ctrl"><button class="btn sm" id="ocr-check">检测引擎</button></div></div>' +
          '<div class="set-row"><div class="set-label"><b>无网络时的替代方案</b><small>可以直接粘贴手机 OCR、微信「提取文字」等工具得到的内容，解析器同样能提取结构化字段。</small></div><div class="set-ctrl"><a class="btn sm ghost" href="#/events">去事件库试用 →</a></div></div>' +
          '<div class="callout" style="margin-top:14px">' + U.icon('info') + '<span>图片只在浏览器内处理，不会上传到任何服务器。识别结果需要人工核对，尤其是日期与奖项等级。</span></div>' +
          '<p class="small muted" id="ocr-status" style="margin-top:10px"></p>' +
          '</div></div>';
      }
      return '<div class="card set-section"><div class="card-hd"><div><h3>关于青途</h3><p>QINGTU · 个人成长知识库</p></div><span class="badge outline">v1.0.4</span></div><div class="card-bd">' +
        '<div class="row" style="gap:13px;margin-bottom:14px"><img src="assets/logo.png" width="58" height="58" alt="青途 logo" style="border-radius:14px;border:1px solid var(--line);box-shadow:var(--shadow-sm)"><div><b style="font-size:15px">青途 QINGTU</b><p class="small muted" style="margin-top:2px">把大学四年，长成一张看得见的图</p></div></div>' +
        '<p class="md" style="margin-bottom:14px">青途把大学四年的课程、竞赛、科研、实习、学生工作、荣誉、技能与生活收进一个本地数据库，自动生成总表、鱼骨图、能力网格、雷达图与关系网络，并支持一键导出综测、简历、评优材料。</p>' +
        '<div class="grid g2" style="gap:10px">' +
        '<div class="board-stat"><span>数据存储</span><b style="font-size:16px;margin-top:6px">本地优先</b><small>IndexedDB / localStorage</small></div>' +
        '<div class="board-stat"><span>导出格式</span><b style="font-size:16px;margin-top:6px">XLSX · CSV · MD · PDF</b><small>零外部依赖生成</small></div>' +
        '</div>' +
        '<div class="divider"></div><h3 style="font-size:13px;margin-bottom:8px">键盘快捷键</h3><div class="stack"><div class="row" style="justify-content:space-between"><span class="small muted">全局搜索 / 命令面板</span><kbd>Ctrl / ⌘ + K</kbd></div><div class="row" style="justify-content:space-between"><span class="small muted">关闭弹层</span><kbd>Esc</kbd></div></div>' +
        '<div class="callout" style="margin-top:16px">' + U.icon('info') + '<span>当前为示例数据（虚构人物与经历），可在「数据与备份」中清空后开始记录自己的大学。</span></div>' +
        '</div></div>';
    },

    mount: function (el) {
      const self = this;
      U.$$('[data-section]', el).forEach(function (b) {
        b.addEventListener('click', function () { KB.app.go('#/settings?section=' + b.getAttribute('data-section')); });
      });
      const sec = this.section;
      if (sec === 'profile') {
        el.querySelector('#p-save').addEventListener('click', function () {
          S().updateProfile({
            name: el.querySelector('#p-name').value.trim() || '同学',
            school: el.querySelector('#p-school').value.trim(),
            major: el.querySelector('#p-major').value.trim(),
            degree: el.querySelector('#p-degree').value,
            enrollYear: Number(el.querySelector('#p-enroll').value) || 2023,
            gradYear: Number(el.querySelector('#p-grad').value) || 2027,
            bio: el.querySelector('#p-bio').value.trim()
          });
          KB.app.applyTheme();
          KB.app.refresh(true);
          U.toast('个人资料已保存');
        });
      }
      if (sec === 'categories') {
        const add = el.querySelector('#cat-add');
        if (add) add.addEventListener('click', function () { self.editCategory(null); });
        U.$$('[data-cat-edit]', el).forEach(function (b) {
          b.addEventListener('click', function () { self.editCategory(b.getAttribute('data-cat-edit')); });
        });
        U.$$('[data-cat-del]', el).forEach(function (b) {
          b.addEventListener('click', async function () {
            const id = b.getAttribute('data-cat-del');
            const c = S().category(id);
            const n = S().state.events.filter(function (e) { return e.categoryId === id; }).length;
            const ok = await U.confirm({ title: '删除分类「' + c.name + '」？', message: '该分类下的 ' + n + ' 条经历也会被删除，且不可恢复。', confirmText: '删除分类' });
            if (!ok) return;
            S().removeCategory(id);
            KB.app.refresh(true);
            U.toast('分类已删除');
          });
        });
      }
      if (sec === 'tags') {
        el.querySelector('#tag-add').addEventListener('click', function () {
          const name = el.querySelector('#tag-new').value.trim();
          const parent = el.querySelector('#tag-parent').value || null;
          if (!name) { U.toast('请输入标签名称', 'warn'); return; }
          S().addTag(name, parent);
          KB.app.refresh(true);
          U.toast('标签已添加');
        });
        U.$$('[data-tag-rename]', el).forEach(function (b) {
          b.addEventListener('click', function () {
            const t = S().tag(b.getAttribute('data-tag-rename'));
            const modal = U.modal({
              title: '重命名标签',
              body: '<input class="input" id="tag-rename-input" value="' + esc(t.name) + '">',
              footer: '<button class="btn" data-close>取消</button><button class="btn primary" id="tag-rename-save">保存</button>'
            });
            modal.el.querySelector('#tag-rename-save').addEventListener('click', function () {
              S().renameTag(t.id, modal.el.querySelector('#tag-rename-input').value);
              modal.close(); KB.app.refresh(true);
            });
          });
        });
        U.$$('[data-tag-del]', el).forEach(function (b) {
          b.addEventListener('click', async function () {
            const t = S().tag(b.getAttribute('data-tag-del'));
            const ok = await U.confirm({ title: '删除标签「' + t.name + '」？', message: '标签会从所有经历中移除，经历本身不受影响。', confirmText: '删除' });
            if (!ok) return;
            S().removeTag(t.id);
            KB.app.refresh(true);
          });
        });
      }
      if (sec === 'data') this.mountData(el);
      if (sec === 'ai') this.mountAI(el);
      if (sec === 'ocr') this.mountOCR(el);
    },

    /* ---------------- data ---------------- */
    mountData: function (el) {
      const self = this;
      KB.db.usage().then(function (u) {
        const stateBytes = new Blob([JSON.stringify(S().state)]).size;
        const attBytes = U.sum(S().state.events, function (e) { return U.sum(e.attachments || [], function (a) { return a.size || 0; }); });
        const total = Math.max(stateBytes + attBytes, u.usage || 0);
        const el2 = document.getElementById('set-storage');
        if (el2) el2.innerHTML = U.bytes(total) + ' <small>' + (u.quota ? ' / 可用 ' + U.bytes(u.quota) : '') + '</small>';
      });
      const folderStatus = el.querySelector('#folder-status');
      const folderChoose = el.querySelector('#data-folder-choose');
      const folderExport = el.querySelector('#data-folder-export');
      const folderClear = el.querySelector('#data-folder-clear');
      const attachmentCount = U.sum(S().state.events, function (e) { return (e.attachments || []).length; });
      const refreshFolderUI = function () {
        const available = !!(KB.folder && KB.folder.isAvailable());
        const hasHandle = !!(KB.folder && KB.folder.hasHandle());
        if (folderStatus) folderStatus.textContent = KB.folder ? KB.folder.statusText() : '当前浏览器不支持文件夹另存';
        if (folderChoose) {
          folderChoose.textContent = hasHandle ? '重新选择文件夹' : '选择文件夹';
          folderChoose.disabled = !available;
        }
        if (folderExport) folderExport.disabled = !available || !hasHandle || !attachmentCount;
        if (folderClear) folderClear.disabled = !available || !hasHandle;
      };
      const runFolderExport = async function () {
        if (!KB.folder || !KB.folder.hasHandle()) {
          U.toast('请先选择附件文件夹', 'warn');
          return;
        }
        folderExport.disabled = true;
        folderChoose.disabled = true;
        folderExport.textContent = '另存中…';
        try {
          const res = await KB.folder.exportAll(function (done, total) {
            folderExport.textContent = '另存中 ' + done + '/' + total;
          });
          if (!res.total) U.toast('当前没有需要另存的附件');
          else if (res.fail) U.toast('另存完成：成功 ' + res.ok + ' 个，失败 ' + res.fail + ' 个', 'warn');
          else U.toast('已另存 ' + res.ok + ' 个附件到「' + KB.folder.name + '」');
        } catch (e) {
          U.toast('另存失败：' + (e.message || '请重新选择文件夹'), 'error');
        } finally {
          folderExport.textContent = '现有附件另存';
          folderExport.disabled = false;
          folderChoose.disabled = false;
          refreshFolderUI();
        }
      };
      refreshFolderUI();
      if (KB.folder) KB.folder.refreshPermission().then(refreshFolderUI);
      if (folderChoose) folderChoose.addEventListener('click', async function () {
        if (!KB.folder) return;
        try {
          const name = await KB.folder.choose();
          refreshFolderUI();
          U.toast('已连接附件文件夹：' + name);
          if (attachmentCount) {
            const ok = await U.confirm({
              title: '把现有附件也另存一份？',
              message: '当前有 ' + attachmentCount + ' 个附件。可以把它们复制一份到「' + name + '」，之后清理浏览器数据也不会丢。',
              confirmText: '开始另存'
            });
            if (ok) await runFolderExport();
          }
        } catch (e) {
          if (e && e.name === 'AbortError') return;
          U.toast('选择文件夹失败：' + (e.message || '请重试'), 'error');
        }
        refreshFolderUI();
      });
      if (folderExport) folderExport.addEventListener('click', runFolderExport);
      if (folderClear) folderClear.addEventListener('click', async function () {
        if (!KB.folder) return;
        await KB.folder.disconnect();
        refreshFolderUI();
        U.toast('已断开文件夹，系统里的文件不会被删除');
      });
      el.querySelector('#data-json-full').addEventListener('click', async function () {
        U.toast('正在打包附件…');
        const obj = await S().toJSON(true);
        KB.export.json(obj, '青途_完整备份_' + U.todayISO() + '.json');
        U.toast('完整备份已导出');
      });
      el.querySelector('#data-json').addEventListener('click', function () { self.exportJSON(false); });
      el.querySelector('#data-md').addEventListener('click', function () {
        KB.export.markdown(S().exportMarkdown(), '青途_全库_' + U.todayISO() + '.md');
        U.toast('Markdown 已导出');
      });
      const imp = el.querySelector('#data-import');
      el.querySelector('#data-import-btn').addEventListener('click', function () { imp.click(); });
      imp.addEventListener('change', async function () {
        const f = imp.files[0];
        if (!f) return;
        try {
          const text = await f.text();
          const obj = JSON.parse(text);
          const ok = await U.confirm({ title: '导入并覆盖当前数据？', message: '将导入「' + (obj.profile ? obj.profile.name : '未知') + '」的 ' + (obj.events ? obj.events.length : 0) + ' 条经历，当前数据会被替换。建议先导出备份。', confirmText: '导入' });
          if (!ok) { imp.value = ''; return; }
          await S().importJSON(obj);
          KB.app.refresh(true);
          U.toast('数据导入成功');
        } catch (e) {
          U.toast('导入失败：' + (e.message || '文件格式错误'), 'error');
        }
        imp.value = '';
      });
      el.querySelector('#data-demo').addEventListener('click', async function () {
        const ok = await U.confirm({ title: '载入示例数据？', message: '当前数据将被一套 45+ 条的示例经历替换，用于体验完整功能。', confirmText: '载入示例' });
        if (!ok) return;
        await S().reset(true);
        KB.app.refresh(true);
        U.toast('示例数据已载入');
      });
      el.querySelector('#data-clear').addEventListener('click', async function () {
        const ok = await U.confirm({ title: '清空所有数据？', message: '全部经历、标签、目标与附件将被删除，个人资料与分类配置保留。此操作不可撤销。', confirmText: '确认清空' });
        if (!ok) return;
        await S().reset(false);
        KB.app.refresh(true);
        U.toast('数据已清空，可以开始记录');
      });
    },

    exportJSON: async function (includeFiles) {
      const obj = await S().toJSON(!!includeFiles);
      KB.export.json(obj, '青途_' + (includeFiles ? '完整备份' : '数据备份') + '_' + U.todayISO() + '.json');
      U.toast('JSON 已导出');
    },

    /* ---------------- AI ---------------- */
    mountAI: function (el) {
      let enabled = !!(S().state.settings.ai && S().state.settings.ai.enabled);
      const sw = el.querySelector('#ai-enabled');
      sw.addEventListener('click', function () {
        enabled = !enabled;
        sw.classList.toggle('on', enabled);
        sw.setAttribute('aria-checked', enabled);
      });
      U.$$('[data-ai-preset]', el).forEach(function (b) {
        b.addEventListener('click', function () {
          const p = b.getAttribute('data-ai-preset');
          if (p === 'deepseek') { el.querySelector('#ai-base').value = 'https://api.deepseek.com/v1'; el.querySelector('#ai-model').value = 'deepseek-chat'; }
          else { el.querySelector('#ai-base').value = 'https://api.openai.com/v1'; el.querySelector('#ai-model').value = 'gpt-4o-mini'; }
        });
      });
      el.querySelector('#ai-save').addEventListener('click', function () {
        S().updateSettings({
          ai: {
            enabled: enabled,
            baseURL: el.querySelector('#ai-base').value.trim(),
            model: el.querySelector('#ai-model').value.trim(),
            key: el.querySelector('#ai-key').value.trim(),
            temperature: Number(el.querySelector('#ai-temp').value) || .5
          }
        });
        KB.app.updateShell();
        U.toast(enabled ? 'AI 增强已保存并启用' : '配置已保存（当前未启用）');
        const st = el.querySelector('#ai-status');
        if (st) st.textContent = enabled ? '已启用 · 请求会发送到你的接口' : '未启用 · 完全本地运行';
      });
      el.querySelector('#ai-test').addEventListener('click', async function () {
        const btn = this;
        const prevAI = JSON.parse(JSON.stringify(S().state.settings.ai || {}));
        btn.disabled = true; btn.textContent = '测试中…';
        const st = el.querySelector('#ai-status');
        try {
          S().updateSettings({
            ai: {
              enabled: true,
              baseURL: el.querySelector('#ai-base').value.trim(),
              model: el.querySelector('#ai-model').value.trim(),
              key: el.querySelector('#ai-key').value.trim(),
              temperature: Number(el.querySelector('#ai-temp').value) || .5
            }
          });
          enabled = true; sw.classList.add('on');
          const r = await KB.ai.llmChat([{ role: 'user', content: '只回复两个字：可用' }], { maxTokens: 20 });
          st.textContent = '连接成功 · 模型回复：' + U.truncate(r.trim(), 30);
          st.style.color = 'var(--ok)';
          U.toast('连接成功');
        } catch (e) {
          S().updateSettings({ ai: prevAI });
          enabled = !!prevAI.enabled;
          sw.classList.toggle('on', enabled);
          st.textContent = '连接失败：' + (e.message || '未知错误');
          st.style.color = 'var(--danger)';
          U.toast('连接失败，请检查地址、Key 或跨域设置', 'error');
        }
        btn.disabled = false; btn.textContent = '测试连接';
      });
    },

    mountOCR: function (el) {
      const cfg = S().state.settings.ocr || {};
      const sel = el.querySelector('#ocr-lang');
      if (sel && cfg.lang) sel.value = cfg.lang === 'chi_sim+eng' ? 'chi_sim' : cfg.lang;
      sel.addEventListener('change', function () {
        S().updateSettings({ ocr: Object.assign({}, S().state.settings.ocr, { lang: sel.value }) });
        U.toast('识别语言已更新');
      });
      el.querySelector('#ocr-check').addEventListener('click', async function () {
        const btn = this;
        const st = el.querySelector('#ocr-status');
        btn.disabled = true; btn.textContent = '检测中…';
        st.textContent = '正在从 CDN 加载 OCR 引擎…';
        try {
          await KB.ocr.load();
          st.textContent = '引擎可用：Tesseract.js 已加载。首次识别时会下载中文语言模型。';
          st.style.color = 'var(--ok)';
        } catch (e) {
          st.textContent = '引擎不可用：' + (e.message || '网络受限') + '。仍可使用「粘贴文字」方式录入。';
          st.style.color = 'var(--danger)';
        }
        btn.disabled = false; btn.textContent = '检测引擎';
      });
    }
  };

  /* ---------------- category editor ---------------- */
  V.settings.editCategory = function (id) {
    const isNew = !id;
    const c = isNew ? { name: '', color: '#4a76c9', desc: '', icon: 'layers', fields: [] } : JSON.parse(JSON.stringify(S().category(id)));
    const modal = U.modal({
      title: isNew ? '新增分类' : '编辑分类 · ' + c.name,
      subtitle: '字段会同步到录入表单、总表列与导出模板',
      wide: true,
      body: '<div class="form-grid"><div class="field"><label>分类名称</label><input class="input" id="c-name" value="' + esc(c.name) + '"></div>' +
        '<div class="field"><label>主题色</label><div class="row"><input type="color" id="c-color" value="' + esc(c.color) + '" style="width:44px;height:36px;border:1px solid var(--line);border-radius:8px;background:var(--surface);padding:3px">' +
        '<select class="select" id="c-icon" style="flex:1">' + ['book', 'award', 'layers', 'briefcase', 'users', 'star', 'check', 'heart', 'tag', 'target', 'chart'].map(function (i) {
          return '<option value="' + i + '"' + (c.icon === i ? ' selected' : '') + '>' + i + '</option>';
        }).join('') + '</select></div></div>' +
        '<div class="field span2"><label>一句话说明</label><input class="input" id="c-desc" value="' + esc(c.desc || '') + '"></div></div>' +
        '<div class="divider"></div><div class="row" style="justify-content:space-between;margin-bottom:8px"><b style="font-size:12.5px">字段</b><button class="btn sm" id="c-add-field">' + U.icon('plus', 'sm') + '添加字段</button></div>' +
        '<div class="field-manage" id="c-fields"></div>' +
        '<p class="small muted" style="margin-top:8px">字段 key 用于存储，创建后不可修改；删除字段不会删除历史数据。</p>',
      footer: '<button class="btn" data-close>取消</button><button class="btn primary" id="c-save">' + (isNew ? '创建分类' : '保存') + '</button>'
    });
    const list = modal.el.querySelector('#c-fields');
    function fieldRow(f) {
      const row = document.createElement('div');
      row.className = 'field-manage-row';
      row.dataset.key = f.key || ('f' + Date.now().toString(36));
      row.style.flexWrap = 'wrap';
      row.innerHTML = '<input class="input" data-flabel value="' + esc(f.label || '') + '" placeholder="字段名称" style="height:30px;min-height:30px;width:150px;font-size:11.5px">' +
        '<select class="select" data-ftype style="height:30px;min-height:30px;width:100px;font-size:11px">' +
        ['text', 'textarea', 'number', 'select'].map(function (t) { return '<option value="' + t + '"' + (f.type === t ? ' selected' : '') + '>' + ({ text: '单行文本', textarea: '多行文本', number: '数字', select: '下拉选择' })[t] + '</option>'; }).join('') + '</select>' +
        '<input class="input" data-foptions value="' + esc((f.options || []).join(',')) + '" placeholder="选项，用英文逗号分隔" style="height:30px;min-height:30px;flex:1;min-width:120px;font-size:11px;' + (f.type === 'select' ? '' : 'display:none') + '">' +
        '<button class="icon-btn sm" data-fdel type="button">' + U.icon('trash', 'sm') + '</button>';
      row.querySelector('[data-ftype]').addEventListener('change', function () {
        row.querySelector('[data-foptions]').style.display = this.value === 'select' ? '' : 'none';
      });
      row.querySelector('[data-fdel]').addEventListener('click', function () { row.remove(); });
      return row;
    }
    (c.fields || []).forEach(function (f) { list.appendChild(fieldRow(f)); });
    modal.el.querySelector('#c-add-field').addEventListener('click', function () {
      list.appendChild(fieldRow({ type: 'text' }));
    });
    modal.el.querySelector('#c-save').addEventListener('click', function () {
      const name = modal.el.querySelector('#c-name').value.trim();
      if (!name) { U.toast('请填写分类名称', 'warn'); return; }
      const fields = U.$$('.field-manage-row', list).map(function (row) {
        const label = row.querySelector('[data-flabel]').value.trim();
        if (!label) return null;
        const type = row.querySelector('[data-ftype]').value;
        return {
          key: row.dataset.key,
          label: label,
          type: type,
          options: type === 'select' ? row.querySelector('[data-foptions]').value.split(/[,，]/).map(function (s) { return s.trim(); }).filter(Boolean) : undefined
        };
      }).filter(Boolean);
      const data = {
        name: name,
        color: modal.el.querySelector('#c-color').value,
        icon: modal.el.querySelector('#c-icon').value,
        desc: modal.el.querySelector('#c-desc').value.trim(),
        fields: fields
      };
      if (isNew) S().addCategory(data);
      else S().updateCategory(id, data);
      modal.close();
      KB.app.refresh(true);
      U.toast(isNew ? '分类已创建' : '分类已更新');
    });
  };
})(window.KB);

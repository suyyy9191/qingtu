/* ============================================================
   青途 · attachment folder mirror
   Saves a real copy of uploaded photos/files into a folder
   chosen by the user (File System Access API). Browser storage
   remains the cache; the folder is the safety copy.
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const HANDLE_KEY = 'attachmentDir';

  const folder = KB.folder = {
    handle: null,
    name: '',
    permission: 'none',
    persisted: false,

    supported: function () {
      return typeof window.showDirectoryPicker === 'function';
    },

    hasHandle: function () {
      return !!this.handle;
    },

    init: async function () {
      if (!this.isAvailable()) return;
      try {
        const saved = await KB.db.getMeta(HANDLE_KEY);
        if (saved && typeof saved.getFileHandle === 'function') {
          this.handle = saved;
          this.name = saved.name || '';
          this.persisted = true;
          await this.refreshPermission();
        }
      } catch (e) {
        this.handle = null;
        this.name = '';
      }
    },

    isAvailable: function () {
      return this.supported() && KB.db && KB.db.mode === 'idb';
    },

    refreshPermission: async function () {
      if (!this.handle) { this.permission = 'none'; return 'none'; }
      try {
        if (typeof this.handle.queryPermission === 'function') {
          this.permission = await this.handle.queryPermission({ mode: 'readwrite' });
        } else {
          this.permission = 'granted';
        }
      } catch (e) {
        this.permission = 'denied';
      }
      return this.permission;
    },

    ensurePermission: async function () {
      if (!this.handle) return false;
      try {
        const state = await this.refreshPermission();
        if (state === 'granted') return true;
        if (typeof this.handle.requestPermission !== 'function') return false;
        this.permission = await this.handle.requestPermission({ mode: 'readwrite' });
        return this.permission === 'granted';
      } catch (e) {
        this.permission = 'denied';
        return false;
      }
    },

    choose: async function () {
      if (!this.isAvailable()) {
        throw new Error('当前浏览器不支持选择文件夹，请使用 Edge/Chrome 桌面版');
      }
      const handle = await window.showDirectoryPicker({
        id: 'qingtu-attachment-folder',
        mode: 'readwrite',
        startIn: 'documents'
      });
      this.handle = handle;
      this.name = handle.name || '';
      this.permission = 'granted';
      this.persisted = false;
      try {
        await KB.db.setMeta(HANDLE_KEY, handle);
        this.persisted = true;
      } catch (e) {
        this.persisted = false;
      }
      return this.name;
    },

    disconnect: async function () {
      this.handle = null;
      this.name = '';
      this.permission = 'none';
      this.persisted = false;
      try { await KB.db.deleteMeta(HANDLE_KEY); } catch (e) {}
    },

    statusText: function () {
      if (!this.isAvailable()) return '当前浏览器不支持文件夹另存，请使用 Edge/Chrome 桌面版';
      if (!this.handle) return '未设置：目前只在浏览器里保存；清理浏览器数据会丢失';
      if (this.permission === 'granted') return '已连接：' + this.name + '，新上传的附件会自动另存一份';
      if (this.permission === 'prompt') return '已选择：' + this.name + '，需要重新授权（点“选择文件夹”或“授权”）';
      return '已选择：' + this.name + '，但权限不可用，请重新选择文件夹';
    },

    eventContext: function (ev) {
      const cat = KB.store && KB.store.category ? KB.store.category(ev.categoryId) : null;
      return {
        date: ev.date || '',
        title: ev.title || '',
        category: cat ? cat.name : '',
        level: (ev.fields && ev.fields.level) || '',
        issuer: (ev.fields && ev.fields.issuer) || ''
      };
    },

    fileName: function (att, context) {
      const ctx = context || {};
      const original = String((att && att.name) || '附件');
      const extMatch = original.match(/(\.[a-zA-Z0-9]{1,8})$/);
      const ext = extMatch ? extMatch[1] : '';
      const originalStem = original.slice(0, original.length - ext.length);
      const clean = function (value) {
        return String(value || '')
          .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
          .replace(/\s+/g, ' ')
          .replace(/_+/g, '_')
          .replace(/^[_\s]+|[_\s]+$/g, '')
          .trim();
      };
      const date = String(ctx.date || '').match(/^\d{4}-\d{2}-\d{2}/) ? String(ctx.date).slice(0, 10) : '';
      const title = clean(ctx.title);
      const category = clean(ctx.category);
      const level = clean(ctx.level);
      const issuer = clean(ctx.issuer);
      const parts = [];
      if (date) parts.push(date);
      if (title) {
        parts.push(title);
        if (level && title.indexOf(level) < 0) parts.push(level);
        if (category && title.indexOf(category) < 0) parts.push(category);
        if (issuer && title.indexOf(issuer) < 0) parts.push(issuer);
      } else {
        if (category) parts.push(category);
        if (level) parts.push(level);
        if (issuer) parts.push(issuer);
      }
      if (originalStem && originalStem !== title && originalStem !== category) {
        parts.push(clean(originalStem));
      }
      const uniqueParts = [];
      parts.forEach(function (part) {
        if (part && uniqueParts.indexOf(part) < 0) uniqueParts.push(part);
      });
      let base = uniqueParts.join('_') || '附件';
      base = base.replace(/\s*_\s*/g, '_').replace(/\s+/g, ' ').trim();
      const limit = 200 - ext.length;
      if (base.length > limit) base = base.slice(0, limit).replace(/[_\s-]+$/, '');
      return (base || '附件') + ext;
    },

    shortId: function (id) {
      const raw = String(id || '').replace(/[^a-zA-Z0-9]/g, '');
      return raw.slice(-6) || 'file';
    },

    legacyName: function (att) {
      let name = String((att && att.name) || '附件').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim();
      if (!name) name = '附件';
      if (name.length > 100) {
        const ext = (name.match(/\.[a-zA-Z0-9]{1,8}$/) || [''])[0];
        name = name.slice(0, 100 - ext.length) + ext;
      }
      return String((att && att.id) || 'file') + '-' + name;
    },

    exists: async function (name) {
      try {
        await this.handle.getFileHandle(name);
        return true;
      } catch (e) {
        return false;
      }
    },

    resolveName: async function (desired, att, current) {
      if (current === desired) return desired;
      if (!(await this.exists(desired))) return desired;
      const extMatch = desired.match(/(\.[a-zA-Z0-9]{1,8})$/);
      const ext = extMatch ? extMatch[1] : '';
      const stem = desired.slice(0, desired.length - ext.length);
      const suffix = '-' + this.shortId(att && att.id);
      let candidate = stem + suffix + ext;
      let n = 2;
      while (await this.exists(candidate)) {
        candidate = stem + suffix + '-' + n + ext;
        n++;
      }
      return candidate;
    },

    recordBlob: async function (rec) {
      if (!rec) throw new Error('附件记录不存在');
      if (rec.blob) return rec.blob;
      if (rec.dataUrl) {
        const res = await fetch(rec.dataUrl);
        return await res.blob();
      }
      throw new Error('附件内容为空');
    },

    saveBlob: async function (att, blob, context) {
      if (!this.handle) throw new Error('还没有选择附件文件夹');
      if (!(await this.ensurePermission())) {
        throw new Error('附件文件夹权限不可用，请在「设置 → 数据与备份」中重新选择文件夹');
      }

      const desired = this.fileName(att, context);
      let previousName = att && att.systemName ? att.systemName : '';
      let sourceBlob = blob;
      let previousFile = null;
      if (!previousName && att) {
        const legacy = this.legacyName(att);
        if (legacy && await this.exists(legacy)) previousName = legacy;
      }
      if (previousName) {
        try {
          const oldHandle = await this.handle.getFileHandle(previousName);
          previousFile = await oldHandle.getFile();
          if (previousFile) sourceBlob = previousFile;
        } catch (e) {
          previousFile = null;
        }
      }
      if (!sourceBlob) throw new Error('附件内容为空');

      const name = await this.resolveName(desired, att, previousName);
      const fileHandle = await this.handle.getFileHandle(name, { create: true });
      const writable = await fileHandle.createWritable();
      try {
        await writable.write(sourceBlob);
      } finally {
        await writable.close();
      }

      if (previousName && previousName !== name) {
        try { await this.handle.removeEntry(previousName); } catch (e) {}
      }
      if (att) att.systemName = name;
      return name;
    },

    saveAttachmentById: async function (att, context) {
      const rec = await KB.db.getFile(att.id);
      const blob = await this.recordBlob(rec);
      return this.saveBlob(att, blob, context);
    },

    refreshEvent: async function (eventId) {
      if (!this.handle) return { renamed: 0, skipped: true };
      const permission = await this.refreshPermission();
      if (permission !== 'granted') return { renamed: 0, skipped: true, needPermission: true };
      const ev = KB.store && KB.store.event ? KB.store.event(eventId) : null;
      if (!ev) return { renamed: 0, skipped: true };
      const context = this.eventContext(ev);
      let renamed = 0;
      let failed = 0;
      const attachments = ev.attachments || [];
      for (let i = 0; i < attachments.length; i++) {
        const att = attachments[i];
        if (!att.systemName) continue;
        const desired = this.fileName(att, context);
        if (desired === att.systemName) continue;
        try {
          await this.saveBlob(att, null, context);
          renamed++;
        } catch (e) {
          failed++;
        }
      }
      if (renamed && KB.store && KB.store.save) KB.store.save();
      return { renamed: renamed, failed: failed };
    },

    exportAll: async function (onProgress) {
      if (!this.handle) throw new Error('还没有选择附件文件夹');
      if (!(await this.ensurePermission())) {
        throw new Error('附件文件夹权限不可用，请重新选择文件夹');
      }
      const seen = {};
      const list = [];
      (KB.store.state.events || []).forEach(function (ev) {
        (ev.attachments || []).forEach(function (att) {
          if (!seen[att.id]) {
            seen[att.id] = true;
            list.push({ att: att, context: folder.eventContext(ev) });
          }
        });
      });
      let ok = 0;
      let fail = 0;
      for (let i = 0; i < list.length; i++) {
        try {
          await this.saveAttachmentById(list[i].att, list[i].context);
          ok++;
        } catch (e) {
          fail++;
          console.warn('另存附件失败', list[i].att, e);
        }
        if (onProgress) onProgress(i + 1, list.length);
      }
      if (ok && KB.store && KB.store.save) KB.store.save();
      return { ok: ok, fail: fail, total: list.length };
    }
  };
})(window.KB);

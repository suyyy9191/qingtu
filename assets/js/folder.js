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

    fileName: function (att) {
      let name = String((att && att.name) || '附件').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').trim();
      if (!name) name = '附件';
      if (name.length > 100) {
        const ext = (name.match(/\.[a-zA-Z0-9]{1,8}$/) || [''])[0];
        name = name.slice(0, 100 - ext.length) + ext;
      }
      return String((att && att.id) || 'file') + '-' + name;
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

    saveBlob: async function (att, blob) {
      if (!this.handle) throw new Error('还没有选择附件文件夹');
      if (!blob) throw new Error('附件内容为空');
      if (!(await this.ensurePermission())) {
        throw new Error('附件文件夹权限不可用，请在「设置 → 数据与备份」中重新选择文件夹');
      }
      const name = this.fileName(att);
      const fileHandle = await this.handle.getFileHandle(name, { create: true });
      const writable = await fileHandle.createWritable();
      try {
        await writable.write(blob);
      } finally {
        await writable.close();
      }
      return name;
    },

    saveAttachmentById: async function (att) {
      const rec = await KB.db.getFile(att.id);
      const blob = await this.recordBlob(rec);
      return this.saveBlob(att, blob);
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
          if (!seen[att.id]) { seen[att.id] = true; list.push(att); }
        });
      });
      let ok = 0;
      let fail = 0;
      for (let i = 0; i < list.length; i++) {
        try {
          await this.saveAttachmentById(list[i]);
          ok++;
        } catch (e) {
          fail++;
          console.warn('另存附件失败', list[i], e);
        }
        if (onProgress) onProgress(i + 1, list.length);
      }
      return { ok: ok, fail: fail, total: list.length };
    }
  };
})(window.KB);

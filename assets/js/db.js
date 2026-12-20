/* ============================================================
   青途 · storage adapter
   IndexedDB first (structured data + attachment blobs),
   transparent localStorage fallback for file:// or private mode.
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const DB_NAME = 'zhiji-growthbase';
  const DB_VERSION = 1;
  const LS_STATE = 'zhiji.state.v1';
  const LS_FILE = 'zhiji.file.';

  const adapter = {
    mode: 'memory',
    db: null,
    _memoryState: null,
    _memoryFiles: {},
    _memoryMeta: {},

    init: function () {
      const self = this;
      if (typeof indexedDB === 'undefined') {
        this.mode = this._lsAvailable() ? 'local' : 'memory';
        return Promise.resolve(this.mode);
      }
      return new Promise(function (resolve) {
        let settled = false;
        const timer = setTimeout(function () {
          if (!settled) { settled = true; self.mode = 'local'; resolve(self.mode); }
        }, 2500);
        let req;
        try { req = indexedDB.open(DB_NAME, DB_VERSION); }
        catch (e) { settled = true; clearTimeout(timer); self.mode = 'local'; resolve(self.mode); return; }
        req.onupgradeneeded = function () {
          const db = req.result;
          if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
          if (!db.objectStoreNames.contains('files')) db.createObjectStore('files', { keyPath: 'id' });
        };
        req.onsuccess = function () {
          if (settled) { try { req.result.close(); } catch (e) {} return; }
          settled = true; clearTimeout(timer);
          self.db = req.result; self.mode = 'idb'; resolve(self.mode);
        };
        req.onerror = function () {
          if (settled) return;
          settled = true; clearTimeout(timer);
          self.mode = self._lsAvailable() ? 'local' : 'memory';
          resolve(self.mode);
        };
        req.onblocked = function () {
          if (settled) return;
          settled = true; clearTimeout(timer);
          self.mode = 'local'; resolve(self.mode);
        };
      });
    },

    _lsAvailable: function () {
      try {
        const k = '__zhiji_probe__';
        localStorage.setItem(k, '1');
        localStorage.removeItem(k);
        return true;
      } catch (e) { return false; }
    },

    _tx: function (store, mode) {
      return this.db.transaction(store, mode).objectStore(store);
    },

    getState: function () {
      const self = this;
      if (this.mode === 'idb') {
        return new Promise(function (resolve) {
          const req = self._tx('kv', 'readonly').get('state');
          req.onsuccess = function () { resolve(req.result || null); };
          req.onerror = function () { resolve(null); };
        });
      }
      if (this.mode === 'local') {
        try {
          const raw = localStorage.getItem(LS_STATE);
          return Promise.resolve(raw ? JSON.parse(raw) : null);
        } catch (e) { return Promise.resolve(null); }
      }
      return Promise.resolve(this._memoryState);
    },

    setState: function (state) {
      const self = this;
      if (this.mode === 'idb') {
        return new Promise(function (resolve, reject) {
          try {
            const req = self._tx('kv', 'readwrite').put(state, 'state');
            req.onsuccess = function () { resolve(true); };
            req.onerror = function () { reject(req.error || new Error('写入失败')); };
          } catch (e) { reject(e); }
        });
      }
      if (this.mode === 'local') {
        try {
          const raw = JSON.stringify(state);
          localStorage.setItem(LS_STATE, raw);
          return Promise.resolve(true);
        } catch (e) {
          return Promise.reject(new Error('本地存储空间不足，请清理附件或导出备份后重试'));
        }
      }
      this._memoryState = state;
      return Promise.resolve(true);
    },

    getMeta: function (key) {
      const self = this;
      if (this.mode === 'idb') {
        return new Promise(function (resolve) {
          try {
            const req = self._tx('kv', 'readonly').get(key);
            req.onsuccess = function () { resolve(req.result === undefined ? null : req.result); };
            req.onerror = function () { resolve(null); };
          } catch (e) { resolve(null); }
        });
      }
      if (this.mode === 'local') {
        try {
          const raw = localStorage.getItem('zhiji.meta.' + key);
          return Promise.resolve(raw ? JSON.parse(raw) : null);
        } catch (e) { return Promise.resolve(null); }
      }
      return Promise.resolve(this._memoryMeta[key] === undefined ? null : this._memoryMeta[key]);
    },

    setMeta: function (key, value) {
      const self = this;
      if (this.mode === 'idb') {
        return new Promise(function (resolve, reject) {
          try {
            const req = self._tx('kv', 'readwrite').put(value, key);
            req.onsuccess = function () { resolve(true); };
            req.onerror = function () { reject(req.error || new Error('设置保存失败')); };
          } catch (e) { reject(e); }
        });
      }
      if (this.mode === 'local') {
        try {
          localStorage.setItem('zhiji.meta.' + key, JSON.stringify(value));
          return Promise.resolve(true);
        } catch (e) { return Promise.reject(e); }
      }
      this._memoryMeta[key] = value;
      return Promise.resolve(true);
    },

    deleteMeta: function (key) {
      const self = this;
      if (this.mode === 'idb') {
        return new Promise(function (resolve) {
          try {
            const req = self._tx('kv', 'readwrite').delete(key);
            req.onsuccess = function () { resolve(true); };
            req.onerror = function () { resolve(false); };
          } catch (e) { resolve(false); }
        });
      }
      if (this.mode === 'local') {
        try { localStorage.removeItem('zhiji.meta.' + key); } catch (e) {}
        return Promise.resolve(true);
      }
      delete this._memoryMeta[key];
      return Promise.resolve(true);
    },

    putFile: function (rec) {
      const self = this;
      if (this.mode === 'idb') {
        return new Promise(function (resolve, reject) {
          try {
            const req = self._tx('files', 'readwrite').put(rec);
            req.onsuccess = function () { resolve(rec); };
            req.onerror = function () { reject(req.error || new Error('附件保存失败')); };
          } catch (e) { reject(e); }
        });
      }
      if (this.mode === 'local') {
        if (!rec.dataUrl) return Promise.reject(new Error('附件无法保存'));
        try {
          localStorage.setItem(LS_FILE + rec.id, JSON.stringify(rec));
          return Promise.resolve(rec);
        } catch (e) {
          return Promise.reject(new Error('浏览器本地空间不足，建议使用小于 1MB 的附件'));
        }
      }
      this._memoryFiles[rec.id] = rec;
      return Promise.resolve(rec);
    },

    getFile: function (id) {
      const self = this;
      if (this.mode === 'idb') {
        return new Promise(function (resolve) {
          const req = self._tx('files', 'readonly').get(id);
          req.onsuccess = function () { resolve(req.result || null); };
          req.onerror = function () { resolve(null); };
        });
      }
      if (this.mode === 'local') {
        try {
          const raw = localStorage.getItem(LS_FILE + id);
          return Promise.resolve(raw ? JSON.parse(raw) : null);
        } catch (e) { return Promise.resolve(null); }
      }
      return Promise.resolve(this._memoryFiles[id] || null);
    },

    deleteFile: function (id) {
      const self = this;
      if (this.mode === 'idb') {
        return new Promise(function (resolve) {
          const req = self._tx('files', 'readwrite').delete(id);
          req.onsuccess = function () { resolve(true); };
          req.onerror = function () { resolve(false); };
        });
      }
      if (this.mode === 'local') {
        try { localStorage.removeItem(LS_FILE + id); } catch (e) {}
        return Promise.resolve(true);
      }
      delete this._memoryFiles[id];
      return Promise.resolve(true);
    },

    fileURL: function (rec) {
      if (!rec) return '';
      if (rec.blob) { try { return URL.createObjectURL(rec.blob); } catch (e) { return ''; } }
      return rec.dataUrl || '';
    },

    fileToDataURL: function (id) {
      return this.getFile(id).then(function (rec) {
        if (!rec) return '';
        if (rec.dataUrl) return rec.dataUrl;
        if (!rec.blob) return '';
        return new Promise(function (resolve) {
          const r = new FileReader();
          r.onload = function () { resolve(r.result); };
          r.onerror = function () { resolve(''); };
          r.readAsDataURL(rec.blob);
        });
      });
    },

    usage: function () {
      if (navigator.storage && navigator.storage.estimate) {
        return navigator.storage.estimate().then(function (est) {
          return { usage: est.usage || 0, quota: est.quota || 0 };
        }).catch(function () { return { usage: 0, quota: 0 }; });
      }
      return Promise.resolve({ usage: 0, quota: 0 });
    },

    clearAll: function () {
      const self = this;
      if (this.mode === 'idb') {
        return new Promise(function (resolve) {
          try {
            const tx = self.db.transaction(['kv', 'files'], 'readwrite');
            tx.objectStore('kv').clear();
            tx.objectStore('files').clear();
            tx.oncomplete = function () { resolve(true); };
            tx.onerror = function () { resolve(false); };
          } catch (e) { resolve(false); }
        });
      }
      if (this.mode === 'local') {
        try {
          const keys = [];
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k === LS_STATE || k.indexOf(LS_FILE) === 0) keys.push(k);
          }
          keys.forEach(function (k) { localStorage.removeItem(k); });
        } catch (e) {}
        return Promise.resolve(true);
      }
      this._memoryState = null; this._memoryFiles = {};
      return Promise.resolve(true);
    }
  };

  KB.db = adapter;
})(window.KB);

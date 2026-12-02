// 回答履歴の保存はすべてこのファイルに集約する。
// 将来PCとスマホを同期する場合（Supabase等）は、ここの load / record / reset を差し替える。
(function () {
  'use strict';

  var KEY = 'pplus:v1';

  function empty() {
    return { version: 1, questions: {} };
  }

  // 保存領域が使えるか（プライベートブラウズ等で使えない場合がある）
  function available() {
    try {
      var probe = KEY + ':probe';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return true;
    } catch (e) {
      return false;
    }
  }

  // { version: 1, questions: { [id]: { attempts, correct, lastAnsweredAt, lastCorrect } } }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return empty();
      var data = JSON.parse(raw);
      if (!data || data.version !== 1 || typeof data.questions !== 'object' || data.questions === null) {
        return empty();
      }
      return data;
    } catch (e) {
      return empty();
    }
  }

  function save(data) {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  // 1問ぶんの回答結果を記録する。保存できなかった場合は false を返す。
  function record(id, isCorrect) {
    var data = load();
    var q = data.questions[id] || { attempts: 0, correct: 0, lastAnsweredAt: null, lastCorrect: null };
    q.attempts += 1;
    if (isCorrect) q.correct += 1;
    q.lastAnsweredAt = new Date().toISOString();
    q.lastCorrect = !!isCorrect;
    data.questions[id] = q;
    return save(data);
  }

  // ---------- 中断中の出題（成績とは別のキー。再開できるのは1件だけ） ----------
  var SESSION_KEY = 'pplus:session:v1';

  // { version: 1, mode, label, sourceIds: [], queueIds: [], index, results: [{ id, correct }], savedAt }
  function saveSession(s) {
    try {
      var copy = {
        version: 1,
        mode: s.mode,
        label: s.label,
        sourceIds: s.sourceIds,
        queueIds: s.queueIds,
        index: s.index,
        results: s.results,
        savedAt: new Date().toISOString()
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(copy));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadSession() {
    try {
      var raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      if (!s || s.version !== 1 || !Array.isArray(s.queueIds) || !Array.isArray(s.sourceIds) ||
          !Array.isArray(s.results) || typeof s.index !== 'number' || s.index < 0 || s.index >= s.queueIds.length) {
        return null;
      }
      return s;
    } catch (e) {
      return null;
    }
  }

  function clearSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (e) { /* 保存領域が使えない場合は何もしない */ }
  }

  function reset() {
    clearSession();
    try {
      localStorage.removeItem(KEY);
      return true;
    } catch (e) {
      return false;
    }
  }

  window.PPStorage = {
    available: available, load: load, record: record, reset: reset,
    saveSession: saveSession, loadSession: loadSession, clearSession: clearSession
  };
})();

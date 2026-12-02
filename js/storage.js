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

  function reset() {
    try {
      localStorage.removeItem(KEY);
      return true;
    } catch (e) {
      return false;
    }
  }

  window.PPStorage = { available: available, load: load, record: record, reset: reset };
})();

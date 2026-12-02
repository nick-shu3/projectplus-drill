// 問題データ（data/questions.json）の検査。アプリ本体と check.html の両方で使う。
// errors があるとアプリは起動しない。warnings は動作に影響しない注意点。
(function () {
  'use strict';

  function validateBank(data) {
    var errors = [];
    var warnings = [];
    function err(msg) { errors.push(msg); }
    function warn(msg) { warnings.push(msg); }
    function isText(v) { return typeof v === 'string' && v.trim() !== ''; }

    if (!data || typeof data !== 'object') {
      err('データがJSONのオブジェクトではありません');
      return { errors: errors, warnings: warnings };
    }
    if (data.schemaVersion !== 1) err('schemaVersion が 1 ではありません（このアプリは 1 に対応）');
    if (!isText(data.exam)) err('exam（試験コード）がありません');
    if (!Array.isArray(data.domains) || data.domains.length === 0) err('domains がありません');
    if (!Array.isArray(data.topics) || data.topics.length === 0) err('topics がありません');
    if (!Array.isArray(data.questions) || data.questions.length === 0) err('questions がありません');
    if (errors.length) return { errors: errors, warnings: warnings };

    var domains = {};
    var weightSum = 0;
    data.domains.forEach(function (d, i) {
      var where = 'domains[' + i + ']';
      if (typeof d.id !== 'number') err(where + ': id が数値ではありません');
      if (domains[d.id]) err(where + ': id ' + d.id + ' が重複しています');
      if (!/^[A-Z]{2,4}$/.test(d.code || '')) err(where + ': code は英大文字2〜4文字にしてください');
      if (!isText(d.name) || !isText(d.nameJa)) err(where + ': name / nameJa がありません');
      if (typeof d.weight !== 'number') err(where + ': weight（出題比率）が数値ではありません');
      else weightSum += d.weight;
      domains[d.id] = d;
    });
    if (weightSum !== 100) warn('分野の出題比率の合計が ' + weightSum + '% です（100% ではありません）');

    var topics = {};
    data.topics.forEach(function (t, i) {
      var where = 'topics[' + i + ']';
      if (!isText(t.id)) err(where + ': id がありません');
      else if (topics[t.id]) err(where + ': id ' + t.id + ' が重複しています');
      if (!domains[t.domain]) err(where + ' (' + t.id + '): domain ' + t.domain + ' が domains にありません');
      if (!isText(t.name)) err(where + ' (' + t.id + '): name がありません');
      if (t.objective === null || t.objective === undefined) warn('論点 ' + t.id + ': 公式試験範囲の番号（objective）が未照合です');
      else if (!/^\d\.\d{1,2}$/.test(String(t.objective))) err(where + ' (' + t.id + '): objective は「1.1」の形式にしてください');
      topics[t.id] = t;
    });

    var ids = {};
    var used = {};
    data.questions.forEach(function (q, i) {
      var where = 'questions[' + i + ']' + (q && q.id ? ' (' + q.id + ')' : '');
      if (!isText(q.id)) { err(where + ': id がありません'); return; }
      if (ids[q.id]) err(where + ': id が重複しています');
      ids[q.id] = true;
      var d = domains[q.domain];
      if (!d) err(where + ': domain ' + q.domain + ' が domains にありません');
      else if (!new RegExp('^' + d.code + '-\\d{3,}$').test(q.id)) err(where + ': id は「' + d.code + '-001」の形式にしてください');
      var t = topics[q.topic];
      if (!t) err(where + ': topic ' + q.topic + ' が topics にありません');
      else {
        used[q.topic] = true;
        if (t.domain !== q.domain) err(where + ': topic ' + q.topic + ' は domain ' + t.domain + ' の論点です');
      }
      if (!isText(q.question)) err(where + ': question（問題文）がありません');
      if (!Array.isArray(q.choices) || q.choices.length < 2) {
        err(where + ': choices が2つ以上ありません');
        return;
      }
      if (q.choices.length !== 4) warn(where + ': 選択肢が ' + q.choices.length + ' 個です（通常は4個）');
      q.choices.forEach(function (c, j) {
        if (!c || !isText(c.text)) err(where + ': choices[' + j + '] の text がありません');
        if (!c || !isText(c.explanation)) err(where + ': choices[' + j + '] の explanation（解説）がありません');
        else if (c.explanation.trim().length < 15) warn(where + ': choices[' + j + '] の解説が短すぎます（理由まで書く）');
      });
      if (!Array.isArray(q.answer) || q.answer.length === 0) {
        err(where + ': answer は正解インデックスの配列にしてください（例: [0]）');
        return;
      }
      var seen = {};
      q.answer.forEach(function (a) {
        if (typeof a !== 'number' || a % 1 !== 0 || a < 0 || a >= q.choices.length) err(where + ': answer の ' + a + ' が選択肢の範囲外です');
        if (seen[a]) err(where + ': answer の ' + a + ' が重複しています');
        seen[a] = true;
      });
      if (q.answer.length >= q.choices.length) err(where + ': 正解の数が選択肢の数以上です');
    });

    Object.keys(topics).forEach(function (id) {
      if (!used[id]) warn('論点 ' + id + ' の問題がまだありません');
    });

    return { errors: errors, warnings: warnings };
  }

  window.PPValidate = { validateBank: validateBank };
})();

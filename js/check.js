// check.html 用。問題データを検査して、エラー・注意・分野別の問題数を表示する。
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function li(text) { var e = document.createElement('li'); e.textContent = text; return e; }

  function render(result, data) {
    $('c-errors').textContent = String(result.errors.length);
    $('c-warnings').textContent = String(result.warnings.length);
    result.errors.forEach(function (m) { $('c-error-list').appendChild(li(m)); });
    if (!result.errors.length) $('c-error-list').appendChild(li('なし'));
    result.warnings.forEach(function (m) { $('c-warning-list').appendChild(li(m)); });
    if (!result.warnings.length) $('c-warning-list').appendChild(li('なし'));

    if (!data || !Array.isArray(data.domains) || !Array.isArray(data.questions)) return;
    var ul = document.createElement('ul');
    var total = data.questions.length;
    data.domains.forEach(function (d) {
      var n = data.questions.filter(function (q) { return q.domain === d.id; }).length;
      var share = total ? Math.round(n / total * 100) : 0;
      ul.appendChild(li(d.code + '：' + n + '問（全体の' + share + '%／出題比率 ' + d.weight + '%）'));
    });
    ul.appendChild(li('合計：' + total + '問'));
    $('c-counts').appendChild(ul);
  }

  document.addEventListener('DOMContentLoaded', function () {
    fetch('data/questions.json', { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) { render(window.PPValidate.validateBank(data), data); })
      .catch(function (e) { render({ errors: ['読み込みまたはJSONの解析に失敗：' + (e && e.message ? e.message : e)], warnings: [] }, null); });
  });
})();

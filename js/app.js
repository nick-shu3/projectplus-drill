// 画面遷移・出題・判定。問題文などのデータは textContent でのみ表示する（HTMLとして解釈させない）。
(function () {
  'use strict';

  // 正答率がこの値未満の分野・論点を「要復習」とする（仮置き。ここ1か所で変更する）
  var REVIEW_THRESHOLD = 0.7;
  var DATA_URL = 'data/questions.json';

  var bank = null;        // questions.json の中身
  var domainById = {};
  var topicById = {};
  var questionById = {};
  var session = null;     // 出題中の状態

  // ---------- 小さな道具 ----------
  function $(id) { return document.getElementById(id); }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }

  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function pct(rate) { return Math.round(rate * 100) + '%'; }

  function sameSet(a, b) {
    if (a.length !== b.length) return false;
    var x = a.slice().sort(function (p, q) { return p - q; });
    var y = b.slice().sort(function (p, q) { return p - q; });
    for (var i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
    return true;
  }

  function show(screen) {
    ['home', 'quiz', 'result', 'error'].forEach(function (s) { $('screen-' + s).hidden = (s !== screen); });
    window.scrollTo(0, 0);
  }

  // ---------- 成績の集計 ----------
  // 対象の問題群について、回答回数・正解回数・回答済み問題数を合計する
  function aggregate(questions, progress) {
    var attempts = 0, correct = 0, answered = 0;
    questions.forEach(function (q) {
      var r = progress.questions[q.id];
      if (r && r.attempts > 0) {
        attempts += r.attempts;
        correct += r.correct;
        answered += 1;
      }
    });
    return { attempts: attempts, correct: correct, answered: answered, total: questions.length, rate: attempts ? correct / attempts : null };
  }

  function wrongQuestions(progress) {
    return bank.questions.filter(function (q) {
      var r = progress.questions[q.id];
      return r && r.lastCorrect === false;
    });
  }

  // ---------- ホーム ----------
  function rateBadge(stat) {
    if (stat.rate === null) return el('span', 'badge badge-none', '未回答');
    var weak = stat.rate < REVIEW_THRESHOLD;
    return el('span', 'badge ' + (weak ? 'badge-weak' : 'badge-good'), (weak ? '要復習 ' : '') + pct(stat.rate));
  }

  function meter(stat) {
    var m = el('div', 'meter');
    var bar = el('div', 'meter-bar' + (stat.rate !== null && stat.rate < REVIEW_THRESHOLD ? ' weak' : ''));
    bar.style.width = (stat.rate === null ? 0 : Math.round(stat.rate * 100)) + '%';
    m.appendChild(bar);
    return m;
  }

  function renderHome() {
    var progress = window.PPStorage.load();
    var total = aggregate(bank.questions, progress);

    $('summary-answered').textContent = total.answered + ' / ' + total.total;
    $('summary-rate').textContent = total.rate === null ? '—' : pct(total.rate);

    // 中断中の出題があれば「続きから再開」を出す
    var saved = loadResumable();
    var btnResume = $('btn-resume');
    btnResume.hidden = !saved;
    $('resume-note').hidden = !saved;
    if (saved) {
      btnResume.textContent = '続きから再開（' + saved.label + '・' + (saved.index + 1) + ' / ' + saved.queueIds.length + '問目）';
    }

    // 出題モード
    $('btn-random').textContent = '全問ランダム（' + bank.questions.length + '問）';
    var wrong = wrongQuestions(progress);
    var btnWrong = $('btn-wrong');
    btnWrong.textContent = '間違えた問題のみ（' + wrong.length + '問）';
    btnWrong.disabled = wrong.length === 0;

    var dl = $('domain-buttons');
    clear(dl);
    bank.domains.forEach(function (d) {
      var qs = bank.questions.filter(function (q) { return q.domain === d.id; });
      var b = el('button', 'btn btn-secondary');
      b.type = 'button';
      b.disabled = qs.length === 0;
      b.appendChild(el('span', 'btn-code', d.code));
      b.appendChild(el('span', 'btn-label', d.nameJa));
      b.appendChild(el('span', 'btn-count', qs.length + '問'));
      b.addEventListener('click', function () { startSession('domain', qs, d.code + '：' + d.nameJa); });
      dl.appendChild(b);
    });

    // 分野別・論点別の成績
    var list = $('stats-list');
    clear(list);
    bank.domains.forEach(function (d) {
      var qs = bank.questions.filter(function (q) { return q.domain === d.id; });
      var s = aggregate(qs, progress);
      var card = el('details', 'stat-card');
      var sum = el('summary', 'stat-head');
      var title = el('div', 'stat-title');
      title.appendChild(el('span', 'stat-code', d.code));
      title.appendChild(el('span', 'stat-name', d.nameJa));
      sum.appendChild(title);
      sum.appendChild(rateBadge(s));
      card.appendChild(sum);
      card.appendChild(meter(s));
      card.appendChild(el('p', 'stat-sub', '回答済み ' + s.answered + ' / ' + s.total + '問・出題比率 ' + d.weight + '%'));

      var ul = el('ul', 'topic-list');
      bank.topics.filter(function (t) { return t.domain === d.id; }).forEach(function (t) {
        var tq = bank.questions.filter(function (q) { return q.topic === t.id; });
        var ts = aggregate(tq, progress);
        var li = el('li', 'topic-row');
        li.appendChild(el('span', 'topic-name', t.name));
        li.appendChild(el('span', 'topic-count', ts.answered + '/' + ts.total));
        li.appendChild(rateBadge(ts));
        ul.appendChild(li);
      });
      card.appendChild(ul);
      list.appendChild(card);
    });

    $('storage-warning').hidden = window.PPStorage.available();
    show('home');
  }

  // ---------- 出題 ----------
  function startSession(mode, questions, label) {
    if (!questions.length) return;
    session = {
      mode: mode,
      label: label,
      source: questions,
      queue: shuffle(questions),
      index: 0,
      selected: [],
      answered: false,
      results: []
    };
    persist(0);
    renderQuestion();
    show('quiz');
  }

  // ---------- 中断と再開 ----------
  // 次に表示する問題の位置（nextIndex）で中断データを保存する
  function persist(nextIndex) {
    if (nextIndex >= session.queue.length) { window.PPStorage.clearSession(); return; }
    window.PPStorage.saveSession({
      mode: session.mode,
      label: session.label,
      sourceIds: session.source.map(function (q) { return q.id; }),
      queueIds: session.queue.map(function (q) { return q.id; }),
      index: nextIndex,
      results: session.results.map(function (r) { return { id: r.question.id, correct: r.correct }; })
    });
  }

  // 保存された中断データのうち、今の問題データで再開できるものだけを返す
  function loadResumable() {
    var s = window.PPStorage.loadSession();
    if (!s) return null;
    var all = s.queueIds.concat(s.sourceIds, s.results.map(function (r) { return r.id; }));
    for (var i = 0; i < all.length; i++) {
      if (!questionById[all[i]]) { window.PPStorage.clearSession(); return null; }
    }
    return s;
  }

  function resumeSession() {
    var s = loadResumable();
    if (!s) { renderHome(); return; }
    session = {
      mode: s.mode,
      label: s.label,
      source: s.sourceIds.map(function (id) { return questionById[id]; }),
      queue: s.queueIds.map(function (id) { return questionById[id]; }),
      index: s.index,
      selected: [],
      answered: false,
      results: s.results.map(function (r) { return { question: questionById[r.id], correct: !!r.correct }; })
    };
    renderQuestion();
    show('quiz');
  }

  function openQuitPanel(open) {
    $('quit-panel').hidden = !open;
    $('btn-action').parentNode.hidden = open;
    if (open) $('btn-suspend').focus();
  }

  function currentQuestion() { return session.queue[session.index]; }

  // 選択肢を選んだ時点で回答を確定するか。
  // 通常の学習モードの単一選択問題だけが対象。複数選択問題は「回答する」ボタンで確定する。
  // 模擬試験モード（今後追加）は、回答の変更や見直しができるよう、ここに含めない。
  var INSTANT_MODES = ['random', 'domain', 'wrong', 'retry'];
  function isInstant(q) {
    return q.answer.length === 1 && INSTANT_MODES.indexOf(session.mode) >= 0;
  }

  // 回答の直後に、同じタップが「次の問題へ」を押してしまうのを防ぐ時間（ミリ秒）
  var ACTION_GUARD_MS = 400;

  function renderQuestion() {
    var q = currentQuestion();
    var d = domainById[q.domain];
    var t = topicById[q.topic];
    session.selected = [];
    session.answered = false;
    openQuitPanel(false);
    // 表示順だけをシャッフルし、判定と記録は元のインデックスで行う
    session.order = shuffle(q.choices.map(function (_, i) { return i; }));

    $('quiz-mode').textContent = session.label;
    $('quiz-progress').textContent = (session.index + 1) + ' / ' + session.queue.length;
    $('quiz-progress-bar').style.width = Math.round(session.index / session.queue.length * 100) + '%';
    $('quiz-meta').textContent = q.id + '・' + d.code + '・' + (t ? t.name : q.topic);
    $('quiz-question').textContent = q.question;

    var multi = q.answer.length > 1;
    var hint = $('quiz-hint');
    hint.hidden = !multi;
    hint.textContent = multi ? '正しいものを' + q.answer.length + 'つ選んで「回答する」を押してください' : '';

    $('quiz-feedback').hidden = true;
    $('quiz-extra').hidden = true;
    var box = $('quiz-choices');
    clear(box);
    box.setAttribute('role', multi ? 'group' : 'radiogroup');
    session.order.forEach(function (orig, pos) {
      var b = el('button', 'choice');
      b.type = 'button';
      b.dataset.index = String(orig);
      b.setAttribute(multi ? 'aria-pressed' : 'aria-checked', 'false');
      if (!multi) b.setAttribute('role', 'radio');
      b.appendChild(el('span', 'choice-key', String.fromCharCode(65 + pos)));
      b.appendChild(el('span', 'choice-text', q.choices[orig].text));
      b.addEventListener('click', function () { toggleChoice(orig); });
      var wrap = el('div', 'choice-wrap');
      wrap.appendChild(b);
      box.appendChild(wrap);
    });

    updateAction();
  }

  function toggleChoice(orig) {
    if (session.answered) return;
    var q = currentQuestion();
    if (isInstant(q)) {
      session.selected = [orig];
      submitAnswer();
      return;
    }
    var multi = q.answer.length > 1;
    var pos = session.selected.indexOf(orig);
    if (multi) {
      if (pos >= 0) session.selected.splice(pos, 1);
      else if (session.selected.length < q.answer.length) session.selected.push(orig);
    } else {
      session.selected = [orig];
    }
    Array.prototype.forEach.call(document.querySelectorAll('#quiz-choices .choice'), function (b) {
      var on = session.selected.indexOf(Number(b.dataset.index)) >= 0;
      b.classList.toggle('selected', on);
      b.setAttribute(multi ? 'aria-pressed' : 'aria-checked', on ? 'true' : 'false');
    });
    updateAction();
  }

  function updateAction() {
    var q = currentQuestion();
    var btn = $('btn-action');
    // 即時判定の問題では、回答するまでボタンを出さない
    btn.parentNode.hidden = !session.answered && isInstant(q);
    if (!session.answered) {
      btn.textContent = '回答する';
      btn.disabled = session.selected.length !== q.answer.length;
    } else {
      btn.disabled = false;
      btn.textContent = session.index + 1 < session.queue.length ? '次の問題へ' : '結果を見る';
    }
  }

  function submitAnswer() {
    // 連打や二重のイベントで、同じ問題の回答を二重に記録しない
    if (session.answered) return;
    var q = currentQuestion();
    if (session.selected.length !== q.answer.length) return;
    var correct = sameSet(session.selected, q.answer);
    session.answered = true;
    session.answeredAt = Date.now();
    session.results.push({ question: q, correct: correct });
    var saved = window.PPStorage.record(q.id, correct);
    persist(session.index + 1);

    var fb = $('quiz-feedback');
    fb.hidden = false;
    fb.className = 'feedback ' + (correct ? 'ok' : 'ng');
    fb.textContent = correct ? '正解' : '不正解';
    if (!saved) fb.textContent += '（この端末では成績を保存できませんでした）';

    // すべての選択肢に正誤と解説を付ける
    Array.prototype.forEach.call(document.querySelectorAll('#quiz-choices .choice-wrap'), function (wrap) {
      var b = wrap.querySelector('.choice');
      var i = Number(b.dataset.index);
      var isAnswer = q.answer.indexOf(i) >= 0;
      var picked = session.selected.indexOf(i) >= 0;
      b.disabled = true;
      b.classList.add(isAnswer ? 'is-answer' : 'is-wrong');
      if (picked) b.classList.add('picked');
      b.classList.remove('selected');
      b.setAttribute('aria-disabled', 'true');
      // 色だけに頼らず、文字でも正解と自分の回答を示す
      var tag = isAnswer ? (picked ? '正解・あなたの回答' : '正解') : (picked ? 'あなたの回答' : '');
      if (tag) b.appendChild(el('span', 'choice-tag ' + (isAnswer ? 'tag-ok' : 'tag-ng'), tag));
      var ex = el('div', 'explain ' + (isAnswer ? 'explain-ok' : 'explain-ng'));
      var head = el('p', 'explain-head', (isAnswer ? '✓ 正しい選択肢' : '✗ 誤りの選択肢') + (picked ? '（あなたの回答）' : ''));
      ex.appendChild(head);
      ex.appendChild(el('p', 'explain-body', q.choices[i].explanation));
      wrap.appendChild(ex);
    });

    renderExtra(q);
    updateAction();
    fb.focus();
  }

  // 回答後に「覚えるポイント」と「用語」を表示する（データにある場合だけ）
  function renderExtra(q) {
    var box = $('quiz-extra');
    clear(box);
    var has = false;
    if (q.keyPoint) {
      box.appendChild(el('h2', 'extra-title', '覚えるポイント'));
      box.appendChild(el('p', 'extra-body', q.keyPoint));
      has = true;
    }
    if (q.terms && q.terms.length) {
      box.appendChild(el('h2', 'extra-title', '用語'));
      var dl = el('dl', 'terms');
      q.terms.forEach(function (t) {
        dl.appendChild(el('dt', null, t.en));
        dl.appendChild(el('dd', null, t.ja));
      });
      box.appendChild(dl);
      has = true;
    }
    box.hidden = !has;
  }

  function onAction() {
    if (!session) return;
    if (!session.answered) { submitAnswer(); return; }
    if (Date.now() - (session.answeredAt || 0) < ACTION_GUARD_MS) return;
    if (session.index + 1 < session.queue.length) {
      session.index += 1;
      renderQuestion();
      window.scrollTo(0, 0);
    } else {
      renderResult();
    }
  }

  // ---------- 結果 ----------
  function renderResult() {
    window.PPStorage.clearSession();
    openQuitPanel(false);
    var ok = session.results.filter(function (r) { return r.correct; }).length;
    var n = session.results.length;
    $('result-mode').textContent = session.label;
    $('result-score').textContent = ok + ' / ' + n;
    $('result-rate').textContent = n ? pct(ok / n) : '—';

    var ul = $('result-list');
    clear(ul);
    session.results.forEach(function (r) {
      var li = el('li', 'result-row ' + (r.correct ? 'ok' : 'ng'));
      li.appendChild(el('span', 'result-mark', r.correct ? '✓' : '✗'));
      var t = topicById[r.question.topic];
      li.appendChild(el('span', 'result-id', r.question.id));
      li.appendChild(el('span', 'result-topic', t ? t.name : r.question.topic));
      ul.appendChild(li);
    });

    var wrong = session.results.filter(function (r) { return !r.correct; }).map(function (r) { return r.question; });
    var retry = $('btn-retry-wrong');
    retry.hidden = wrong.length === 0;
    retry.textContent = '今回間違えた' + wrong.length + '問を解き直す';
    retry.onclick = function () { startSession('retry', wrong, '解き直し'); };
    $('btn-again').onclick = function () { startSession(session.mode, session.source, session.label); };
    show('result');
  }

  // ---------- 起動 ----------
  function showError(title, items) {
    $('error-title').textContent = title;
    var ul = $('error-list');
    clear(ul);
    items.forEach(function (m) { ul.appendChild(el('li', null, m)); });
    show('error');
  }

  function bind() {
    $('btn-random').addEventListener('click', function () { startSession('random', bank.questions, '全問ランダム'); });
    $('btn-wrong').addEventListener('click', function () { startSession('wrong', wrongQuestions(window.PPStorage.load()), '間違えた問題のみ'); });
    $('btn-action').addEventListener('click', onAction);
    $('btn-resume').addEventListener('click', resumeSession);
    $('btn-quit').addEventListener('click', function () { openQuitPanel(true); });
    $('btn-continue').addEventListener('click', function () { openQuitPanel(false); });
    $('btn-suspend').addEventListener('click', function () {
      // 中断データは回答のたびに保存済み。ホームに戻るだけでよい
      openQuitPanel(false);
      renderHome();
    });
    $('btn-finish').addEventListener('click', function () {
      if (session && session.results.length) renderResult();
      else { window.PPStorage.clearSession(); openQuitPanel(false); renderHome(); }
    });
    $('btn-home').addEventListener('click', renderHome);

    // 履歴リセット：2回押しで確定（誤操作防止）
    var armed = null;
    var reset = $('btn-reset');
    reset.addEventListener('click', function () {
      if (!armed) {
        reset.textContent = 'もう一度押すと全履歴を消去します';
        reset.classList.add('armed');
        armed = setTimeout(function () { armed = null; reset.textContent = '回答履歴をリセット'; reset.classList.remove('armed'); }, 4000);
        return;
      }
      clearTimeout(armed); armed = null;
      window.PPStorage.reset();
      reset.textContent = '回答履歴をリセット';
      reset.classList.remove('armed');
      renderHome();
    });
  }

  function init() {
    bind();
    fetch(DATA_URL, { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        var result = window.PPValidate.validateBank(data);
        if (result.errors.length) {
          showError('問題データにエラーがあります', result.errors);
          return;
        }
        bank = data;
        // 退役（retired: true）の問題は、出題・集計・再開のすべてから外す。成績データは消さない
        bank.questions = bank.questions.filter(function (q) { return q.retired !== true; });
        bank.domains.forEach(function (d) { domainById[d.id] = d; });
        bank.topics.forEach(function (t) { topicById[t.id] = t; });
        bank.questions.forEach(function (q) { questionById[q.id] = q; });
        $('exam-code').textContent = bank.exam;
        renderHome();
      })
      .catch(function (e) {
        showError('問題データを読み込めませんでした', [
          String(e && e.message ? e.message : e),
          'ファイルを直接開いた場合（file://）は読み込めません。公開URL（GitHub Pages）から開いてください。'
        ]);
      });
  }

  document.addEventListener('DOMContentLoaded', init);
})();

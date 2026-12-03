#!/usr/bin/env node
// 問題データを、アプリと同じ検査処理（js/validate.js）で検査する。依存ライブラリなし。
// 使い方：node tools/validate-data.js [data/questions.json ...]
// 終了コード：0 = エラーなし、1 = エラーあり
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'js', 'validate.js'), 'utf8'), sandbox);
const validateBank = sandbox.window.PPValidate.validateBank;

const files = process.argv.slice(2);
if (files.length === 0) files.push(path.join(root, 'data', 'questions.json'));

let failed = false;
for (const file of files) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    console.log(`${file}: JSONとして読めません: ${e.message}`);
    failed = true;
    continue;
  }
  const result = validateBank(data);
  const questions = Array.isArray(data.questions) ? data.questions : [];
  const active = questions.filter(q => q.retired !== true);
  console.log(`== ${file}`);
  console.log(`問題数：${questions.length}（出題対象 ${active.length}、退役 ${questions.length - active.length}）`);

  // 分野別・小分類別の問題数（出題対象のみ）
  if (Array.isArray(data.domains) && Array.isArray(data.topics)) {
    for (const d of data.domains) {
      const n = active.filter(q => q.domain === d.id).length;
      const parts = data.topics.filter(t => t.domain === d.id)
        .map(t => `${t.objective || t.id}:${active.filter(q => q.topic === t.id).length}`);
      console.log(`  ${d.code} ${n}問  ${parts.join(' ')}`);
    }
  }
  console.log(`エラー ${result.errors.length}件、注意 ${result.warnings.length}件`);
  for (const m of result.errors) console.log(`  ERROR ${m}`);
  for (const m of result.warnings) console.log(`  WARN  ${m}`);
  if (result.errors.length) failed = true;
}
process.exit(failed ? 1 : 0);

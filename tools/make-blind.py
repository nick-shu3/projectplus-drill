#!/usr/bin/env python3
"""Make a 'blind' copy of a draft batch for independent review.

The blind copy keeps only what a test taker sees: id, topic, question text,
choices and how many to select. Answers, explanations, key points and terms
are removed so that the reviewer can solve every question first.
Usage: python3 tools/make-blind.py drafts/batch-01.json drafts/batch-01-blind.md
"""
import json
import sys

src, dst = sys.argv[1], sys.argv[2]
with open(src, encoding='utf-8') as f:
    data = json.load(f)
topics = {t['id']: t for t in data['topics']}

lines = ['# 独立レビュー用の問題（正解・解説なし）', '',
         f'元データ：`{src}`（{len(data["questions"])}問）。先にすべて解き、解答を記録してから元データの正解と照合する。', '']
for q in data['questions']:
    t = topics.get(q['topic'], {})
    lines.append(f'## {q["id"]}（{t.get("objective") or q["topic"]} {t.get("name", "")}）')
    lines.append('')
    lines.append(q['question'])
    if len(q['answer']) > 1:
        lines.append(f'（正しいものを{len(q["answer"])}つ選ぶ）')
    lines.append('')
    for i, c in enumerate(q['choices']):
        lines.append(f'- {chr(65 + i)}. {c["text"]}')
    lines.append('')

with open(dst, 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines))

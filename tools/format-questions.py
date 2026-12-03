#!/usr/bin/env python3
"""Rewrite data/questions.json in the repository's house style.

Domains, topics and each choice stay on one line, so that diffs of
question batches remain small and readable. Content is not changed.
Usage: python3 tools/format-questions.py [path]
"""
import json
import sys

path = sys.argv[1] if len(sys.argv) > 1 else 'data/questions.json'
with open(path, encoding='utf-8') as f:
    data = json.load(f)


def one(v):
    return json.dumps(v, ensure_ascii=False)


lines = ['{']
keys = list(data.keys())
for i, key in enumerate(keys):
    comma = ',' if i < len(keys) - 1 else ''
    value = data[key]
    if key in ('domains', 'topics'):
        lines.append(f'  "{key}": [')
        for j, item in enumerate(value):
            lines.append('    ' + one(item) + (',' if j < len(value) - 1 else ''))
        lines.append('  ]' + comma)
    elif key == 'questions':
        lines.append('  "questions": [')
        for j, q in enumerate(value):
            lines.append('    {')
            qkeys = list(q.keys())
            for k, qk in enumerate(qkeys):
                qc = ',' if k < len(qkeys) - 1 else ''
                if qk == 'choices':
                    lines.append('      "choices": [')
                    for c, ch in enumerate(q['choices']):
                        lines.append('        ' + one(ch) + (',' if c < len(q['choices']) - 1 else ''))
                    lines.append('      ]' + qc)
                else:
                    lines.append(f'      "{qk}": ' + one(q[qk]) + qc)
            lines.append('    }' + (',' if j < len(value) - 1 else ''))
        lines.append('  ]' + comma)
    else:
        lines.append(f'  "{key}": ' + one(value) + comma)
lines.append('}')

with open(path, 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines) + '\n')

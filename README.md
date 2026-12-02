# Project+ 問題演習

CompTIA Project+（PK0-005）の非公式な問題演習サイト。個人の学習用で、スマホでの利用を優先している。

- 公開URL：https://nick-shu3.github.io/projectplus-drill/
- 問題データの検査：https://nick-shu3.github.io/projectplus-drill/check.html

CompTIAとは関係ありません。問題文と選択肢はすべてオリジナルで、実際の試験問題や市販の問題集を使っていません。

## 機能
- 1画面1問。選択肢の並びは毎回シャッフル
- 回答後に正誤と、全選択肢それぞれの解説（なぜ正しいか／なぜ誤りか）を表示
- 出題モード：全問ランダム／分野別／間違えた問題のみ（直近の回答が不正解の問題）
- ホームに分野別・論点別の正答率。70%未満を「要復習」と表示（`js/app.js` の `REVIEW_THRESHOLD`）
- 出題の中断と再開：出題中に「中断」→「中断してホームへ」で、ホームに「続きから再開」が出る。1問答えるごとに保存するので、ブラウザーを閉じても続きから解ける（再開できるのは1件。新しく始めると上書き）
- 回答履歴のリセット（2回押しで確定）（中断中の出題も消える）
- 成績はブラウザーの localStorage にだけ保存（PCとスマホの同期はなし）

## ファイル構成
| ファイル | 役割 |
|---|---|
| `index.html` | ホーム・出題・結果の3画面 |
| `css/style.css` | スマホ優先のスタイル。ダークモード対応 |
| `js/app.js` | 画面遷移・出題・判定 |
| `js/storage.js` | localStorage の読み書き（同期を足すときはここを差し替える） |
| `js/validate.js` | 問題データの検査（アプリと検査ページで共用） |
| `js/check.js`、`check.html` | 問題データの検査ページ |
| `data/questions.json` | 問題データ |

## 問題の追加方法
`data/questions.json` の `questions` に1問ずつ追加する。

```json
{
  "id": "PMC-005",
  "domain": 1,
  "topic": "PMC-risk",
  "question": "問題文",
  "choices": [
    { "text": "選択肢", "explanation": "なぜ正しいか／なぜ誤りか" },
    { "text": "選択肢", "explanation": "…" },
    { "text": "選択肢", "explanation": "…" },
    { "text": "選択肢", "explanation": "…" }
  ],
  "answer": [1]
}
```

### 決まり
- **`id` は一度付けたら変えない・使い回さない。** 成績は `id` ごとに保存されるため。形式は分野略号＋3桁（`PMC` / `PLC` / `TD` / `ITG`）
- `domain` は分野番号（1〜4）。`topic` は `topics` に定義した論点ID
- `answer` は正解のインデックス（0始まり）の**配列**。2つ以上入れると「〇つ選べ」の複数選択になる
- 新しい論点は `topics` に追加する（`objective` には公式試験範囲の番号。未照合なら `null`）
- 問題文と選択肢は自分の言葉で書く。実際の試験問題や市販の問題集・模擬試験を写さない（言い回しを少し変えただけのものも不可）
- 用語は英語表記を併記する（例：作業分解構成図（WBS））
- 解説は「誤りです」で終わらせず、理由まで書く

追加したら `check.html` を開き、エラーが0件であることを確かめる。

## 公開（GitHub Pages）
1. リポジトリの Settings → Pages を開く
2. Source を「Deploy from a branch」、Branch を `main`、フォルダーを `/ (root)` にして Save
3. 数分後に公開URLで開けるようになる

ビルドは不要。すべて相対パスなので、`/projectplus-drill/` の下でそのまま動く。PCでファイルを直接開く（file://）と、ブラウザーの制限で問題データを読み込めない。公開URLで使う。

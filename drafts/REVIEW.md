# 問題の独立レビュー手順

問題を作ったAIとは別のAIがレビューする（例：Claudeが作った問題はChatGPTが、ChatGPTが作った問題はClaudeがレビューする）。レビューが済むまで、問題は `data/questions.json`（公開データ）に入れない。

作成側の自己点検の基準は `drafts/AUTHORING.md`。

## 対象ファイル
| ファイル | 中身 |
|---|---|
| `drafts/batch-NN.json` | 下書き（正解・解説・覚えるポイント・用語つき） |
| `drafts/batch-NN-blind.md` | 答えを伏せた版（`python3 tools/make-blind.py` で作る） |
| `drafts/batch-NN-review.json` | レビュー結果（レビュー担当が作る） |

基準資料：CompTIA Project+ PK0-005 認定資格試験 出題範囲（日本語版 4.0版、2021年10月）。

## 手順
1. **先に解く**：`batch-NN-blind.md` だけを見て全問を解き、各問の解答を記録する。この時点では `batch-NN.json` を開かない。
2. **照合する**：`batch-NN.json` の正解・解説と比べる。自分の解答と食い違った問題は、問題文の曖昧さか、正解の誤りを疑って重点的に確認する。
3. **観点ごとに確認する**
   - 出題範囲：指定された小分類（`topic`）の内容か
   - 正解：正しく、一意に決まるか（複数選択は、選ぶ数が明示されているか）
   - 解説：正解の理由と、各誤答が誤りである理由が具体的か
   - 誤答：もっともらしいか（明らかに無関係な選択肢ばかりになっていないか）
   - 日本語：自然で曖昧さがないか。用語は公式の日本語訳（例：Issue＝問題、Mitigate＝低減、Transfer＝移転、Conflict management＝相反管理）と英語の併記になっているか
   - 計算：自分で計算し直して一致するか
   - 別資格の考え方（PMPやITILなど）を無条件に当てはめていないか
   - 既存の問題（`data/questions.json`）と実質的に重複していないか
   - 著作権：既存の問題集や試験問題の写しではないか
4. **判定する**
   - `PASS`：修正不要
   - `MINOR`：軽い修正が必要（表現、用語、解説の補足）
   - `MAJOR`：正解・解説・問題の構造に重要な修正が必要
   - `REJECT`：不適切。削除または作り直し
5. **記録する**：`batch-NN-review.json` を次の形式で作り、ドラフトPRに追加する。

```json
{
  "batch": "batch-01",
  "reviewer": "ChatGPT",
  "date": "2026-12-03",
  "results": [
    {
      "id": "PMC-005",
      "blindAnswer": [2],
      "verdict": "PASS",
      "issues": "",
      "suggestedFix": ""
    }
  ]
}
```

`blindAnswer` は手順1で選んだ選択肢（0始まりのインデックス、blind版のA＝0）。

## レビュー後
- MINOR・MAJOR は作成側が直し、直した結果をレビュー担当が確認してから PASS にする。
- 意見が分かれたら、公式の出題範囲を優先して確認し直す。解決しない問題は代表者に報告し、公開しない。
- PASS になった問題だけを、`review` に `{"status": "PASS", "reviewer": "...", "date": "..."}` を付けて `data/questions.json` に移す（公開用の別PR）。
- レビューを実施していない問題を「レビュー済み」と記録しない。

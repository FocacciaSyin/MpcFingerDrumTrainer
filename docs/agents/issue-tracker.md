# Issue tracker：GitHub

本 repo 的 issues 與 specs 存放在 GitHub Issues，使用 `gh` CLI 操作。

## 慣例

- **建立 issue**：`gh issue create --title "..." --body "..."`。多行內容使用 heredoc。
- **讀取 issue**：`gh issue view <number> --json number,title,body,labels,comments`。
- **列出 issues**：`gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'`，必要時加上 `--label`、`--state`。
- **設為子 issue**：`gh issue create --parent <parent> ...`，或事後 `gh issue edit <parent> --add-sub-issue <child>`（`gh` 2.94+）。舊版改用 `gh api --method POST repos/<owner>/<repo>/issues/<parent>/sub_issues -F sub_issue_id=<child-db-id>`。不支援子 issue 時，在子 issue 開頭放 `Part of #<parent>`。
- **留言**：`gh issue comment <number> --body "..."`。
- **加減標籤**：`gh issue edit <number> --add-label "..."` / `--remove-label "..."`。
- **關閉**：`gh issue close <number> --comment "..."`。

`gh` 在 clone 內會自動由 `git remote -v` 判斷 repo。

## Pull requests 作為 triage 介面

**PRs as a request surface: no.**（若日後要把外部 PR 當功能請求，改成 `yes`；`/triage` 會讀這個旗標。）

## 技能要求「publish to the issue tracker」

建立一個 GitHub issue。

## 技能要求「fetch the relevant ticket」

依上方「讀取 issue」操作。

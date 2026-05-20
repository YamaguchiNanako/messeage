# messeage

Cloudflare Workers + Workers KV で動く、簡易ログイン付きメッセージサイトです。

## できること

- / でログイン画面を表示
- ID / パスワードで認証
- ユーザーごとに異なるメッセージを表示
- ユーザーデータは Workers KV に保存

## セットアップ

`ash
npm install -g wrangler
wrangler login
wrangler kv namespace create USERS
wrangler dev
wrangler deploy




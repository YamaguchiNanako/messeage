export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return htmlResponse(loginPage());
    }

    if (request.method === "POST" && url.pathname === "/login") {
      try {
        const formData = await request.formData();
        const id = String(formData.get("id") || "").trim();
        const password = String(formData.get("password") || "");

        if (!id || !password) {
          return htmlResponse(errorPage("ID とパスワードを入力してください。"), 400);
        }

        const raw = await env.USERS.get(`user:${id}`);
        if (!raw) {
          return htmlResponse(errorPage("ID またはパスワードが違います。"), 401);
        }

        let user;
        try {
          user = JSON.parse(raw);
        } catch {
          return htmlResponse(errorPage("ユーザーデータの形式が不正です。"), 500);
        }

        if (!user.passwordHash || !user.message) {
          return htmlResponse(errorPage("ユーザーデータが不足しています。"), 500);
        }

        const ok = await verifyPassword(password, user.passwordHash);
        if (!ok) {
          return htmlResponse(errorPage("ID またはパスワードが違います。"), 401);
        }

        return htmlResponse(messagePage(id, user.message));
      } catch {
        return htmlResponse(errorPage("リクエスト処理中にエラーが発生しました。"), 500);
      }
    }

    return new Response("Not Found", { status: 404 });
  },
};

function htmlResponse(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "content-type": "text/html; charset=UTF-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function pageTemplate(title, body) {
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    :root {
      color-scheme: light dark;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      max-width: 560px;
      margin: 40px auto;
      padding: 16px;
      line-height: 1.6;
    }
    .card {
      border: 1px solid #ccc;
      border-radius: 12px;
      padding: 24px;
      background: rgba(255,255,255,0.04);
    }
    h1 {
      margin-top: 0;
      font-size: 28px;
    }
    form {
      display: grid;
      gap: 12px;
    }
    label {
      display: grid;
      gap: 6px;
      font-weight: 600;
    }
    input, button {
      font: inherit;
      padding: 10px 12px;
      border-radius: 8px;
      border: 1px solid #aaa;
    }
    button {
      cursor: pointer;
    }
    .message {
      white-space: pre-wrap;
      padding: 12px;
      border-radius: 8px;
      background: rgba(127,127,127,0.12);
    }
    a {
      color: inherit;
    }
  </style>
</head>
<body>
  <div class="card">
    ${body}
  </div>
</body>
</html>`;
}

function loginPage() {
  return pageTemplate(
    "ログイン",
    `
      <h1>ログイン</h1>
      <p>ID とパスワードを入力すると、あなた向けのメッセージを表示します。</p>
      <form method="POST" action="/login">
        <label>
          ID
          <input name="id" placeholder="ID" autocomplete="username" required />
        </label>
        <label>
          パスワード
          <input name="password" type="password" placeholder="パスワード" autocomplete="current-password" required />
        </label>
        <button type="submit">メッセージを開く</button>
      </form>
    `,
  );
}

function errorPage(message) {
  return pageTemplate(
    "エラー",
    `
      <h1>エラー</h1>
      <p>${escapeHtml(message)}</p>
      <p><a href="/">戻る</a></p>
    `,
  );
}

function messagePage(id, message) {
  return pageTemplate(
    "メッセージ",
    `
      <h1>ようこそ ${escapeHtml(id)} さん</h1>
      <div class="message">${escapeHtml(message)}</div>
      <p><a href="/">別のIDでログイン</a></p>
    `,
  );
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

async function verifyPassword(password, storedHash) {
  const normalizedStoredHash = String(storedHash).trim().toLowerCase();

  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const digest = await crypto.subtle.digest("SHA-256", data);
  const hex = [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return hex === normalizedStoredHash;
}

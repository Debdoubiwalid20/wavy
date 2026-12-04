// Wavy server: serves the pages and the /api routes. No npm packages needed.
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

// ---------- Database (saved in wavy.db next to this file) ----------
const db = new DatabaseSync(path.join(ROOT, "wavy.db"));
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    salt TEXT NOT NULL,
    hash TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS likes (
    user_id INTEGER NOT NULL,
    track TEXT NOT NULL,
    PRIMARY KEY (user_id, track)
  );
`);

// ---------- Helpers ----------
const hashPassword = (password, salt) => crypto.scryptSync(password, salt, 64).toString("hex");

function send(res, status, data, headers = {}) {
  res.writeHead(status, { "Content-Type": "application/json", ...headers });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (c) => {
      raw += c;
      if (raw.length > 1e6) req.destroy();
    });
    req.on("end", () => {
      try { resolve(JSON.parse(raw || "{}")); } catch { resolve({}); }
    });
  });
}

function getUser(req) {
  const m = /(?:^|;\s*)wavy_session=([a-f0-9]+)/.exec(req.headers.cookie || "");
  if (!m) return null;
  return db.prepare(
    "SELECT users.id, users.name, users.email FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token = ?"
  ).get(m[1]) || null;
}

function startSession(res, userId, status, body) {
  const token = crypto.randomBytes(32).toString("hex");
  db.prepare("INSERT INTO sessions (token, user_id) VALUES (?, ?)").run(token, userId);
  send(res, status, body, {
    "Set-Cookie": `wavy_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${60 * 60 * 24 * 30}`,
  });
}

// ---------- API ----------
async function api(req, res, pathname) {
  if (pathname === "/api/signup" && req.method === "POST") {
    const { name, email, password } = await readBody(req);
    if (!name || !/^\S+@\S+\.\S+$/.test(email || "") || (password || "").length < 6)
      return send(res, 400, { error: "Please fill in all fields correctly." });
    const mail = email.trim().toLowerCase();
    if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(mail))
      return send(res, 409, { error: "That email is already registered. Try logging in." });
    const salt = crypto.randomBytes(16).toString("hex");
    const info = db.prepare("INSERT INTO users (name, email, salt, hash) VALUES (?, ?, ?, ?)")
      .run(String(name).trim(), mail, salt, hashPassword(password, salt));
    return startSession(res, Number(info.lastInsertRowid), 201, { name: String(name).trim(), email: mail });
  }

  if (pathname === "/api/login" && req.method === "POST") {
    const { email, password } = await readBody(req);
    const row = db.prepare("SELECT * FROM users WHERE email = ?").get(String(email || "").trim().toLowerCase());
    if (row) {
      const a = Buffer.from(hashPassword(String(password || ""), row.salt), "hex");
      const b = Buffer.from(row.hash, "hex");
      if (a.length === b.length && crypto.timingSafeEqual(a, b))
        return startSession(res, row.id, 200, { name: row.name, email: row.email });
    }
    return send(res, 401, { error: "Wrong email or password." });
  }

  if (pathname === "/api/logout" && req.method === "POST") {
    const m = /(?:^|;\s*)wavy_session=([a-f0-9]+)/.exec(req.headers.cookie || "");
    if (m) db.prepare("DELETE FROM sessions WHERE token = ?").run(m[1]);
    return send(res, 200, { ok: true }, { "Set-Cookie": "wavy_session=; HttpOnly; Path=/; Max-Age=0" });
  }

  const user = getUser(req);
  if (!user) return send(res, 401, { error: "Not logged in." });

  if (pathname === "/api/me" && req.method === "GET")
    return send(res, 200, { name: user.name, email: user.email });

  if (pathname === "/api/likes" && req.method === "GET") {
    const rows = db.prepare("SELECT track FROM likes WHERE user_id = ?").all(user.id);
    return send(res, 200, rows.map((r) => r.track));
  }

  if (pathname === "/api/likes" && req.method === "PUT") {
    const { track, liked } = await readBody(req);
    if (!track) return send(res, 400, { error: "Missing track." });
    if (liked) db.prepare("INSERT OR IGNORE INTO likes (user_id, track) VALUES (?, ?)").run(user.id, String(track));
    else db.prepare("DELETE FROM likes WHERE user_id = ? AND track = ?").run(user.id, String(track));
    return send(res, 200, { ok: true });
  }

  send(res, 404, { error: "Not found." });
}

// ---------- Static files (only the site files, never server.js or the database) ----------
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

function serveStatic(req, res, pathname) {
  if (pathname === "/") pathname = "/index.html";
  const file = path.join(ROOT, path.normalize(decodeURIComponent(pathname)));
  const type = TYPES[path.extname(file).toLowerCase()];
  if (!file.startsWith(ROOT + path.sep) || !type) {
    res.writeHead(404); return res.end("Not found");
  }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Not found"); }
    res.writeHead(200, { "Content-Type": type });
    res.end(data);
  });
}

// ---------- Start ----------
http.createServer((req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;
  if (pathname.startsWith("/api/")) {
    api(req, res, pathname).catch((e) => {
      console.error(e);
      send(res, 500, { error: "Server error. Try again." });
    });
  } else {
    serveStatic(req, res, pathname);
  }
}).listen(PORT, () => console.log(`Wavy is running: http://localhost:${PORT}`));
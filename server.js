require("dotenv").config();
const express = require("express");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const Database = require("better-sqlite3");
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const app = express();
const PORT = Number(process.env.PORT || 3000);
const DATA = path.join(__dirname, "data");
const UPLOADS = path.join(__dirname, "uploads");
fs.mkdirSync(DATA, { recursive: true });
fs.mkdirSync(UPLOADS, { recursive: true });

if (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.includes("BADILISHA")) {
  console.error("Weka SESSION_SECRET ya siri kwenye .env kabla ya kuanzisha mfumo.");
  process.exit(1);
}
if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.startsWith("WEKA_")) {
  console.error("Weka ADMIN_PASSWORD mpya kwenye .env kabla ya kuanzisha mfumo.");
  process.exit(1);
}

const db = new Database(path.join(DATA, "bks-market.sqlite"));
db.pragma("journal_mode = WAL");
db.exec(`
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS listings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  region TEXT NOT NULL,
  price TEXT DEFAULT '',
  description TEXT DEFAULT '',
  seller_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  image TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);

const adminUser = process.env.ADMIN_USERNAME || "BKSADMIN";
const existingAdmin = db.prepare("SELECT id FROM admins WHERE username=?").get(adminUser);
if (!existingAdmin) {
  const hash = bcrypt.hashSync(process.env.ADMIN_PASSWORD, 12);
  db.prepare("INSERT INTO admins(username,password_hash) VALUES(?,?)").run(adminUser, hash);
  console.log("Admin account imeundwa:", adminUser);
} else {
  console.log("Admin account tayari ipo:", adminUser);
}

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.urlencoded({ extended: true, limit: "30kb" }));
app.use(express.json({ limit: "30kb" }));
app.use(session({
  store: new SQLiteStore({ db: "sessions.sqlite", dir: DATA }),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 1000 * 60 * 60 * 8 }
}));
app.use("/uploads", express.static(UPLOADS));
app.use(express.static(path.join(__dirname, "public")));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${Math.random().toString(16).slice(2)}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    cb(allowed.includes(file.mimetype) ? null : new Error("Picha ruhusiwa ni JPG, PNG au WEBP."), allowed.includes(file.mimetype));
  }
});

function escapeHtml(value="") {
  return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
function adminOnly(req, res, next) {
  if (!req.session.adminId) return res.redirect("/admin/login");
  next();
}
function layout(title, body, admin=false) {
  const nav = admin
    ? `<a href="/admin">Dashboard</a><a href="/admin/logout">Toka</a>`
    : `<a href="/">Mwanzo</a><a href="/#weka">Weka tangazo</a><a href="/admin/login">Admin</a>`;
  return `<!doctype html><html lang="sw"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)} | BKS MARKET</title><link rel="stylesheet" href="/style.css"></head><body><header><a class="logo" href="/">BKS <span>MARKET</span></a><nav>${nav}</nav></header>${body}<footer><b>BKS MARKET</b><br>Nunua • Uza • Tangaza • Pata Fursa<br>WhatsApp / Simu: +255 693 384 153</footer></body></html>`;
}

app.get("/", (req, res) => {
  const rows = db.prepare("SELECT * FROM listings WHERE status='approved' ORDER BY id DESC LIMIT 60").all();
  const cards = rows.map(x => `<article class="card">${x.image ? `<img src="/uploads/${encodeURIComponent(x.image)}" alt="">` : `<div class="placeholder">📦</div>`}<span class="tag">${escapeHtml(x.category)}</span><h3>${escapeHtml(x.title)}</h3><b>${escapeHtml(x.price || "Bei: wasiliana na muuzaji")}</b><p>${escapeHtml(x.region)} · ${escapeHtml(x.seller_name)}</p><p>${escapeHtml(x.description).slice(0,180)}</p><div class="actions"><a class="whatsapp" target="_blank" rel="noopener" href="https://wa.me/${encodeURIComponent(x.phone.replace(/\D/g,''))}">WhatsApp</a><a class="call" href="tel:${encodeURIComponent(x.phone)}">Piga simu</a></div></article>`).join("");
  const body = `<section class="hero"><h1>Soko la matangazo Tanzania</h1><p>Nunua, uza, tafuta ajira na tangaza biashara yako sehemu moja.</p><form class="search" method="get"><input name="q" placeholder="Tafuta bidhaa, ajira, nyumba..." value="${escapeHtml(req.query.q || "")}"><button>Tafuta</button></form></section><main><section><h2>Makundi ya matangazo</h2><div class="cats"><span>📱 Simu na Elektroniki</span><span>🚗 Magari</span><span>🏠 Nyumba na Viwanja</span><span>💼 Ajira</span><span>🏪 Biashara na Huduma</span><span>🎥 Picha na Video</span></div></section><section id="matangazo"><h2>Matangazo yaliyoidhinishwa</h2><div class="grid">${cards || `<p class="muted">Bado hakuna matangazo yaliyoidhinishwa. Kuwa wa kwanza kuweka tangazo!</p>`}</div></section><section id="weka" class="panel"><h2>Weka tangazo lako</h2><p class="muted">Tangazo litaonekana baada ya kukaguliwa na Admin.</p><form method="post" action="/listings" enctype="multipart/form-data" class="form"><label>Jina la tangazo<input name="title" required maxlength="100"></label><label>Kundi<select name="category" required><option>Bidhaa</option><option>Ajira</option><option>Nyumba na Viwanja</option><option>Biashara na Huduma</option><option>Picha na Video</option></select></label><label>Mkoa / eneo<input name="region" required maxlength="80"></label><label>Bei (Tsh)<input name="price" maxlength="40" placeholder="Mfano: 250,000"></label><label>Maelezo<textarea name="description" maxlength="1500"></textarea></label><label>Jina la muuzaji<input name="seller_name" required maxlength="80"></label><label>Namba ya simu / WhatsApp<input name="phone" required placeholder="+255..." maxlength="20"></label><label>Picha (JPG, PNG, WEBP; hadi 3MB)<input type="file" name="image" accept="image/jpeg,image/png,image/webp"></label><button>Wasilisha tangazo</button></form></section><section class="panel"><h2>Vifurushi vya matangazo</h2><div class="cats"><span>Siku 7 — Tsh 2,000</span><span>Siku 30 — Tsh 5,000</span><span>Featured — Tsh 10,000</span><span>Kampuni — Tsh 20,000</span></div><p class="notice">Malipo ya M-Pesa, Airtel Money, HaloPesa na Mixx by Yas yataunganishwa kupitia akaunti rasmi ya mtoa huduma. Kwa sasa usitume fedha kwa namba yoyote kupitia ukurasa huu.</p></section></main>`;
  res.send(layout("Soko la Matangazo Tanzania", body));
});

app.post("/listings", (req, res) => {
  upload.single("image")(req, res, err => {
    if (err) return res.status(400).send(layout("Hitilafu", `<main><div class="panel"><h2>Imeshindikana kupakia picha</h2><p>${escapeHtml(err.message)}</p><a href="/">Rudi mwanzo</a></div></main>`));
    const { title, category, region, price, description, seller_name, phone } = req.body;
    if (![title, category, region, seller_name, phone].every(v => typeof v === "string" && v.trim())) {
      return res.status(400).send(layout("Taarifa hazijakamilika", `<main><div class="panel"><h2>Tafadhali jaza sehemu zote zinazohitajika.</h2><a href="/">Rudi</a></div></main>`));
    }
    db.prepare(`INSERT INTO listings(title,category,region,price,description,seller_name,phone,image)
      VALUES(?,?,?,?,?,?,?,?)`).run(title.trim(), category, region.trim(), (price||"").trim(), (description||"").trim(), seller_name.trim(), phone.trim(), req.file ? req.file.filename : "");
    res.send(layout("Tangazo limepokelewa", `<main><div class="panel"><h2>Asante! Tangazo lako limepokelewa.</h2><p>Litasubiri ukaguzi na idhini ya BKS MARKET kabla halijaonekana kwa umma.</p><a class="button" href="/">Rudi mwanzo</a></div></main>`));
  });
});

app.get("/admin/login", (req, res) => {
  res.send(layout("Admin Login", `<main><div class="panel narrow"><h1>Admin Login</h1><form method="post" action="/admin/login" class="form"><label>Jina la mtumiaji<input name="username" required autocomplete="username"></label><label>Nenosiri<input type="password" name="password" required autocomplete="current-password"></label><button>Ingia</button></form></div></main>`));
});
app.post("/admin/login", loginLimiter, (req, res) => {
  const user = db.prepare("SELECT * FROM admins WHERE username=?").get(req.body.username || "");
  if (!user || !bcrypt.compareSync(req.body.password || "", user.password_hash)) {
    return res.status(401).send(layout("Imeshindikana kuingia", `<main><div class="panel narrow"><h2>Jina la mtumiaji au nenosiri si sahihi.</h2><a href="/admin/login">Jaribu tena</a></div></main>`));
  }
  req.session.regenerate(err => {
    if (err) return res.status(500).send("Hitilafu ya session.");
    req.session.adminId = user.id;
    res.redirect("/admin");
  });
});
app.get("/admin", adminOnly, (req, res) => {
  const rows = db.prepare("SELECT * FROM listings ORDER BY id DESC").all();
  const pending = rows.filter(x => x.status === "pending").length;
  const table = rows.map(x => `<tr><td>${x.id}</td><td>${escapeHtml(x.title)}</td><td>${escapeHtml(x.category)}</td><td>${escapeHtml(x.seller_name)}<br>${escapeHtml(x.phone)}</td><td>${escapeHtml(x.status)}</td><td>${x.status === "pending" ? `<form method="post" action="/admin/listings/${x.id}/approve"><button>Idhinisha</button></form>` : ""}<form method="post" action="/admin/listings/${x.id}/delete" onsubmit="return confirm('Una uhakika?')"><button class="danger">Futa</button></form></td></tr>`).join("");
  const body = `<main><div class="panel"><h1>Dashboard ya Admin</h1><div class="stats"><div><b>${rows.length}</b><span>Matangazo yote</span></div><div><b>${pending}</b><span>Yanasubiri idhini</span></div><div><b>${rows.filter(x=>x.status==="approved").length}</b><span>Yaliyoidhinishwa</span></div></div><h2>Simamia matangazo</h2><div class="table-wrap"><table><thead><tr><th>ID</th><th>Tangazo</th><th>Kundi</th><th>Mteja</th><th>Hali</th><th>Vitendo</th></tr></thead><tbody>${table || `<tr><td colspan="6">Bado hakuna matangazo.</td></tr>`}</tbody></table></div><p class="notice">Hii ni dashboard ya mwanzo. Takwimu za mapato zitaonekana baada ya kuunganisha malipo halisi na uthibitishaji wa miamala.</p></div></main>`;
  res.send(layout("Admin Dashboard", body, true));
});
app.post("/admin/listings/:id/approve", adminOnly, (req,res) => {
  db.prepare("UPDATE listings SET status='approved' WHERE id=?").run(Number(req.params.id));
  res.redirect("/admin");
});
app.post("/admin/listings/:id/delete", adminOnly, (req,res) => {
  const row = db.prepare("SELECT image FROM listings WHERE id=?").get(Number(req.params.id));
  db.prepare("DELETE FROM listings WHERE id=?").run(Number(req.params.id));
  if (row && row.image) { try { fs.unlinkSync(path.join(UPLOADS, row.image)); } catch {} }
  res.redirect("/admin");
});
app.get("/admin/logout", (req,res) => req.session.destroy(() => res.redirect("/")));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send(layout("Hitilafu", `<main><div class="panel"><h2>Kuna hitilafu ya mfumo.</h2><a href="/">Rudi mwanzo</a></div></main>`));
});
app.listen(PORT, () => console.log(`BKS MARKET inaendeshwa: http://localhost:${PORT}`));

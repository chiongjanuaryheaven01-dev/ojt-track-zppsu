"use strict";

const crypto = require("node:crypto");
const { promisify } = require("node:util");
const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");
require("dotenv").config();
const express = require("express");
const multer = require("multer");

const scrypt = promisify(crypto.scrypt);
const SESSION_COOKIE = "ojt_session";
const SESSION_DAYS = 7;
const PASSWORD_MIN_LENGTH = 12;
<<<<<<< HEAD
const READ_ONLY_DEMO_ACCOUNT_IDS = new Set(["demo-student"]);
=======
<<<<<<< HEAD
const READ_ONLY_DEMO_ACCOUNT_IDS = new Set(["demo-student"]);
=======
const DEMO_ACCOUNT_IDS = new Set(["demo-student", "demo-instructor"]);
>>>>>>> db70b450db2de9df5961e175f74d76aa782ce837
>>>>>>> 0e6dd867fc14e96e56ccf0cd79502e17ca2726b7
const DEMO_ACCOUNTS = [
  {
    id: "demo-instructor",
    name: "Demo Instructor",
    email: "demo.instructor@ojttrack.test",
    password: "InstructorDemo2026!",
    role: "supervisor",
    employeeId: "DEMO-INSTRUCTOR",
    position: "Instructor",
    department: "CICS"
  },
  {
    id: "demo-student",
    name: "Demo Student",
    email: "demo.student@ojttrack.test",
    password: "StudentDemo2026!",
    role: "student",
    studentId: "DEMO-STUDENT",
    course: "BSIT Demo"
  }
];
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "video/mp4",
  "video/webm"
]);
const MIME_EXTENSIONS = {
  "application/pdf": ".pdf",
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "video/mp4": ".mp4",
  "video/webm": ".webm"
};
const HASH_OPTIONS = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

function createDatabase(filePath = process.env.DB_PATH || path.join(__dirname, "data", "ojt-track.sqlite")) {
  if (filePath !== ":memory:") fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const db = new DatabaseSync(filePath);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('student', 'supervisor')),
      status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending')),
      student_id TEXT UNIQUE,
      employee_id TEXT UNIQUE,
      contact_number TEXT NOT NULL DEFAULT '',
      course TEXT NOT NULL DEFAULT '',
      position TEXT NOT NULL DEFAULT '',
      department TEXT NOT NULL DEFAULT '',
      company TEXT NOT NULL DEFAULT '',
      contract_start TEXT,
      contract_end TEXT,
      required_hours INTEGER NOT NULL DEFAULT 300 CHECK (required_hours BETWEEN 1 AND 10000),
      daily_schedule TEXT NOT NULL DEFAULT '',
      must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0, 1)),
      supervisor_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS attendance (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      work_date TEXT NOT NULL,
      time_in TEXT NOT NULL,
      time_out TEXT,
      started_at TEXT,
      ended_at TEXT,
      hours REAL,
      note TEXT NOT NULL DEFAULT 'On time',
      status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
      time_in_upload_id TEXT REFERENCES uploads(id) ON DELETE RESTRICT,
      time_out_upload_id TEXT REFERENCES uploads(id) ON DELETE RESTRICT,
      reviewer_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      reviewed_at TEXT,
      UNIQUE (user_id, work_date)
    );
    CREATE TABLE IF NOT EXISTS uploads (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category TEXT NOT NULL CHECK (category IN (
        'report', 'absence', 'document', 'media', 'profile-photo', 'resume', 'cor',
        'medical-certificate', 'employee-id', 'designation-letter', 'memo', 'other-authorization',
        'attendance'
      )),
      original_name TEXT NOT NULL,
      storage_name TEXT NOT NULL UNIQUE,
      mime_type TEXT NOT NULL,
      size INTEGER NOT NULL,
      caption TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      report_date TEXT NOT NULL,
      tasks TEXT NOT NULL,
      skills TEXT NOT NULL DEFAULT '',
      reflection TEXT NOT NULL DEFAULT '',
      upload_id TEXT REFERENCES uploads(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'Pending review' CHECK (status IN ('Pending review', 'Approved', 'Rejected')),
      reviewer_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      reviewed_at TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS absences (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      absence_date TEXT NOT NULL,
      reason TEXT NOT NULL,
      remarks TEXT NOT NULL DEFAULT '',
      upload_id TEXT REFERENCES uploads(id) ON DELETE SET NULL,
      status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
      reviewer_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      reviewed_at TEXT,
      supervisor_remarks TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      supervisor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS password_reset_requests (
      id TEXT PRIMARY KEY,
      student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      supervisor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Denied')),
      created_at TEXT NOT NULL,
      decided_at TEXT
    );
    CREATE INDEX IF NOT EXISTS attendance_by_user_date ON attendance(user_id, work_date);
    CREATE INDEX IF NOT EXISTS reports_by_user_date ON reports(user_id, report_date);
    CREATE INDEX IF NOT EXISTS absences_by_user_date ON absences(user_id, absence_date);
    CREATE INDEX IF NOT EXISTS uploads_by_user_date ON uploads(user_id, created_at);
  `);
  const userColumns = new Set(db.prepare("PRAGMA table_info(users)").all().map(column => column.name));
  if (!userColumns.has("must_change_password")) {
    db.exec("ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0");
  }
  const attendanceColumns = new Set(db.prepare("PRAGMA table_info(attendance)").all().map(column => column.name));
  if (!attendanceColumns.has("started_at")) db.exec("ALTER TABLE attendance ADD COLUMN started_at TEXT");
  if (!attendanceColumns.has("ended_at")) db.exec("ALTER TABLE attendance ADD COLUMN ended_at TEXT");
  if (!attendanceColumns.has("status")) {
    db.exec("ALTER TABLE attendance ADD COLUMN status TEXT NOT NULL DEFAULT 'Approved' CHECK (status IN ('Pending', 'Approved', 'Rejected'))");
  }
  if (!attendanceColumns.has("time_in_upload_id")) {
    db.exec("ALTER TABLE attendance ADD COLUMN time_in_upload_id TEXT REFERENCES uploads(id) ON DELETE RESTRICT");
  }
  if (!attendanceColumns.has("time_out_upload_id")) {
    db.exec("ALTER TABLE attendance ADD COLUMN time_out_upload_id TEXT REFERENCES uploads(id) ON DELETE RESTRICT");
  }
  if (!attendanceColumns.has("reviewer_id")) {
    db.exec("ALTER TABLE attendance ADD COLUMN reviewer_id TEXT REFERENCES users(id) ON DELETE SET NULL");
  }
  if (!attendanceColumns.has("reviewed_at")) db.exec("ALTER TABLE attendance ADD COLUMN reviewed_at TEXT");
  db.exec("CREATE INDEX IF NOT EXISTS attendance_review_queue ON attendance(status, work_date)");
  const uploadsTable = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'uploads'").get();
  if (!uploadsTable.sql.includes("'attendance'")) {
    db.exec("PRAGMA foreign_keys = OFF");
    db.exec("BEGIN");
    try {
      db.exec(`
        CREATE TABLE uploads_new (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          category TEXT NOT NULL CHECK (category IN (
            'report', 'absence', 'document', 'media', 'profile-photo', 'resume', 'cor',
            'medical-certificate', 'employee-id', 'designation-letter', 'memo', 'other-authorization',
            'attendance'
          )),
          original_name TEXT NOT NULL,
          storage_name TEXT NOT NULL UNIQUE,
          mime_type TEXT NOT NULL,
          size INTEGER NOT NULL,
          caption TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL
        );
        INSERT INTO uploads_new (id, user_id, category, original_name, storage_name, mime_type, size, caption, created_at)
        SELECT id, user_id, category, original_name, storage_name, mime_type, size, caption, created_at FROM uploads;
        DROP TABLE uploads;
        ALTER TABLE uploads_new RENAME TO uploads;
        CREATE INDEX IF NOT EXISTS uploads_by_user_date ON uploads(user_id, created_at);
      `);
      db.exec("COMMIT");
    } catch (error) {
      if (db.isTransaction) db.exec("ROLLBACK");
      throw error;
    } finally {
      db.exec("PRAGMA foreign_keys = ON");
    }
  }
  db.exec(`
    UPDATE attendance
    SET started_at = work_date || 'T' || time_in || ':00'
    WHERE started_at IS NULL;
    UPDATE attendance
    SET ended_at = work_date || 'T' || time_out || ':00'
    WHERE ended_at IS NULL AND time_out IS NOT NULL;
  `);
  return db;
}

function nowIso() {
  return new Date().toISOString();
}

function localDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: process.env.APP_TIMEZONE || "Asia/Manila" }).format(date);
}

function sendError(res, status, message) {
  return res.status(status).json({ error: message });
}

function requiredText(value, label, maxLength = 500) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > maxLength) {
    const error = new Error(`${label} is required and must be at most ${maxLength} characters.`);
    error.status = 400;
    throw error;
  }
  return value.trim();
}

function optionalText(value, label, maxLength = 2000) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string" || value.trim().length > maxLength) {
    const error = new Error(`${label} must be at most ${maxLength} characters.`);
    error.status = 400;
    throw error;
  }
  return value.trim();
}

function validDate(value, label) {
  const date = requiredText(value, label, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date) {
    const error = new Error(`${label} must be a valid YYYY-MM-DD date.`);
    error.status = 400;
    throw error;
  }
  return date;
}

function validTime(value, label) {
  const time = requiredText(value, label, 5);
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    const error = new Error(`${label} must be a valid 24-hour HH:MM time.`);
    error.status = 400;
    throw error;
  }
  return time;
}

async function passwordHash(password, salt) {
  const derived = await scrypt(password, salt, 64, HASH_OPTIONS);
  return derived.toString("hex");
}

function normalizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.full_name,
    email: row.email,
    role: row.role,
    status: row.status,
    studentId: row.student_id || "",
    employeeId: row.employee_id || "",
    contactNumber: row.contact_number || "",
    course: row.course,
    position: row.position || "",
    department: row.department,
    company: row.company,
    contractStart: row.contract_start || "",
    contractEnd: row.contract_end || "",
    requiredHours: row.required_hours || 300,
    dailySchedule: row.daily_schedule || "",
    mustChangePassword: Boolean(row.must_change_password)
  };
}

function sessionToken(req) {
  const cookie = req.headers.cookie || "";
  const entry = cookie.split(";").map(value => value.trim()).find(value => value.startsWith(`${SESSION_COOKIE}=`));
  if (!entry) return null;
  const token = entry.slice(SESSION_COOKIE.length + 1);
  return /^[a-f0-9]{64}$/.test(token) ? token : null;
}

function cookieOptions(maxAge) {
  const attributes = [`${SESSION_COOKIE}=`, "Path=/", "HttpOnly", "SameSite=Lax"];
  if (process.env.NODE_ENV === "production") attributes.push("Secure");
  if (maxAge !== null) attributes.push(`Max-Age=${maxAge}`);
  return attributes;
}

function setSessionCookie(res, token) {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const attributes = cookieOptions(maxAge);
  attributes[0] = `${SESSION_COOKIE}=${token}`;
  res.setHeader("Set-Cookie", attributes.join("; "));
}

function clearSessionCookie(res) {
  const attributes = cookieOptions(0);
  attributes[0] = `${SESSION_COOKIE}=`;
  res.setHeader("Set-Cookie", attributes.join("; "));
}

function cleanFilename(filename) {
  const normalized = String(filename).replace(/\\/g, "/");
  const basename = path.posix.basename(normalized).replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return (basename || "upload").slice(0, 180);
}

function allowedMimeForCategory(category, mimeType) {
  const imageOrPdf = mimeType === "application/pdf" || mimeType.startsWith("image/");
  if (category === "profile-photo") return ["image/jpeg", "image/png", "image/webp"].includes(mimeType);
  if (category === "attendance") return ["image/jpeg", "image/png", "image/webp"].includes(mimeType);
  if (["report", "absence", "document", "profile-photo", "resume", "cor", "medical-certificate",
    "employee-id", "designation-letter", "memo", "other-authorization"].includes(category)) {
    return imageOrPdf && ALLOWED_MIME_TYPES.has(mimeType);
  }
  if (category === "media") return ALLOWED_MIME_TYPES.has(mimeType) && (mimeType.startsWith("image/") || mimeType.startsWith("video/"));
  return false;
}

async function hasValidSignature(file) {
  const handle = await fs.promises.open(file.path, "r");
  try {
    const header = Buffer.alloc(16);
    const { bytesRead } = await handle.read(header, 0, header.length, 0);
    const bytes = header.subarray(0, bytesRead);
    switch (file.mimetype) {
      case "application/pdf":
        return bytes.subarray(0, 5).toString("ascii") === "%PDF-";
      case "image/jpeg":
        return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      case "image/png":
        return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      case "image/webp":
        return bytes.length >= 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
      case "video/mp4":
        return bytes.length >= 8 && bytes.subarray(4, 8).toString("ascii") === "ftyp";
      case "video/webm":
        return bytes.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]));
      default:
        return false;
    }
  } finally {
    await handle.close();
  }
}

function isUniqueConstraint(error) {
  return error.code === "SQLITE_CONSTRAINT_UNIQUE" || /UNIQUE constraint failed/i.test(error.message || "");
}

function createApp(options = {}) {
  const db = options.db || createDatabase(options.dbPath);
  const demoContractStart = localDate(new Date(Date.now() - 365 * 24 * 60 * 60 * 1000));
  const demoContractEnd = localDate(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000));
  const insertDemoAccount = db.prepare(`
    INSERT OR IGNORE INTO users (id, full_name, email, password_hash, password_salt, role, status,
                                 student_id, employee_id, course, position, department, supervisor_id,
                                 contract_start, contract_end, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const account of DEMO_ACCOUNTS) {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(account.password, salt, 64, HASH_OPTIONS).toString("hex");
    insertDemoAccount.run(
      account.id, account.name, account.email, hash, salt, account.role,
      account.studentId || null, account.employeeId || null, account.course || "",
      account.position || "", account.department || "",
      account.id === "demo-student" ? "demo-instructor" : null,
      account.id === "demo-student" ? demoContractStart : null,
      account.id === "demo-student" ? demoContractEnd : null,
      nowIso()
    );
  }
  db.prepare(`
    UPDATE users SET contract_start = COALESCE(contract_start, ?), contract_end = COALESCE(contract_end, ?)
    WHERE id = 'demo-student'
  `).run(demoContractStart, demoContractEnd);
  const uploadDir = options.uploadDir || process.env.UPLOAD_DIR || path.join(__dirname, "data", "uploads");
  const publicDir = options.publicDir || __dirname;
  fs.mkdirSync(uploadDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDir),
    filename: (_req, file, callback) => callback(null, `${crypto.randomUUID()}${MIME_EXTENSIONS[file.mimetype] || ".bin"}`)
  });
  const uploadMiddleware = multer({
    storage,
    limits: { fileSize: 20 * 1024 * 1024, files: 10, fields: 16, fieldSize: 4096 },
    fileFilter: (_req, file, callback) => {
      if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        const error = new Error("Unsupported file type. Use PDF, JPEG, PNG, WebP, MP4, or WebM.");
        error.status = 415;
        callback(error);
        return;
      }
      callback(null, true);
    }
  });
  const registrationUpload = uploadMiddleware.fields([
    { name: "profilePhoto", maxCount: 1 },
    { name: "resume", maxCount: 1 },
    { name: "cor", maxCount: 1 },
    { name: "medicalCertificate", maxCount: 1 },
    { name: "employeeIdDocument", maxCount: 1 },
    { name: "designationLetter", maxCount: 1 },
    { name: "memo", maxCount: 1 },
    { name: "otherAuthorization", maxCount: 5 }
  ]);
  const diskFiles = uploadMiddleware.array("files", 5);

  const app = express();
  app.disable("x-powered-by");
  if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "same-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    res.setHeader("Content-Security-Policy", "default-src 'self'; img-src 'self' blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'");
    next();
  });
  app.use(express.json({ limit: "256kb" }));
  app.get(["/", "/index.html"], (_req, res) => res.sendFile(path.join(publicDir, "index.html")));
  app.use("/assets", express.static(path.join(publicDir, "assets"), { dotfiles: "deny", index: false, maxAge: "1h" }));

  app.use("/api", (req, res, next) => {
    if (!["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) return next();
    const origin = req.get("origin");
    if (origin && origin !== `${req.protocol}://${req.get("host")}`) {
      return sendError(res, 403, "Cross-origin requests are not allowed.");
    }
    return next();
  });

  const authAttempts = new Map();
  function authRateLimit(req, res, next) {
    const key = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const existing = authAttempts.get(key);
    if (!existing || existing.resetAt <= now) {
      authAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
      return next();
    }
    existing.count += 1;
    if (existing.count > 30) {
      res.setHeader("Retry-After", String(Math.ceil((existing.resetAt - now) / 1000)));
      return sendError(res, 429, "Too many requests. Try again later.");
    }
    return next();
  }

  function authenticate(req, res, next) {
    const token = sessionToken(req);
    if (!token) return sendError(res, 401, "Please sign in to continue.");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const session = db.prepare(`
      SELECT users.id, users.full_name, users.email, users.role, users.status,
             users.student_id, users.employee_id, users.contact_number, users.course,
             users.position, users.department, users.company, users.contract_start,
             users.contract_end, users.required_hours, users.daily_schedule, users.must_change_password
      FROM sessions JOIN users ON users.id = sessions.user_id
      WHERE sessions.token_hash = ? AND sessions.expires_at > ?
    `).get(tokenHash, Date.now());
    if (!session || session.status !== "active") return sendError(res, 401, "Your session has expired. Please sign in again.");
    req.user = normalizeUser(session);
    if (req.user.mustChangePassword &&
        !(req.method === "POST" && req.path === "/auth/change-password")) {
      return sendError(res, 403, "Set a new password before continuing.");
    }
    return next();
  }

  function allowRole(...roles) {
    return (req, res, next) => {
      if (!roles.includes(req.user.role)) return sendError(res, 403, "You do not have permission to perform this action.");
      return next();
    };
  }

  async function createSession(user, res) {
    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
      .run(tokenHash, user.id, expiresAt);
    db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());
    setSessionCookie(res, token);
  }

  const api = express.Router();

  api.get("/session", (req, res) => {
    const token = sessionToken(req);
    if (!token) return res.json({ user: null });
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const row = db.prepare(`
      SELECT users.id, users.full_name, users.email, users.role, users.status,
             users.student_id, users.employee_id, users.contact_number, users.course,
             users.position, users.department, users.company, users.contract_start,
             users.contract_end, users.required_hours, users.daily_schedule, users.must_change_password
      FROM sessions JOIN users ON users.id = sessions.user_id
      WHERE sessions.token_hash = ? AND sessions.expires_at > ?
    `).get(tokenHash, Date.now());
    if (!row || row.status !== "active") {
      clearSessionCookie(res);
      return res.json({ user: null });
    }
    return res.json({ user: normalizeUser(row) });
  });

  api.post("/auth/register", authRateLimit, (req, res, next) => {
    registrationUpload(req, res, error => {
      if (error) return next(error);
      res.on("finish", () => {
        if (res.statusCode >= 400) {
          for (const files of Object.values(req.files || {})) {
            for (const file of files) fs.rmSync(file.path, { force: true });
          }
        }
      });
      next();
    });
  }, async (req, res, next) => {
    try {
      const name = requiredText(req.body.name, "Full name", 100);
      const email = requiredText(req.body.email, "Email address", 254).toLowerCase();
      const role = req.body.role;
      const password = requiredText(req.body.password, "Password", 128);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendError(res, 400, "Enter a valid email address.");
      if (password.length < PASSWORD_MIN_LENGTH) return sendError(res, 400, `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`);
      if (!["student", "supervisor"].includes(role)) return sendError(res, 400, "Choose a valid account type.");
      const studentId = role === "student" ? requiredText(req.body.studentId, "Student ID", 40).toUpperCase() : "";
      const employeeId = role === "supervisor" ? requiredText(req.body.employeeId, "Employee ID", 40).toUpperCase() : "";
      const course = role === "student" ? requiredText(req.body.course, "Course", 100) : "";
      const position = role === "supervisor" ? requiredText(req.body.position, "Position", 120) : "";
      const department = role === "supervisor" ? requiredText(req.body.department, "Department", 120) : "";
      const company = role === "student" ? optionalText(req.body.company, "Company", 160) : "";
      const contactNumber = optionalText(req.body.contactNumber, "Contact number", 40);
      const contractStart = role === "student" && req.body.contractStart ? validDate(req.body.contractStart, "Contract start") : null;
      const contractEnd = role === "student" && req.body.contractEnd ? validDate(req.body.contractEnd, "Contract end") : null;
      if (contractStart && contractEnd && contractEnd < contractStart) return sendError(res, 400, "Contract end must be after the start date.");
      const requiredHours = role === "student" && req.body.requiredHours ? Number(req.body.requiredHours) : 300;
      if (!Number.isInteger(requiredHours) || requiredHours < 1 || requiredHours > 10000) {
        return sendError(res, 400, "Required OJT hours must be between 1 and 10,000.");
      }
      const dailySchedule = role === "student" ? optionalText(req.body.dailySchedule, "Daily schedule", 160) : "";
      const filesByField = req.files || {};
      if (role === "supervisor" && (!filesByField.employeeIdDocument?.length || !filesByField.designationLetter?.length)) {
        return sendError(res, 400, "Coordinator registration requires an employee ID and official designation letter.");
      }
      const categoryByField = {
        profilePhoto: "profile-photo",
        resume: "resume",
        cor: "cor",
        medicalCertificate: "medical-certificate",
        employeeIdDocument: "employee-id",
        designationLetter: "designation-letter",
        memo: "memo",
        otherAuthorization: "other-authorization"
      };
      for (const [fieldName, category] of Object.entries(categoryByField)) {
        for (const file of filesByField[fieldName] || []) {
          if (!allowedMimeForCategory(category, file.mimetype)) {
            return sendError(res, 415, `${category} must be a PDF or image.`);
          }
          if (!await hasValidSignature(file)) {
            return sendError(res, 415, `The file selected for ${category} is not a valid ${file.mimetype} file.`);
          }
        }
      }
      const salt = crypto.randomBytes(16).toString("hex");
      const hash = await passwordHash(password, salt);
      const id = crypto.randomUUID();
      const status = role === "supervisor" ? "pending" : "active";
      db.exec("BEGIN");
      db.prepare(`
        INSERT INTO users (id, full_name, email, password_hash, password_salt, role, status,
                           student_id, employee_id, contact_number, course, position, department, company,
                           contract_start, contract_end, required_hours, daily_schedule, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, name, email, hash, salt, role, status, studentId || null, employeeId || null, contactNumber,
        course, position, department, company, contractStart, contractEnd, requiredHours, dailySchedule, nowIso());
      const insertUpload = db.prepare(`
        INSERT INTO uploads (id, user_id, category, original_name, storage_name, mime_type, size, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      for (const [fieldName, category] of Object.entries(categoryByField)) {
        for (const file of filesByField[fieldName] || []) {
          insertUpload.run(crypto.randomUUID(), id, category, cleanFilename(file.originalname), file.filename, file.mimetype, file.size, nowIso());
        }
      }
      db.exec("COMMIT");
      if (status === "pending") {
        return res.status(202).json({ status, message: "Your coordinator account is awaiting authorization review." });
      }
      const user = normalizeUser(db.prepare("SELECT * FROM users WHERE id = ?").get(id));
      await createSession(user, res);
      return res.status(201).json({ user });
    } catch (error) {
      if (db.isTransaction) db.exec("ROLLBACK");
      for (const files of Object.values(req.files || {})) {
        for (const file of files) fs.rmSync(file.path, { force: true });
      }
      if (isUniqueConstraint(error)) return sendError(res, 409, "That email or ID is already registered.");
      return next(error);
    }
  });

  api.post("/auth/password-reset-requests", authRateLimit, (req, res, next) => {
    try {
      const email = requiredText(req.body.email, "Email address", 254).toLowerCase();
      const studentId = requiredText(req.body.studentId, "Student ID", 40).toLowerCase();
      const student = db.prepare(`
        SELECT id, supervisor_id FROM users
        WHERE role = 'student' AND lower(email) = ? AND lower(student_id) = ?
          AND supervisor_id IS NOT NULL AND status = 'active'
      `).get(email, studentId);
      if (student && !db.prepare(`
        SELECT id FROM password_reset_requests
        WHERE student_id = ? AND status = 'Pending'
      `).get(student.id)) {
        db.prepare(`
          INSERT INTO password_reset_requests (id, student_id, supervisor_id, created_at)
          VALUES (?, ?, ?, ?)
        `).run(crypto.randomUUID(), student.id, student.supervisor_id, nowIso());
      }
      return res.status(202).json({
        message: "If the details match an assigned student account, a reset request has been sent to its instructor."
      });
    } catch (error) {
      return next(error);
    }
  });

  api.post("/auth/login", authRateLimit, async (req, res, next) => {
    try {
      const identifier = requiredText(req.body.identifier, "Email or ID", 254).toLowerCase();
      const password = requiredText(req.body.password, "Password", 128);
      const role = req.body.role;
      if (!["student", "supervisor"].includes(role)) return sendError(res, 400, "Choose a valid account type.");
      const user = db.prepare(`
        SELECT * FROM users
        WHERE role = ? AND (lower(email) = ? OR lower(student_id) = ? OR lower(employee_id) = ?)
      `).get(role, identifier, identifier, identifier);
      if (!user) {
        await passwordHash(password, "5f35b50daed2f9c886ae664914af4bd5");
        return sendError(res, 401, "Email/ID or password is incorrect.");
      }
      const actual = Buffer.from(await passwordHash(password, user.password_salt), "hex");
      const expected = Buffer.from(user.password_hash, "hex");
      if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
        return sendError(res, 401, "Email/ID or password is incorrect.");
      }
      if (user.status !== "active") return sendError(res, 403, "Your coordinator account is pending authorization review.");
      const safeUser = normalizeUser(user);
      await createSession(safeUser, res);
      return res.json({ user: safeUser });
    } catch (error) {
      return next(error);
    }
  });

  api.post("/auth/logout", (req, res) => {
    const token = sessionToken(req);
    if (token) {
      const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
      db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
    }
    clearSessionCookie(res);
    return res.status(204).end();
  });

  api.get("/bootstrap", authenticate, (req, res) => {
    const user = req.user;
    const attendanceRows = db.prepare(`
      SELECT id, work_date, time_in, time_out, hours, note, status,
             time_in_upload_id, time_out_upload_id
      FROM attendance WHERE user_id = ? ORDER BY work_date DESC
    `).all(user.id);
    const reportRows = db.prepare(`
      SELECT reports.id, reports.report_date, reports.tasks, reports.skills, reports.reflection,
             reports.upload_id, reports.status, reports.created_at, uploads.original_name
      FROM reports LEFT JOIN uploads ON uploads.id = reports.upload_id
      WHERE reports.user_id = ? ORDER BY reports.created_at DESC
    `).all(user.id);
    const absenceRows = db.prepare(`
      SELECT absences.id, absences.absence_date, absences.reason, absences.remarks, absences.upload_id,
             absences.status, absences.supervisor_remarks, absences.created_at, uploads.original_name
      FROM absences LEFT JOIN uploads ON uploads.id = absences.upload_id
      WHERE absences.user_id = ? ORDER BY absences.created_at DESC
    `).all(user.id);
    const uploads = db.prepare(`
      SELECT id, category, original_name, mime_type, size, caption, created_at
      FROM uploads WHERE user_id = ? ORDER BY created_at DESC
    `).all(user.id);
    const announcements = user.role === "supervisor"
      ? db.prepare("SELECT id, message, created_at FROM announcements WHERE supervisor_id = ? ORDER BY created_at DESC LIMIT 50").all(user.id)
      : db.prepare(`
          SELECT id, message, created_at FROM announcements
          WHERE supervisor_id = (SELECT supervisor_id FROM users WHERE id = ?)
          ORDER BY created_at DESC LIMIT 50
        `).all(user.id);
    const openShift = db.prepare(`
      SELECT time_in FROM attendance WHERE user_id = ? AND work_date = ? AND time_out IS NULL
    `).get(user.id, localDate());

    const result = {
      user,
      clockIn: openShift ? openShift.time_in : null,
      attendance: attendanceRows.map(row => ({
        id: row.id, date: row.work_date, in: row.time_in, out: row.time_out, hours: row.hours, note: row.note,
        status: row.status, timeInUploadId: row.time_in_upload_id, timeOutUploadId: row.time_out_upload_id
      })),
      reports: reportRows.map(row => ({
        id: row.id, date: row.report_date, task: row.tasks, skills: row.skills, reflection: row.reflection,
        uploadId: row.upload_id, uploadName: row.original_name, status: row.status
      })),
      absences: absenceRows.map(row => ({
        id: row.id, date: row.absence_date, reason: row.reason, remarks: row.remarks,
        uploadId: row.upload_id, uploadName: row.original_name, status: row.status, supervisorRemarks: row.supervisor_remarks
      })),
      uploads: uploads.map(row => ({
        id: row.id, category: row.category, name: row.original_name, mimeType: row.mime_type,
        size: row.size, caption: row.caption, createdAt: row.created_at
      })),
      announcements: announcements.map(row => ({ id: row.id, message: row.message, createdAt: row.created_at }))
    };

    if (user.role === "supervisor") {
      result.students = db.prepare(`
        SELECT id, full_name AS name, student_id AS studentId, course, company,
               supervisor_id AS supervisorId,
               ROUND(COALESCE((SELECT SUM(hours) FROM attendance WHERE user_id = users.id AND status = 'Approved'), 0), 2) AS hours,
               CASE WHEN EXISTS (
                 SELECT 1 FROM attendance WHERE user_id = users.id AND work_date = ? AND time_out IS NULL
               ) THEN 'On shift'
               WHEN EXISTS (
                 SELECT 1 FROM attendance WHERE user_id = users.id AND work_date = ? AND time_out IS NOT NULL
               ) THEN 'Completed today'
               ELSE 'Not clocked in' END AS status
        FROM users WHERE role = 'student' AND (supervisor_id = ? OR supervisor_id IS NULL)
        ORDER BY full_name
      `).all(localDate(), localDate(), user.id);
      result.reviews = [
        ...db.prepare(`
          SELECT attendance.id, 'attendance' AS type, users.full_name AS student,
                 attendance.work_date || ' · Time in ' || attendance.time_in ||
                   CASE WHEN attendance.time_out IS NULL THEN '' ELSE ' · Time out ' || attendance.time_out END AS detail,
                 attendance.status AS reviewStatus, attendance.work_date AS created_at,
                 attendance.time_in_upload_id AS timeInUploadId,
                 attendance.time_out_upload_id AS timeOutUploadId
          FROM attendance JOIN users ON users.id = attendance.user_id
          WHERE users.supervisor_id = ? AND attendance.status = 'Pending'
        `).all(user.id),
        ...db.prepare(`
          SELECT reports.id, 'report' AS type, users.full_name AS student, reports.tasks AS detail,
                 reports.status AS reviewStatus, reports.created_at
          FROM reports JOIN users ON users.id = reports.user_id
          WHERE users.supervisor_id = ? AND reports.status = 'Pending review'
        `).all(user.id),
        ...db.prepare(`
          SELECT absences.id, 'absence' AS type, users.full_name AS student,
                 absences.reason || ' — ' || absences.remarks AS detail,
                 absences.status AS reviewStatus, absences.created_at
          FROM absences JOIN users ON users.id = absences.user_id
          WHERE users.supervisor_id = ? AND absences.status = 'Pending'
        `).all(user.id)
      ].map(row => ({
        id: row.id, type: row.type, student: row.student, detail: row.detail, status: row.reviewStatus,
        timeInUploadId: row.timeInUploadId || null, timeOutUploadId: row.timeOutUploadId || null
      }));
      result.studentReports = db.prepare(`
        SELECT reports.id, reports.report_date AS date, reports.tasks AS task, reports.skills,
               reports.reflection, reports.status, reports.upload_id AS uploadId,
               users.id AS studentIdInternal, users.full_name AS student, users.student_id AS studentId,
               users.course
        FROM reports JOIN users ON users.id = reports.user_id
        WHERE users.supervisor_id = ?
        ORDER BY reports.report_date DESC, reports.created_at DESC
      `).all(user.id);
      result.passwordResetRequests = db.prepare(`
        SELECT requests.id, requests.status, requests.created_at AS createdAt,
               users.id AS studentInternalId, users.full_name AS student,
               users.student_id AS studentId, users.course, users.email, users.contact_number AS contactNumber
        FROM password_reset_requests AS requests
        JOIN users ON users.id = requests.student_id
        WHERE requests.supervisor_id = ? AND users.supervisor_id = ?
        ORDER BY requests.created_at DESC
        LIMIT 50
      `).all(user.id, user.id);
      result.pendingSupervisors = db.prepare(`
        SELECT id, full_name AS name, email, employee_id AS employeeId, department
        FROM users WHERE role = 'supervisor' AND status = 'pending' ORDER BY created_at
      `).all();
    }
    return res.json(result);
  });

  api.patch("/profile", authenticate, async (req, res, next) => {
    try {
<<<<<<< HEAD
      if (READ_ONLY_DEMO_ACCOUNT_IDS.has(req.user.id)) return sendError(res, 403, "Demo account profiles cannot be changed.");
=======
<<<<<<< HEAD
      if (READ_ONLY_DEMO_ACCOUNT_IDS.has(req.user.id)) return sendError(res, 403, "Demo account profiles cannot be changed.");
=======
      if (DEMO_ACCOUNT_IDS.has(req.user.id)) return sendError(res, 403, "Demo account profiles cannot be changed.");
>>>>>>> db70b450db2de9df5961e175f74d76aa782ce837
>>>>>>> 0e6dd867fc14e96e56ccf0cd79502e17ca2726b7
      const name = requiredText(req.body.name, "Full name", 100);
      const email = requiredText(req.body.email, "Email address", 254).toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendError(res, 400, "Enter a valid email address.");
      const course = optionalText(req.body.course, "Course", 100);
      const department = optionalText(req.body.department, "Department", 120);
      const company = optionalText(req.body.company, "Company", 160);
      const position = optionalText(req.body.position, "Position", 120);
      const contactNumber = optionalText(req.body.contactNumber, "Contact number", 40);
      const contractStart = req.body.contractStart ? validDate(req.body.contractStart, "Contract start") : null;
      const contractEnd = req.body.contractEnd ? validDate(req.body.contractEnd, "Contract end") : null;
      if (contractStart && contractEnd && contractEnd < contractStart) return sendError(res, 400, "Contract end must be after the start date.");
      const requiredHours = req.body.requiredHours === undefined ? req.user.requiredHours : Number(req.body.requiredHours);
      if (!Number.isInteger(requiredHours) || requiredHours < 1 || requiredHours > 10000) {
        return sendError(res, 400, "Required OJT hours must be between 1 and 10,000.");
      }
      const dailySchedule = optionalText(req.body.dailySchedule, "Daily schedule", 160);
      db.prepare(`
        UPDATE users SET full_name = ?, email = ?, course = ?, department = ?, company = ?,
          position = ?, contact_number = ?, contract_start = ?, contract_end = ?, required_hours = ?, daily_schedule = ?
        WHERE id = ?
      `).run(name, email, course, department, company, position, contactNumber, contractStart, contractEnd,
        requiredHours, dailySchedule, req.user.id);
      const updated = normalizeUser(db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id));
      return res.json({ user: updated });
    } catch (error) {
      if (isUniqueConstraint(error)) return sendError(res, 409, "That email address is already registered.");
      return next(error);
    }
  });

  api.post("/auth/change-password", authenticate, async (req, res, next) => {
    try {
<<<<<<< HEAD
      if (READ_ONLY_DEMO_ACCOUNT_IDS.has(req.user.id) && !req.user.mustChangePassword) {
        return sendError(res, 403, "Demo account passwords cannot be changed.");
      }
=======
<<<<<<< HEAD
      if (READ_ONLY_DEMO_ACCOUNT_IDS.has(req.user.id) && !req.user.mustChangePassword) {
        return sendError(res, 403, "Demo account passwords cannot be changed.");
      }
=======
      if (DEMO_ACCOUNT_IDS.has(req.user.id)) return sendError(res, 403, "Demo account passwords cannot be changed.");
>>>>>>> db70b450db2de9df5961e175f74d76aa782ce837
>>>>>>> 0e6dd867fc14e96e56ccf0cd79502e17ca2726b7
      const currentPassword = requiredText(req.body.currentPassword, "Current password", 128);
      const newPassword = requiredText(req.body.newPassword, "New password", 128);
      if (newPassword.length < PASSWORD_MIN_LENGTH) return sendError(res, 400, `New password must be at least ${PASSWORD_MIN_LENGTH} characters.`);
      const user = db.prepare("SELECT password_hash, password_salt FROM users WHERE id = ?").get(req.user.id);
      const actual = Buffer.from(await passwordHash(currentPassword, user.password_salt), "hex");
      const expected = Buffer.from(user.password_hash, "hex");
      if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) {
        return sendError(res, 400, "Current password is incorrect.");
      }
      const salt = crypto.randomBytes(16).toString("hex");
      const hash = await passwordHash(newPassword, salt);
      db.prepare("UPDATE users SET password_hash = ?, password_salt = ?, must_change_password = 0 WHERE id = ?")
        .run(hash, salt, req.user.id);
      db.prepare("DELETE FROM sessions WHERE user_id = ?").run(req.user.id);
      clearSessionCookie(res);
      return res.json({ message: "Password updated. Sign in again with your new password." });
    } catch (error) {
      return next(error);
    }
  });

  const attendanceUpload = uploadMiddleware.single("photo");
  const cleanupRejectedAttendancePhoto = (req, res, next) => {
    res.on("finish", () => {
      if (res.statusCode >= 400 && req.file) fs.rmSync(req.file.path, { force: true });
    });
    next();
  };
  const submitAttendance = type => async (req, res, next) => {
    try {
      if (req.body.confirmed !== "true") return sendError(res, 400, "Confirm that the attendance details are accurate.");
      const date = validDate(req.body.date, "Attendance date");
      const time = validTime(req.body.time, "Attendance time");
      if (!req.user.contractStart || !req.user.contractEnd) {
        return sendError(res, 400, "Set both contract dates in your profile before submitting attendance.");
      }
      if (date < req.user.contractStart || date > req.user.contractEnd) {
        return sendError(res, 400, "Attendance date must fall within your contract dates.");
      }
      if (date > localDate()) return sendError(res, 400, "Attendance cannot be submitted for a future date.");
      if (!req.file) return sendError(res, 400, "A photo is required for every attendance submission.");
      if (!allowedMimeForCategory("attendance", req.file.mimetype) || !await hasValidSignature(req.file)) {
        return sendError(res, 415, "Choose a valid JPEG, PNG, or WebP photo.");
      }

      const timeMinutes = value => {
        const [hours, minutes] = value.split(":").map(Number);
        return hours * 60 + minutes;
      };
      const submittedAt = nowIso();
      db.exec("BEGIN");
      let id;
      const uploadId = crypto.randomUUID();
      db.prepare(`
        INSERT INTO uploads (id, user_id, category, original_name, storage_name, mime_type, size, created_at)
        VALUES (?, ?, 'attendance', ?, ?, ?, ?, ?)
      `).run(uploadId, req.user.id, cleanFilename(req.file.originalname), req.file.filename,
        req.file.mimetype, req.file.size, submittedAt);

      if (type === "time-in") {
        id = crypto.randomUUID();
        db.prepare(`
          INSERT INTO attendance (id, user_id, work_date, time_in, started_at, time_in_upload_id, status)
          VALUES (?, ?, ?, ?, ?, ?, 'Pending')
        `).run(id, req.user.id, date, time, `${date}T${time}:00`, uploadId);
      } else {
        const row = db.prepare(`
          SELECT id, time_in FROM attendance
          WHERE user_id = ? AND work_date = ? AND time_out IS NULL
        `).get(req.user.id, date);
        if (!row) {
          db.exec("ROLLBACK");
          return sendError(res, 409, "Submit time in for this date before submitting time out.");
        }
        if (timeMinutes(time) <= timeMinutes(row.time_in)) {
          db.exec("ROLLBACK");
          return sendError(res, 400, "Time out must be later than time in on the selected date.");
        }
        id = row.id;
        const hours = Number(((timeMinutes(time) - timeMinutes(row.time_in)) / 60).toFixed(2));
        const note = hours > 8 ? "Overtime" : "On time";
        db.prepare(`
          UPDATE attendance SET time_out = ?, ended_at = ?, hours = ?, note = ?,
            time_out_upload_id = ?, status = 'Pending', reviewer_id = NULL, reviewed_at = NULL
          WHERE id = ?
        `).run(time, `${date}T${time}:00`, hours, note, uploadId, id);
      }
      db.exec("COMMIT");
      return res.status(201).json({ id, date, time, type, status: "Pending" });
    } catch (error) {
      if (db.isTransaction) db.exec("ROLLBACK");
      if (isUniqueConstraint(error)) return sendError(res, 409, "Attendance has already been submitted for this date.");
      return next(error);
    }
  };
  api.post("/attendance/time-in", authenticate, allowRole("student"), attendanceUpload,
    cleanupRejectedAttendancePhoto, submitAttendance("time-in"));
  api.post("/attendance/time-out", authenticate, allowRole("student"), attendanceUpload,
    cleanupRejectedAttendancePhoto, submitAttendance("time-out"));

  api.post("/reports", authenticate, allowRole("student"), (req, res, next) => {
    try {
      const date = validDate(req.body.date, "Report date");
      const tasks = requiredText(req.body.task, "Tasks performed", 3000);
      const skills = optionalText(req.body.skills, "Skills learned", 2000);
      const reflection = optionalText(req.body.reflection, "Reflection", 3000);
      const uploadId = req.body.uploadId ? requiredText(req.body.uploadId, "Upload ID", 36) : null;
      if (uploadId && !db.prepare("SELECT id FROM uploads WHERE id = ? AND user_id = ? AND category = 'report'").get(uploadId, req.user.id)) {
        return sendError(res, 400, "The selected report attachment was not found.");
      }
      const id = crypto.randomUUID();
      db.prepare(`
        INSERT INTO reports (id, user_id, report_date, tasks, skills, reflection, upload_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, req.user.id, date, tasks, skills, reflection, uploadId, nowIso());
      return res.status(201).json({ id, date, task: tasks, status: "Pending review" });
    } catch (error) {
      return next(error);
    }
  });

  api.post("/absences", authenticate, allowRole("student"), (req, res, next) => {
    try {
      const date = validDate(req.body.date, "Absence date");
      const reason = requiredText(req.body.reason, "Absence reason", 100);
      const remarks = optionalText(req.body.remarks, "Remarks", 3000);
      const uploadId = req.body.uploadId ? requiredText(req.body.uploadId, "Upload ID", 36) : null;
      if (uploadId && !db.prepare("SELECT id FROM uploads WHERE id = ? AND user_id = ? AND category = 'absence'").get(uploadId, req.user.id)) {
        return sendError(res, 400, "The selected absence attachment was not found.");
      }
      const id = crypto.randomUUID();
      db.prepare(`
        INSERT INTO absences (id, user_id, absence_date, reason, remarks, upload_id, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(id, req.user.id, date, reason, remarks, uploadId, nowIso());
      return res.status(201).json({ id, date, reason, status: "Pending" });
    } catch (error) {
      return next(error);
    }
  });

  api.post("/announcements", authenticate, allowRole("supervisor"), (req, res, next) => {
    try {
      const message = requiredText(req.body.message, "Announcement", 3000);
      const id = crypto.randomUUID();
      db.prepare("INSERT INTO announcements (id, supervisor_id, message, created_at) VALUES (?, ?, ?, ?)")
        .run(id, req.user.id, message, nowIso());
      return res.status(201).json({ id, message, createdAt: nowIso() });
    } catch (error) {
      return next(error);
    }
  });

  api.patch("/password-reset-requests/:id", authenticate, allowRole("supervisor"), async (req, res, next) => {
    try {
      const status = req.body.status;
      if (!["Approved", "Denied"].includes(status)) return sendError(res, 400, "Choose approve or deny.");
      const request = db.prepare(`
        SELECT requests.id, requests.student_id AS studentId
        FROM password_reset_requests AS requests
        JOIN users ON users.id = requests.student_id
        WHERE requests.id = ? AND requests.supervisor_id = ?
          AND users.supervisor_id = ? AND requests.status = 'Pending'
      `).get(req.params.id, req.user.id, req.user.id);
      if (!request) return sendError(res, 404, "Pending password request not found for your assigned students.");

      if (status === "Denied") {
        db.prepare(`
          UPDATE password_reset_requests SET status = 'Denied', decided_at = ?
          WHERE id = ? AND supervisor_id = ? AND status = 'Pending'
        `).run(nowIso(), request.id, req.user.id);
        return res.json({ id: request.id, status });
      }

      const newPassword = requiredText(req.body.newPassword, "Temporary password", 128);
      if (newPassword.length < PASSWORD_MIN_LENGTH) {
        return sendError(res, 400, `Temporary password must be at least ${PASSWORD_MIN_LENGTH} characters.`);
      }
      const salt = crypto.randomBytes(16).toString("hex");
      const hash = await passwordHash(newPassword, salt);
      db.exec("BEGIN");
      const currentRequest = db.prepare(`
        SELECT requests.student_id AS studentId
        FROM password_reset_requests AS requests
        JOIN users ON users.id = requests.student_id
        WHERE requests.id = ? AND requests.supervisor_id = ?
          AND users.supervisor_id = ? AND requests.status = 'Pending'
      `).get(request.id, req.user.id, req.user.id);
      if (!currentRequest) {
        db.exec("ROLLBACK");
        return sendError(res, 404, "Pending password request not found for your assigned students.");
      }
      const userUpdate = db.prepare(`
        UPDATE users SET password_hash = ?, password_salt = ?, must_change_password = 1
        WHERE id = ? AND role = 'student' AND supervisor_id = ?
      `).run(hash, salt, currentRequest.studentId, req.user.id);
      if (!userUpdate.changes) {
        db.exec("ROLLBACK");
        return sendError(res, 404, "Assigned student not found.");
      }
      const requestUpdate = db.prepare(`
        UPDATE password_reset_requests SET status = 'Approved', decided_at = ?
        WHERE id = ? AND supervisor_id = ? AND status = 'Pending'
      `).run(nowIso(), request.id, req.user.id);
      if (!requestUpdate.changes) {
        db.exec("ROLLBACK");
        return sendError(res, 404, "Pending password request is no longer available.");
      }
      db.prepare("DELETE FROM sessions WHERE user_id = ?").run(currentRequest.studentId);
      db.exec("COMMIT");
      return res.json({ id: request.id, status });
    } catch (error) {
      if (db.isTransaction) db.exec("ROLLBACK");
      return next(error);
    }
  });

  api.patch("/reviews/:type/:id", authenticate, allowRole("supervisor"), (req, res) => {
    const { type, id } = req.params;
    const status = req.body.status;
    if (!["report", "absence", "attendance"].includes(type) || !["Approved", "Rejected"].includes(status)) {
      return sendError(res, 400, "Choose a valid review decision.");
    }
    const remarks = optionalText(req.body.remarks, "Supervisor remarks", 2000);
    let result;
    if (type === "report") {
      result = db.prepare(`
        UPDATE reports SET status = ?, reviewer_id = ?, reviewed_at = ?
        WHERE id = ? AND status = 'Pending review'
          AND user_id IN (SELECT id FROM users WHERE supervisor_id = ?)
      `).run(status, req.user.id, nowIso(), id, req.user.id);
    } else if (type === "absence") {
      result = db.prepare(`
        UPDATE absences SET status = ?, supervisor_remarks = ?, reviewer_id = ?, reviewed_at = ?
        WHERE id = ? AND status = 'Pending'
          AND user_id IN (SELECT id FROM users WHERE supervisor_id = ?)
      `).run(status, remarks, req.user.id, nowIso(), id, req.user.id);
    } else {
      result = db.prepare(`
        UPDATE attendance SET status = ?, reviewer_id = ?, reviewed_at = ?
        WHERE id = ? AND status = 'Pending'
          AND user_id IN (SELECT id FROM users WHERE supervisor_id = ?)
      `).run(status, req.user.id, nowIso(), id, req.user.id);
    }
    if (!result.changes) return sendError(res, 404, "Pending submission not found for your assigned students.");
    return res.json({ id, type, status });
  });

  api.post("/students/:id/assign", authenticate, allowRole("supervisor"), (req, res) => {
    const result = db.prepare(`
      UPDATE users SET supervisor_id = ?
      WHERE id = ? AND role = 'student' AND supervisor_id IS NULL
    `).run(req.user.id, req.params.id);
    if (!result.changes) return sendError(res, 404, "Unassigned student not found.");
    return res.json({ id: req.params.id, status: "Assigned" });
  });

  api.get("/students/:id", authenticate, allowRole("supervisor"), (req, res) => {
    const student = db.prepare(`
      SELECT id, full_name AS name, email, student_id AS studentId, course, company,
             contact_number AS contactNumber, contract_start AS contractStart, contract_end AS contractEnd,
             required_hours AS requiredHours, daily_schedule AS dailySchedule
      FROM users WHERE id = ? AND role = 'student' AND supervisor_id = ?
    `).get(req.params.id, req.user.id);
    if (!student) return sendError(res, 404, "Assigned student not found.");
    const attendance = db.prepare(`
      SELECT work_date AS date, time_in AS "in", time_out AS "out", hours, note, status,
             time_in_upload_id AS timeInUploadId, time_out_upload_id AS timeOutUploadId
      FROM attendance WHERE user_id = ? ORDER BY work_date DESC
    `).all(req.params.id);
    const reports = db.prepare(`
      SELECT id, report_date AS date, tasks AS task, skills, reflection, status, upload_id AS uploadId
      FROM reports WHERE user_id = ? ORDER BY created_at DESC
    `).all(req.params.id);
    const absences = db.prepare(`
      SELECT id, absence_date AS date, reason, remarks, status, supervisor_remarks AS supervisorRemarks
      FROM absences WHERE user_id = ? ORDER BY created_at DESC
    `).all(req.params.id);
    const uploads = db.prepare(`
      SELECT id, category, original_name AS name, mime_type AS mimeType, size, created_at AS createdAt
      FROM uploads WHERE user_id = ? ORDER BY created_at DESC
    `).all(req.params.id);
    return res.json({ student, attendance, reports, absences, uploads });
  });

  api.post("/uploads", authenticate, (req, res, next) => {
    diskFiles(req, res, error => {
      if (error) return next(error);
      res.on("finish", () => {
        if (res.statusCode >= 400) {
          for (const file of req.files || []) fs.rmSync(file.path, { force: true });
        }
      });
      next();
    });
  }, async (req, res, next) => {
    try {
      const category = requiredText(req.body.category, "Upload category", 20);
      const allowedUserCategories = ["report", "absence", "document", "media", "profile-photo", "resume", "cor", "medical-certificate"];
      if (!allowedUserCategories.includes(category)) return sendError(res, 400, "Choose a valid document category.");
      if (category !== "media" && req.files?.some(file => file.mimetype.startsWith("video/"))) {
        return sendError(res, 415, "Video files can only be uploaded to the media gallery.");
      }
      const files = req.files || [];
      if (files.length === 0) return sendError(res, 400, "Choose at least one file to upload.");
      const caption = optionalText(req.body.caption, "Caption", 300);
      for (const file of files) {
        const categoryAllowed = category === "media"
          ? allowedMimeForCategory(category, file.mimetype)
          : allowedMimeForCategory(category, file.mimetype) && !file.mimetype.startsWith("video/");
        if (!categoryAllowed) {
          for (const stagedFile of files) fs.rmSync(stagedFile.path, { force: true });
          return sendError(res, 415, "Choose a file type that matches this upload category.");
        }
        if (!await hasValidSignature(file)) {
          for (const stagedFile of files) fs.rmSync(stagedFile.path, { force: true });
          return sendError(res, 415, "The file contents do not match the selected file type.");
        }
      }
      const insert = db.prepare(`
        INSERT INTO uploads (id, user_id, category, original_name, storage_name, mime_type, size, caption, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const saved = [];
      db.exec("BEGIN");
      for (const file of files) {
        const id = crypto.randomUUID();
        insert.run(id, req.user.id, category, cleanFilename(file.originalname), file.filename, file.mimetype, file.size, caption, nowIso());
        saved.push({
          id, category, name: cleanFilename(file.originalname), mimeType: file.mimetype,
          size: file.size, caption, url: `/api/uploads/${id}/content`
        });
      }
      db.exec("COMMIT");
      return res.status(201).json({ uploads: saved });
    } catch (error) {
      if (db.isTransaction) db.exec("ROLLBACK");
      for (const file of req.files || []) fs.rmSync(file.path, { force: true });
      return next(error);
    }
  });

  api.get("/uploads/:id/content", authenticate, (req, res) => {
    const file = db.prepare(`
      SELECT uploads.* FROM uploads
      LEFT JOIN users AS owner ON owner.id = uploads.user_id
      WHERE uploads.id = ? AND (
        uploads.user_id = ? OR (owner.role = 'student' AND owner.supervisor_id = ?)
      )
    `).get(req.params.id, req.user.id, req.user.role === "supervisor" ? req.user.id : "");
    if (!file) return sendError(res, 404, "File not found.");
    const filePath = path.join(uploadDir, file.storage_name);
    if (!fs.existsSync(filePath)) return sendError(res, 404, "Stored file is missing.");
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
    res.setHeader("Content-Disposition", file.mime_type.startsWith("image/") || file.mime_type.startsWith("video/")
      ? "inline"
      : `attachment; filename="${cleanFilename(file.original_name).replace(/["\\]/g, "_")}"`);
    return res.type(file.mime_type).sendFile(filePath);
  });

  api.delete("/uploads/:id", authenticate, (req, res) => {
    const file = db.prepare("SELECT storage_name FROM uploads WHERE id = ? AND user_id = ?")
      .get(req.params.id, req.user.id);
    if (!file) return sendError(res, 404, "File not found.");
    const attendanceEvidence = db.prepare(`
      SELECT 1 FROM attendance
      WHERE time_in_upload_id = ? OR time_out_upload_id = ?
    `).get(req.params.id, req.params.id);
    if (attendanceEvidence) return sendError(res, 409, "Attendance photos are part of saved attendance records and cannot be removed.");
    db.prepare("DELETE FROM uploads WHERE id = ?").run(req.params.id);
    const filePath = path.join(uploadDir, file.storage_name);
    fs.rm(filePath, error => {
      if (error && error.code !== "ENOENT") (options.logger || console).error("Failed to remove uploaded file:", error.message);
    });
    return res.status(204).end();
  });

  app.use("/api", api);
  app.use("/api", (_req, res) => sendError(res, 404, "API endpoint not found."));
  app.use((error, _req, res, _next) => {
    if (error instanceof multer.MulterError) {
      const message = error.code === "LIMIT_FILE_SIZE"
        ? "File is too large. The maximum size is 20 MB per file."
        : "Upload limit exceeded. Choose up to five files per request.";
      return sendError(res, error.code === "LIMIT_FILE_SIZE" ? 413 : 400, message);
    }
    if (error.status && error.status < 500) return sendError(res, error.status, error.message);
    (options.logger || console).error("Request failed:", error.message);
    return sendError(res, 500, "The request could not be completed.");
  });

  app.locals.db = db;
  app.locals.uploadDir = uploadDir;
  return app;
}

if (require.main === module) {
  const app = createApp();
  const port = Number(process.env.PORT || 3000);
  const server = app.listen(port, () => {
    console.log(`OJT Track is listening on http://localhost:${port}`);
    console.log(`Using timezone ${process.env.APP_TIMEZONE || "Asia/Manila"}`);
  });
  const shutdown = () => {
    server.close(() => {
      app.locals.db.close();
      process.exit(0);
    });
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

module.exports = { createApp, createDatabase };

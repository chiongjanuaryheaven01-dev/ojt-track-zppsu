"use strict";

const crypto = require("node:crypto");
const { promisify } = require("node:util");
const { stdin, stdout } = require("node:process");
const { createDatabase } = require("../server");

const scrypt = promisify(crypto.scrypt);
const email = process.argv[2]?.trim().toLowerCase();

function readSecret(prompt) {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    return Promise.reject(new Error("Run this command from an interactive terminal so the password can be hidden."));
  }
  stdout.write(prompt);
  return new Promise((resolve, reject) => {
    let value = "";
    const finish = (error, result) => {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
      if (error) reject(error);
      else resolve(result);
    };
    const onData = chunk => {
      const input = chunk.toString("utf8");
      if (input === "\u0003") {
        finish(new Error("Password reset cancelled."));
      } else if (input === "\r" || input === "\n") {
        finish(null, value);
      } else if (input === "\u007f" || input === "\b") {
        value = value.slice(0, -1);
      } else if (/^[\x20-\x7e]$/.test(input)) {
        value += input;
      }
    };
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}

async function main() {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Usage: npm run reset-password -- user@school.edu");
  }
  const db = createDatabase();
  try {
    const user = db.prepare("SELECT id, full_name FROM users WHERE lower(email) = ? AND status = 'active'").get(email);
    if (!user) throw new Error("No active account matched that email.");
    console.log(`Resetting the password for ${user.full_name}.`);
    const password = await readSecret("New password (minimum 12 characters): ");
    const confirmation = await readSecret("Confirm new password: ");
    if (password.length < 12) throw new Error("Password must be at least 12 characters.");
    if (password !== confirmation) throw new Error("Passwords do not match.");
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = (await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })).toString("hex");
    db.exec("BEGIN");
    db.prepare("UPDATE users SET password_hash = ?, password_salt = ? WHERE id = ?").run(hash, salt, user.id);
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
    db.exec("COMMIT");
    console.log("Password reset. The user must sign in again.");
  } catch (error) {
    if (db.isTransaction) db.exec("ROLLBACK");
    throw error;
  } finally {
    db.close();
  }
}

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});

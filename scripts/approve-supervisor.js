"use strict";

const path = require("node:path");
const { createInterface } = require("node:readline/promises");
const { stdin, stdout } = require("node:process");
const { createDatabase } = require("../server");

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: npm run approve-supervisor -- coordinator@school.edu");
  process.exitCode = 1;
} else {
  const db = createDatabase();
  async function approve() {
    try {
      const coordinator = db.prepare(`
        SELECT id, full_name FROM users
        WHERE lower(email) = ? AND role = 'supervisor' AND status = 'pending'
      `).get(email);
      if (!coordinator) {
        console.error("No pending coordinator account matched that email.");
        process.exitCode = 1;
        return;
      }
      const documents = db.prepare(`
        SELECT category, original_name, storage_name
        FROM uploads WHERE user_id = ? AND category IN ('employee-id', 'designation-letter')
        ORDER BY category
      `).all(coordinator.id);
      const categories = new Set(documents.map(document => document.category));
      if (!categories.has("employee-id") || !categories.has("designation-letter")) {
        console.error("Required employee ID and designation documents are missing; coordinator remains pending.");
        process.exitCode = 1;
        return;
      }
      console.log(`Verify the university authorization for ${coordinator.full_name}:`);
      const uploadDir = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, "..", "data", "uploads"));
      for (const document of documents) {
        console.log(`- ${document.category}: ${document.original_name}`);
        console.log(`  ${path.join(uploadDir, document.storage_name)}`);
      }
      const prompt = createInterface({ input: stdin, output: stdout });
      let verified;
      try {
        verified = await prompt.question("Have you independently verified these documents and the coordinator's authorization? [y/N] ");
      } finally {
        prompt.close();
      }
      if (!/^y(es)?$/i.test(verified.trim())) {
        console.log("No changes made; coordinator remains pending.");
        return;
      }
      const result = db.prepare(`
        UPDATE users SET status = 'active'
        WHERE id = ? AND role = 'supervisor' AND status = 'pending'
      `).run(coordinator.id);
      if (!result.changes) {
        console.error("Coordinator status changed before approval; no changes made.");
        process.exitCode = 1;
        return;
      }
      console.log(`Coordinator ${email} approved.`);
    } finally {
      db.close();
    }
  }
  approve().catch(error => {
    console.error(`Could not approve coordinator: ${error.message}`);
    process.exitCode = 1;
  });
}

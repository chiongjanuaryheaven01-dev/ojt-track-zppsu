"use strict";

const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const { DatabaseSync } = require("node:sqlite");
const { createApp, createDatabase } = require("../server");

const PASSWORD = "Student!Password2026";
const DEMO_STUDENT_EMAIL = "demo.student@ojttrack.test";
const DEMO_STUDENT_PASSWORD = "StudentDemo2026!";
const DEMO_INSTRUCTOR_EMAIL = "demo.instructor@ojttrack.test";
const DEMO_INSTRUCTOR_PASSWORD = "InstructorDemo2026!";

async function startTestServer(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "ojt-track-test-"));
  const db = createDatabase(path.join(directory, "test.sqlite"));
  const app = createApp({ db, uploadDir: path.join(directory, "uploads"), logger: { error() {} } });
  const server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    db.close();
    await fs.rm(directory, { recursive: true, force: true });
  });
  return { app, db, baseUrl };
}

async function request(baseUrl, route, { cookie, body, form, method = "GET", origin } = {}) {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  if (origin) headers.Origin = origin;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: form || (body === undefined ? undefined : JSON.stringify(body))
  });
  const contentType = response.headers.get("content-type") || "";
  const payload = response.status === 204 ? null :
    contentType.includes("application/json") ? await response.json() : await response.text();
  const setCookie = response.headers.get("set-cookie");
  return {
    response,
    payload,
    cookie: setCookie ? setCookie.split(";", 1)[0] : cookie
  };
}

async function registerStudent(baseUrl, overrides = {}) {
  return request(baseUrl, "/api/auth/register", {
    method: "POST",
    body: {
      name: "Student Example",
      email: `student-${crypto.randomUUID()}@school.edu`,
      studentId: `ID-${crypto.randomUUID().slice(0, 8)}`,
      course: "BSIT 4A",
      password: PASSWORD,
      role: "student",
      requiredHours: "300",
      ...overrides
    }
  });
}

async function registerSupervisorForm(baseUrl) {
  const email = `supervisor-${crypto.randomUUID()}@school.edu`;
  const form = new FormData();
  form.set("name", "Coordinator Example");
  form.set("email", email);
  form.set("employeeId", `EMP-${crypto.randomUUID().slice(0, 8)}`);
  form.set("position", "OJT Coordinator");
  form.set("department", "CICS");
  form.set("password", PASSWORD);
  form.set("role", "supervisor");
  const proof = new Blob(["%PDF-1.7\nverified test document"], { type: "application/pdf" });
  form.append("employeeIdDocument", proof, "employee-id.pdf");
  form.append("designationLetter", proof, "designation.pdf");
  const result = await request(baseUrl, "/api/auth/register", { method: "POST", form });
  return { ...result, email };
}

async function login(baseUrl, role, identifier, password = PASSWORD) {
  return request(baseUrl, "/api/auth/login", {
    method: "POST",
    body: { role, identifier, password }
  });
}

<<<<<<< HEAD
function attendanceForm(date, time, { confirmed = true, photo = true } = {}) {
  const form = new FormData();
  form.set("date", date);
  form.set("time", time);
  form.set("confirmed", confirmed ? "true" : "false");
  if (photo) form.append("photo", new Blob([Buffer.from([0xff, 0xd8, 0xff, 0x00])], { type: "image/jpeg" }), "attendance.jpg");
  return form;
}

test("demo student is read-only and demo instructor can manage their account", async t => {
  const { baseUrl, db } = await startTestServer(t);
=======
<<<<<<< HEAD
test("demo student and instructor accounts are seeded, with student demo remaining read-only", async t => {
  const { baseUrl, db } = await startTestServer(t);
=======
test("demo student and instructor accounts are seeded, connected, and read-only", async t => {
  const { baseUrl } = await startTestServer(t);
>>>>>>> db70b450db2de9df5961e175f74d76aa782ce837
>>>>>>> 0e6dd867fc14e96e56ccf0cd79502e17ca2726b7
  const student = await login(baseUrl, "student", DEMO_STUDENT_EMAIL, DEMO_STUDENT_PASSWORD);
  const instructor = await login(baseUrl, "supervisor", DEMO_INSTRUCTOR_EMAIL, DEMO_INSTRUCTOR_PASSWORD);
  assert.equal(student.response.status, 200);
  assert.equal(student.payload.user.role, "student");
  assert.ok(student.payload.user.contractStart);
  assert.ok(student.payload.user.contractEnd);
  assert.equal(instructor.response.status, 200);
  assert.equal(instructor.payload.user.role, "supervisor");

  const instructorWorkspace = await request(baseUrl, "/api/bootstrap", { cookie: instructor.cookie });
  const listedStudent = instructorWorkspace.payload.students.find(row => row.id === student.payload.user.id);
  assert.ok(listedStudent);
  assert.equal(listedStudent.supervisorId, instructor.payload.user.id);

  assert.equal((await request(baseUrl, "/api/profile", {
    method: "PATCH", cookie: student.cookie,
    body: { name: "Changed Demo", email: DEMO_STUDENT_EMAIL }
  })).response.status, 403);
  assert.equal((await request(baseUrl, "/api/auth/change-password", {
    method: "POST", cookie: student.cookie,
    body: { currentPassword: DEMO_STUDENT_PASSWORD, newPassword: "ChangedDemoPassword2026!" }
  })).response.status, 403);
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 0e6dd867fc14e96e56ccf0cd79502e17ca2726b7
  const updatedInstructor = await request(baseUrl, "/api/profile", {
    method: "PATCH", cookie: instructor.cookie,
    body: { name: "Demo Coordinator Updated", email: DEMO_INSTRUCTOR_EMAIL, position: "Coordinator", department: "CICS" }
  });
  assert.equal(updatedInstructor.response.status, 200);
  assert.equal(updatedInstructor.payload.user.name, "Demo Coordinator Updated");
  assert.equal((await request(baseUrl, "/api/auth/change-password", {
    method: "POST", cookie: instructor.cookie,
    body: { currentPassword: DEMO_INSTRUCTOR_PASSWORD, newPassword: "InstructorChanged2027!" }
  })).response.status, 200);
  assert.equal((await login(baseUrl, "supervisor", DEMO_INSTRUCTOR_EMAIL, DEMO_INSTRUCTOR_PASSWORD)).response.status, 401);
  assert.equal((await login(baseUrl, "supervisor", DEMO_INSTRUCTOR_EMAIL, "InstructorChanged2027!")).response.status, 200);
  assert.equal((await login(baseUrl, "student", DEMO_STUDENT_EMAIL, DEMO_STUDENT_PASSWORD)).response.status, 200);
  db.prepare("UPDATE users SET must_change_password = 1 WHERE id = 'demo-student'").run();
  const mandatoryPasswordChange = await request(baseUrl, "/api/auth/change-password", {
    method: "POST", cookie: student.cookie,
    body: { currentPassword: DEMO_STUDENT_PASSWORD, newPassword: "DemoStudentChanged2027!" }
  });
  assert.equal(mandatoryPasswordChange.response.status, 200);
  assert.equal((await login(baseUrl, "student", DEMO_STUDENT_EMAIL, "DemoStudentChanged2027!")).response.status, 200);
<<<<<<< HEAD
=======
=======
  assert.equal((await login(baseUrl, "student", DEMO_STUDENT_EMAIL, DEMO_STUDENT_PASSWORD)).response.status, 200);
  assert.equal((await login(baseUrl, "supervisor", DEMO_INSTRUCTOR_EMAIL, DEMO_INSTRUCTOR_PASSWORD)).response.status, 200);
>>>>>>> db70b450db2de9df5961e175f74d76aa782ce837
>>>>>>> 0e6dd867fc14e96e56ccf0cd79502e17ca2726b7
});

test("student accounts, sessions, and attendance persist in SQLite", async t => {
  const { baseUrl, db } = await startTestServer(t);
  const registered = await registerStudent(baseUrl);
  assert.equal(registered.response.status, 201);
  assert.match(registered.response.headers.get("set-cookie"), /HttpOnly/);
  assert.match(registered.response.headers.get("set-cookie"), /SameSite=Lax/);
  assert.equal(registered.payload.user.role, "student");

  const duplicateStudentId = await registerStudent(baseUrl, {
    studentId: registered.payload.user.studentId.toLowerCase()
  });
  assert.equal(duplicateStudentId.response.status, 409);
  const caseInsensitiveLogin = await login(baseUrl, "student", registered.payload.user.studentId.toLowerCase());
  assert.equal(caseInsensitiveLogin.response.status, 200);
  assert.equal(caseInsensitiveLogin.payload.user.id, registered.payload.user.id);
  await request(baseUrl, "/api/auth/logout", { method: "POST", cookie: caseInsensitiveLogin.cookie });

  const session = await request(baseUrl, "/api/session", { cookie: registered.cookie });
  assert.equal(session.payload.user.email, registered.payload.user.email);

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
  const offsetDate = (date, offset) => {
    const result = new Date(`${date}T00:00:00Z`);
    result.setUTCDate(result.getUTCDate() + offset);
    return result.toISOString().slice(0, 10);
  };
  const yesterday = offsetDate(today, -1);
  const outsideContract = offsetDate(today, -2);
  const tomorrow = offsetDate(today, 1);
  const instructor = await login(baseUrl, "supervisor", DEMO_INSTRUCTOR_EMAIL, DEMO_INSTRUCTOR_PASSWORD);
  db.prepare("UPDATE users SET supervisor_id = ? WHERE id = ?").run(instructor.payload.user.id, registered.payload.user.id);

  const missingDates = await request(baseUrl, "/api/attendance/time-in", {
    method: "POST", cookie: registered.cookie, form: attendanceForm(yesterday, "07:50")
  });
  assert.equal(missingDates.response.status, 400);
  assert.match(missingDates.payload.error, /contract dates/i);

  const profileWithContract = await request(baseUrl, "/api/profile", {
    method: "PATCH", cookie: registered.cookie,
    body: {
      name: "Student Example", email: registered.payload.user.email,
      contractStart: yesterday, contractEnd: tomorrow
    }
  });
  assert.equal(profileWithContract.response.status, 200);

  assert.equal((await request(baseUrl, "/api/attendance/time-in", {
    method: "POST", cookie: registered.cookie, form: attendanceForm(outsideContract, "07:50")
  })).response.status, 400);
  assert.equal((await request(baseUrl, "/api/attendance/time-in", {
    method: "POST", cookie: registered.cookie, form: attendanceForm(tomorrow, "07:50")
  })).response.status, 400);
  assert.equal((await request(baseUrl, "/api/attendance/time-in", {
    method: "POST", cookie: registered.cookie, form: attendanceForm(yesterday, "07:50", { confirmed: false })
  })).response.status, 400);
  assert.equal((await request(baseUrl, "/api/attendance/time-in", {
    method: "POST", cookie: registered.cookie, form: attendanceForm(yesterday, "07:50", { photo: false })
  })).response.status, 400);
  assert.equal((await request(baseUrl, "/api/attendance/time-in", {
    method: "POST", cookie: registered.cookie, form: attendanceForm(yesterday, "25:90")
  })).response.status, 400);
  assert.equal((await request(baseUrl, "/api/attendance/time-out", {
    method: "POST", cookie: registered.cookie, form: attendanceForm(yesterday, "16:20")
  })).response.status, 409);

  const timeIn = await request(baseUrl, "/api/attendance/time-in", {
    method: "POST", cookie: registered.cookie, form: attendanceForm(yesterday, "07:50")
  });
  assert.equal(timeIn.response.status, 201);
  assert.equal(timeIn.payload.status, "Pending");
  assert.equal(timeIn.payload.date, yesterday);
  assert.equal((await request(baseUrl, "/api/attendance/time-in", {
    method: "POST", cookie: registered.cookie, form: attendanceForm(yesterday, "07:50")
  })).response.status, 409);
  assert.equal((await request(baseUrl, "/api/attendance/time-out", {
    method: "POST", cookie: registered.cookie, form: attendanceForm(yesterday, "07:40")
  })).response.status, 400);

  const timeInUploadId = db.prepare("SELECT time_in_upload_id FROM attendance WHERE id = ?").get(timeIn.payload.id).time_in_upload_id;
  assert.equal((await request(baseUrl, `/api/uploads/${timeInUploadId}/content`, { cookie: registered.cookie })).response.status, 200);
  const otherStudent = await registerStudent(baseUrl);
  assert.equal((await request(baseUrl, `/api/uploads/${timeInUploadId}/content`, { cookie: otherStudent.cookie })).response.status, 404);
  assert.equal((await request(baseUrl, `/api/uploads/${timeInUploadId}/content`, { cookie: instructor.cookie })).response.status, 200);

  const instructorQueue = await request(baseUrl, "/api/bootstrap", { cookie: instructor.cookie });
  const pendingTimeIn = instructorQueue.payload.reviews.find(review => review.type === "attendance");
  assert.ok(pendingTimeIn);
  assert.equal(pendingTimeIn.timeInUploadId, timeInUploadId);
  assert.equal((await request(baseUrl, `/api/reviews/attendance/${timeIn.payload.id}`, {
    method: "PATCH", cookie: instructor.cookie, body: { status: "Approved" }
  })).response.status, 200);

  const workspaceAfterTimeIn = await request(baseUrl, "/api/bootstrap", { cookie: registered.cookie });
  assert.equal(workspaceAfterTimeIn.payload.attendance[0].status, "Approved");
  assert.equal(workspaceAfterTimeIn.payload.attendance[0].hours, null);

  const timeOut = await request(baseUrl, "/api/attendance/time-out", {
    method: "POST", cookie: registered.cookie, form: attendanceForm(yesterday, "16:20")
  });
  assert.equal(timeOut.response.status, 201);
  assert.equal(timeOut.payload.status, "Pending");
  const pendingTimeOut = await request(baseUrl, "/api/bootstrap", { cookie: instructor.cookie });
  const pendingAttendance = pendingTimeOut.payload.reviews.find(review => review.id === timeIn.payload.id);
  assert.equal(pendingAttendance.timeOutUploadId, db.prepare("SELECT time_out_upload_id FROM attendance WHERE id = ?").get(timeIn.payload.id).time_out_upload_id);
  assert.equal((await request(baseUrl, `/api/reviews/attendance/${timeIn.payload.id}`, {
    method: "PATCH", cookie: instructor.cookie, body: { status: "Approved" }
  })).response.status, 200);

  const workspace = await request(baseUrl, "/api/bootstrap", { cookie: registered.cookie });
  assert.equal(workspace.payload.attendance.length, 1);
  assert.equal(workspace.payload.attendance[0].status, "Approved");
  assert.equal(workspace.payload.attendance[0].hours, 8.5);
  assert.equal((await request(baseUrl, "/api/uploads/" + workspace.payload.attendance[0].timeInUploadId, {
    method: "DELETE", cookie: registered.cookie
  })).response.status, 409);
  assert.equal(workspace.payload.user.requiredHours, 300);
  const secondTimeIn = await request(baseUrl, "/api/attendance/time-in", {
    method: "POST", cookie: registered.cookie, form: attendanceForm(today, "08:00")
  });
  assert.equal(secondTimeIn.response.status, 201);
  assert.equal((await request(baseUrl, "/api/attendance/time-out", {
    method: "POST", cookie: registered.cookie, form: attendanceForm(today, "16:00")
  })).response.status, 201);
  assert.equal((await request(baseUrl, `/api/reviews/attendance/${secondTimeIn.payload.id}`, {
    method: "PATCH", cookie: instructor.cookie, body: { status: "Rejected" }
  })).response.status, 200);
  const afterRejection = await request(baseUrl, "/api/bootstrap", { cookie: registered.cookie });
  assert.equal(afterRejection.payload.attendance.find(row => row.id === secondTimeIn.payload.id).status, "Rejected");
  assert.equal(afterRejection.payload.attendance.reduce((sum, row) =>
    sum + (row.status === "Approved" ? Number(row.hours) || 0 : 0), 0), 8.5);
  assert.equal((await request(baseUrl, "/api/announcements", { method: "POST", cookie: registered.cookie, body: { message: "no" } })).response.status, 403);
  assert.equal((await request(baseUrl, "/api/attendance/time-in", {
    method: "POST", cookie: registered.cookie, origin: "https://untrusted.example", form: attendanceForm(yesterday, "07:50")
  })).response.status, 403);

  const updatedProfile = await request(baseUrl, "/api/profile", {
    method: "PATCH", cookie: registered.cookie,
    body: { name: "Student Updated", email: "student-updated@school.edu", course: "BSIT 4B", requiredHours: 450 }
  });
  assert.equal(updatedProfile.response.status, 200);
  assert.equal(updatedProfile.payload.user.requiredHours, 450);
  const passwordChanged = await request(baseUrl, "/api/auth/change-password", {
    method: "POST", cookie: registered.cookie,
    body: { currentPassword: PASSWORD, newPassword: "Another!Password2026" }
  });
  assert.equal(passwordChanged.response.status, 200);
  assert.equal((await request(baseUrl, "/api/bootstrap", { cookie: registered.cookie })).response.status, 401);
  const signedInAgain = await login(baseUrl, "student", "student-updated@school.edu", "Another!Password2026");
  assert.equal(signedInAgain.response.status, 200);
  assert.equal((await request(baseUrl, "/api/bootstrap", { cookie: signedInAgain.cookie })).payload.user.name, "Student Updated");
  await request(baseUrl, "/api/auth/logout", { method: "POST", cookie: signedInAgain.cookie });
});

test("coordinator authorization, student assignment, submissions, and reviews are role-scoped", async t => {
  const { baseUrl, db } = await startTestServer(t);
  const coordinator = await registerSupervisorForm(baseUrl);
  assert.equal(coordinator.response.status, 202);
  assert.equal(coordinator.payload.status, "pending");
  assert.equal((await login(baseUrl, "supervisor", coordinator.email)).response.status, 403);

  db.prepare("UPDATE users SET status = 'active' WHERE email = ?").run(coordinator.email);
  const signedInCoordinator = await login(baseUrl, "supervisor", coordinator.email);
  assert.equal(signedInCoordinator.response.status, 200);
  const student = await registerStudent(baseUrl);
  assert.equal(student.response.status, 201);

  const beforeAssignment = await request(baseUrl, "/api/bootstrap", { cookie: signedInCoordinator.cookie });
  const listedStudent = beforeAssignment.payload.students.find(row => row.studentId === student.payload.user.studentId);
  assert.ok(listedStudent);
  assert.equal(listedStudent.supervisorId, null);
  assert.equal(beforeAssignment.payload.reviews.length, 0);

  assert.equal((await request(baseUrl, `/api/students/${listedStudent.id}/assign`, {
    method: "POST", cookie: signedInCoordinator.cookie, body: {}
  })).response.status, 200);
  assert.equal((await request(baseUrl, `/api/students/${listedStudent.id}`, { cookie: signedInCoordinator.cookie })).response.status, 200);

  const report = await request(baseUrl, "/api/reports", {
    method: "POST", cookie: student.cookie,
    body: { date: "2026-12-02", task: "Reviewed the placement checklist", skills: "Communication", reflection: "Good progress" }
  });
  assert.equal(report.response.status, 201);
  const absence = await request(baseUrl, "/api/absences", {
    method: "POST", cookie: student.cookie,
    body: { date: "2026-12-04", reason: "Medical", remarks: "Clinic appointment" }
  });
  assert.equal(absence.response.status, 201);

  const reviews = await request(baseUrl, "/api/bootstrap", { cookie: signedInCoordinator.cookie });
  assert.equal(reviews.payload.reviews.length, 2);
  for (const review of reviews.payload.reviews) {
    const result = await request(baseUrl, `/api/reviews/${review.type}/${review.id}`, {
      method: "PATCH", cookie: signedInCoordinator.cookie, body: { status: "Approved" }
    });
    assert.equal(result.response.status, 200);
  }
  const instructorHistory = await request(baseUrl, "/api/bootstrap", { cookie: signedInCoordinator.cookie });
  assert.equal(instructorHistory.payload.reviews.length, 0);
  assert.equal(instructorHistory.payload.studentReports.length, 1);
  assert.equal(instructorHistory.payload.studentReports[0].status, "Approved");
  assert.equal(instructorHistory.payload.studentReports[0].task, "Reviewed the placement checklist");
  const studentProfile = await request(baseUrl, `/api/students/${listedStudent.id}`, { cookie: signedInCoordinator.cookie });
  assert.equal(studentProfile.payload.student.email, student.payload.user.email);
  assert.equal(studentProfile.payload.reports[0].reflection, "Good progress");
  const studentRecords = await request(baseUrl, "/api/bootstrap", { cookie: student.cookie });
  assert.deepEqual(studentRecords.payload.reports.map(row => row.status), ["Approved"]);
  assert.deepEqual(studentRecords.payload.absences.map(row => row.status), ["Approved"]);
  assert.equal((await request(baseUrl, `/api/students/${listedStudent.id}/assign`, {
    method: "POST", cookie: student.cookie, body: {}
  })).response.status, 403);
});

test("instructor-approved password resets use temporary passwords and require a student change", async t => {
  const { baseUrl, db } = await startTestServer(t);
  const coordinator = await registerSupervisorForm(baseUrl);
  db.prepare("UPDATE users SET status = 'active' WHERE email = ?").run(coordinator.email);
  const instructor = await login(baseUrl, "supervisor", coordinator.email);
  const student = await registerStudent(baseUrl);
  const studentId = student.payload.user.studentId;
  db.prepare("UPDATE users SET supervisor_id = ? WHERE id = ?").run(instructor.payload.user.id, student.payload.user.id);

  const resetRequest = await request(baseUrl, "/api/auth/password-reset-requests", {
    method: "POST", body: { email: student.payload.user.email, studentId }
  });
  assert.equal(resetRequest.response.status, 202);
  const unknownRequest = await request(baseUrl, "/api/auth/password-reset-requests", {
    method: "POST", body: { email: "unknown@school.edu", studentId: "UNKNOWN" }
  });
  assert.equal(unknownRequest.response.status, 202);
  assert.equal(unknownRequest.payload.message, resetRequest.payload.message);

  const notifications = await request(baseUrl, "/api/bootstrap", { cookie: instructor.cookie });
  assert.equal(notifications.payload.passwordResetRequests.length, 1);
  assert.equal(notifications.payload.passwordResetRequests[0].student, student.payload.user.name);
  assert.equal(notifications.payload.passwordResetRequests[0].course, student.payload.user.course);

  const requestId = notifications.payload.passwordResetRequests[0].id;
  const temporaryPassword = "TempStudentPass2026!";
  const approved = await request(baseUrl, `/api/password-reset-requests/${requestId}`, {
    method: "PATCH", cookie: instructor.cookie,
    body: { status: "Approved", newPassword: temporaryPassword }
  });
  assert.equal(approved.response.status, 200);
  assert.equal((await request(baseUrl, "/api/bootstrap", { cookie: student.cookie })).response.status, 401);

  const temporaryLogin = await login(baseUrl, "student", studentId, temporaryPassword);
  assert.equal(temporaryLogin.response.status, 200);
  assert.equal(temporaryLogin.payload.user.mustChangePassword, true);
  assert.equal((await request(baseUrl, "/api/bootstrap", { cookie: temporaryLogin.cookie })).response.status, 403);
  const changed = await request(baseUrl, "/api/auth/change-password", {
    method: "POST", cookie: temporaryLogin.cookie,
    body: { currentPassword: temporaryPassword, newPassword: "StudentNewPassword2027!" }
  });
  assert.equal(changed.response.status, 200);
  assert.equal((await login(baseUrl, "student", studentId, "StudentNewPassword2027!")).payload.user.mustChangePassword, false);
  assert.equal((await login(baseUrl, "student", studentId, temporaryPassword)).response.status, 401);

  const secondRequest = await request(baseUrl, "/api/auth/password-reset-requests", {
    method: "POST", body: { email: student.payload.user.email, studentId }
  });
  assert.equal(secondRequest.response.status, 202);
  const pendingRequest = db.prepare(`
    SELECT id FROM password_reset_requests WHERE student_id = ? AND status = 'Pending'
  `).get(student.payload.user.id);
  const denied = await request(baseUrl, `/api/password-reset-requests/${pendingRequest.id}`, {
    method: "PATCH", cookie: instructor.cookie, body: { status: "Denied" }
  });
  assert.equal(denied.response.status, 200);
  assert.equal(denied.payload.status, "Denied");
});

test("uploads verify content, remain private, and can be deleted by their owner", async t => {
  const { baseUrl } = await startTestServer(t);
  const owner = await registerStudent(baseUrl);
  const other = await registerStudent(baseUrl);
  const form = new FormData();
  form.set("category", "document");
  form.append("files", new Blob(["%PDF-1.7\nprivate test file"], { type: "application/pdf" }), "..\\private.pdf");
  const uploaded = await request(baseUrl, "/api/uploads", { method: "POST", cookie: owner.cookie, form });
  assert.equal(uploaded.response.status, 201);
  const file = uploaded.payload.uploads[0];
  assert.equal(file.name, "private.pdf");

  const content = await request(baseUrl, `/api/uploads/${file.id}/content`, { cookie: owner.cookie });
  assert.equal(content.response.status, 200);
  assert.match(content.response.headers.get("content-type"), /application\/pdf/);
  assert.equal((await request(baseUrl, `/api/uploads/${file.id}/content`, { cookie: other.cookie })).response.status, 404);

  const badForm = new FormData();
  badForm.set("category", "document");
  badForm.append("files", new Blob(["<script>not a PDF</script>"], { type: "application/pdf" }), "fake.pdf");
  assert.equal((await request(baseUrl, "/api/uploads", { method: "POST", cookie: owner.cookie, form: badForm })).response.status, 415);

  assert.equal((await request(baseUrl, `/api/uploads/${file.id}`, { method: "DELETE", cookie: other.cookie })).response.status, 404);
  assert.equal((await request(baseUrl, `/api/uploads/${file.id}`, { method: "DELETE", cookie: owner.cookie })).response.status, 204);
  assert.equal((await request(baseUrl, `/api/uploads/${file.id}/content`, { cookie: owner.cookie })).response.status, 404);
});

test("existing attendance rows gain precise timestamps during database upgrade", async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "ojt-track-migration-"));
  const dbPath = path.join(directory, "legacy.sqlite");
  const legacyDb = new DatabaseSync(dbPath);
  legacyDb.exec(`
    CREATE TABLE users (id TEXT PRIMARY KEY, student_id TEXT, employee_id TEXT);
    INSERT INTO users (id, student_id) VALUES ('user-1', 'STUDENT-1');
    CREATE TABLE attendance (
      id TEXT PRIMARY KEY, user_id TEXT, work_date TEXT, time_in TEXT, time_out TEXT, hours REAL, note TEXT
    );
    INSERT INTO attendance VALUES ('shift-1', 'user-1', '2026-12-01', '08:00', '17:00', 9, 'Overtime');
    CREATE TABLE uploads (
      id TEXT PRIMARY KEY, user_id TEXT NOT NULL, category TEXT NOT NULL CHECK (category IN (
        'report', 'absence', 'document', 'media', 'profile-photo', 'resume', 'cor',
        'medical-certificate', 'employee-id', 'designation-letter', 'memo', 'other-authorization'
      )), original_name TEXT NOT NULL, storage_name TEXT NOT NULL UNIQUE, mime_type TEXT NOT NULL,
      size INTEGER NOT NULL, caption TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL
    );
    INSERT INTO uploads VALUES (
      'upload-1', 'user-1', 'document', 'old.pdf', 'old-storage.pdf',
      'application/pdf', 10, '', '2026-12-01T00:00:00.000Z'
    );
  `);
  legacyDb.close();

  const migratedDb = createDatabase(dbPath);
  t.after(async () => {
    migratedDb.close();
    await fs.rm(directory, { recursive: true, force: true });
  });
  const shift = migratedDb.prepare("SELECT started_at, ended_at, status FROM attendance WHERE id = 'shift-1'").get();
  assert.equal(shift.started_at, "2026-12-01T08:00:00");
  assert.equal(shift.ended_at, "2026-12-01T17:00:00");
  assert.equal(shift.status, "Approved");
  assert.equal(migratedDb.prepare("SELECT category FROM uploads WHERE id = 'upload-1'").get().category, "document");
  assert.deepEqual(migratedDb.prepare("PRAGMA foreign_key_check").all(), []);
});

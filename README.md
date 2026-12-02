# OJT Track - ZPPSU

OJT Track is a responsive student and coordinator web application for recording internship attendance, daily reports, absence requests, documents, and placement progress.

## Requirements

- Node.js 22.13 or newer (Node's built-in SQLite module is used)
- npm

## Run locally

```powershell
npm install
Copy-Item .env.example .env
npm start
```

Open <http://localhost:3000>. The SQLite database and private uploads are created under `data/`, which is excluded from Git. Set `APP_TIMEZONE` to the school's time zone if it differs from `Asia/Manila`.

Run the automated API tests with:

```powershell
npm test
```

## Accounts and access

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 0e6dd867fc14e96e56ccf0cd79502e17ca2726b7
- The app seeds two shared demo accounts on startup. They use reserved `.test` email addresses and require no real email or institutional identity:
  - Student: `demo.student@ojttrack.test` / `StudentDemo2026!`
  - Instructor (coordinator): `demo.instructor@ojttrack.test` / `InstructorDemo2026!`
- The demo student is read-only and has a sample contract schedule for testing attendance. The demo instructor can edit its own profile and password, but it remains a coordinator account and only has coordinator permissions.
- These shared credentials are for demo environments only. Do not expose them on a production deployment.
<<<<<<< HEAD
=======
=======
- The app seeds two shared demo accounts on startup. They use reserved `.test` email addresses, require no real email or institutional identity, and cannot change their profile or password:
  - Student: `demo.student@ojttrack.test` / `StudentDemo2026!`
  - Instructor (coordinator): `demo.instructor@ojttrack.test` / `InstructorDemo2026!`
- These credentials are for demo environments only. Do not expose them on a production deployment.
>>>>>>> db70b450db2de9df5961e175f74d76aa782ce837
>>>>>>> 0e6dd867fc14e96e56ccf0cd79502e17ca2726b7
- Students can register with their student ID, course, and password. Their account is available immediately.
- Coordinators must submit an employee ID and official designation letter. New coordinator accounts remain locked pending a manual authorization review.
- After checking the coordinator's documents, an operator can approve the account with `npm run approve-supervisor -- coordinator@school.edu`. The command locates authorization files under `data/uploads/`.
- To reset an account password, use `npm run reset-password -- user@school.edu` in a trusted interactive terminal. The password prompt is hidden and active sessions are revoked.
- Coordinators see unassigned students and their assigned students. A coordinator must assign a student before viewing that student's reports, attendance, or documents.
- Instructors can browse all reports from their assigned students; resolved reports no longer appear in the pending review queue.
- Students submit time-in and time-out separately by choosing the work date and time, attaching a photo to each entry, and confirming the details. Entries can be backdated within the contract dates but not entered for future days; both punches use the same work date. Instructors review each entry, and only approved completed shifts count toward required hours. Contract start and end dates must be set before attendance can be submitted.
- Students can request a password reset from the sign-in page using their student ID and registered email. The assigned instructor receives an in-app notification, reviews the request, and can deny it or set a temporary password. The instructor must verify the student's identity and share the temporary password through a trusted channel outside the app. Students must change it at their next sign-in. Existing passwords cannot be viewed or recovered, and reset notifications are not sent by email.
- Sessions use HTTP-only, same-site cookies and passwords are stored as scrypt hashes.

## Data and uploads

Student records are stored in SQLite. Uploaded PDFs, images, and short videos are kept outside the public web directory and served only to the owner or their assigned coordinator. Uploads are limited to 20 MB per file and the server checks file signatures against allowed content types.

## Deployment notes

This is the first server-backed release; configure and test it in a trusted environment before using real student records. Production deployment still requires HTTPS, secure secret/host management, restricted server and database file permissions, encrypted backups, an email service for email-based notifications, and an institutional process for verifying and approving coordinators. Password reset requests currently require instructor review and out-of-app communication.

The login background photo is credited to **Cyber Claw Publication**. The CICS and ZPPSU seals are in `assets/`.

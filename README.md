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

- The app seeds two shared demo accounts on startup. They use reserved `.test` email addresses, require no real email or institutional identity, and cannot change their profile or password:
  - Student: `demo.student@ojttrack.test` / `StudentDemo2026!`
  - Instructor (coordinator): `demo.instructor@ojttrack.test` / `InstructorDemo2026!`
- These credentials are for demo environments only. Do not expose them on a production deployment.
- Students can register with their student ID, course, and password. Their account is available immediately.
- Coordinators must submit an employee ID and official designation letter. New coordinator accounts remain locked pending a manual authorization review.
- After checking the coordinator's documents, an operator can approve the account with `npm run approve-supervisor -- coordinator@school.edu`. The command locates authorization files under `data/uploads/`.
- To reset an account password, use `npm run reset-password -- user@school.edu` in a trusted interactive terminal. The password prompt is hidden and active sessions are revoked.
- Coordinators see unassigned students and their assigned students. A coordinator must assign a student before viewing that student's reports, attendance, or documents.
- Sessions use HTTP-only, same-site cookies and passwords are stored as scrypt hashes.

## Data and uploads

Student records are stored in SQLite. Uploaded PDFs, images, and short videos are kept outside the public web directory and served only to the owner or their assigned coordinator. Uploads are limited to 20 MB per file and the server checks file signatures against allowed content types.

## Deployment notes

This is the first server-backed release; configure and test it in a trusted environment before using real student records. Production deployment still requires HTTPS, secure secret/host management, restricted server and database file permissions, encrypted backups, an email service for self-service account recovery/notifications, and an institutional process for verifying and approving coordinators. Password recovery currently requires an authorized operator.

The login background photo is credited to **Cyber Claw Publication**. The CICS and ZPPSU seals are in `assets/`.

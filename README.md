# Capacity Connect — AI-Powered Digital Learning & Capacity Building Management Platform

A production-style, responsive, full-stack **MERN** web application connecting **Trainees**, **Trainers**, and **Administrators** with role-based dashboards, course & resource management, timed MCQ assessments, automated scoring, verifiable PDF certifications, real-time analytics, and a deterministic **Weighted Trainer Competency Mapping Engine**.

---

## Highlights & Core Capabilities

- **Public Homepage**: Reference-inspired dark chalkboard-grid & warm cream wavy design featuring dynamic backend statistics, featured courses, latest announcements, trainee achievements, recently added learning content, expert trainers, and live **Certificate ID Verification**.
- **Secure Authentication & RBAC**: JWT authentication, `bcrypt` password hashing (12 salt rounds), Show/Hide password, Remember Me, Forgot/Reset Password flow, duplicate email prevention, public self-registration restricted to **Trainee** or **Trainer**, and an **Admin Approval Workflow** (`pending` → `approved` / `rejected`).
- **Trainee Dashboard** (11 modules): Overview with completion chart & deadlines, Professional Profile with avatar & resume upload, Explore Courses with search/filter/sort, Course Details with module/resource progress tracking, My Enrollments, Learning Resources Library, Timed MCQ Assessment Player (question palette, mark for review, auto-save, auto-submit, result breakdown), Performance Analytics (Recharts), Downloadable PDF Certificates, Feedback submission, Notifications, and Settings.
- **Trainer Dashboard** (12 modules): Overview, Editable Trainer Profile (synced directly with Competency Mapping), Course Management (create/edit/archive/thumbnail upload), Questionnaires (MCQ, True/False, Short Answer), Assessments with submission viewer, Trainee Performance table, Training Library & Content Upload (Cloudinary + local dev fallback), Feedback viewer, Notifications, and Settings.
- **Admin Dashboard** (16 modules): Live analytics KPIs & 6 Recharts visualizations, User Approval queue, Role & Account Activation management, Trainee & Trainer directories, Course Moderation, Enrollments, Certifications, Assessments, **Competency Mapping Engine**, Announcements broadcast, Achievements spotlight, Content Management, Notifications, and System Settings.
- **Trainer Competency Mapping Algorithm** (`server/services/competencyService.js`):
  - **Skills Match**: 40%
  - **Qualifications Match**: 25%
  - **Professional Experience**: 20%
  - **Relevant Certifications**: 15%
  - Computes real deterministic scores from live MongoDB `TrainerProfile` records and displays matched skills, missing skills, score breakdowns, and plain-English recommendation explanations.

---

## Project Structure

```text
CAPACITY CONNECT/
├── client/                  # React 18 + Vite + Tailwind CSS + Recharts
│   ├── src/
│   │   ├── assets/          # Bundled bespoke hero & virtual classroom visuals
│   │   ├── components/      # BrandElements (logo, waves, motifs) & UIPrimitives
│   │   ├── context/         # AuthContext & ToastContext
│   │   ├── dashboards/
│   │   │   ├── admin/       # 16-module Admin workspace + Competency Mapping
│   │   │   ├── trainee/     # 11-module Trainee workspace + MCQ Exam Player
│   │   │   └── trainer/     # 12-module Trainer workspace + Question Builder
│   │   ├── layouts/         # Responsive DashboardLayout with notifications & search
│   │   ├── pages/           # HomePage, Login, Register, ForgotPassword, shared pages
│   │   ├── routes/          # ProtectedRoute (RBAC enforcement)
│   │   ├── services/        # Axios client & media URL helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/                  # Node.js + Express + Mongoose + MongoDB
│   ├── config/              # db.js (MongoDB / Atlas + dev fallback) & cloudinary.js
│   ├── controllers/         # auth, public, profile, course, resource, assessment, engagement, admin
│   ├── middleware/          # JWT auth/authorize, Multer file upload validation, errorHandler
│   ├── models/              # All 15 MongoDB collections with indexes & validation
│   ├── routes/              # Modular REST API routers
│   ├── services/            # competencyService.js & certificateService.js (PDFKit)
│   ├── uploads/             # Local dev file upload fallback directory
│   ├── utils/               # notify.js & seed.js (full demo dataset)
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── README.md
```

---

## Database Collections (15 Mongoose Models)

1. `Users` — authentication, role, approval status, active status
2. `TraineeProfiles` — education, experience, skills, interests, resume
3. `TrainerProfiles` — qualifications, experience years, expertise, skills, certifications
4. `Courses` — catalog metadata, modules, learning objectives, pass threshold
5. `Enrollments` — unique trainee-course mapping, completion % & module tracking
6. `LearningResources` — videos, PDFs, PPTs, docs, view/download counters
7. `Assessments` — timed MCQ assessments & questionnaires
8. `Questions` — `mcq`, `true_false`, `short_answer` question items
9. `AssessmentSubmissions` — auto-saved answers, scores, attempt tracking
10. `Certificates` — unique `CC-YYYY-XXXXXX` ID, grade, verification code
11. `Feedback` — ratings, reviews, suggestions
12. `Notifications` — read/unread categorized user notifications
13. `Announcements` — admin notices targeted by role & homepage pin
14. `Achievements` — top performers & milestones showcased on homepage
15. `CompetencyMappings` — subject-to-skill criteria & configurable weights

---

## Quick Setup & Running Locally

### Prerequisites
- **Node.js 18+** and **npm** (`https://nodejs.org`)
- **MongoDB** (local Community Server OR MongoDB Atlas URI).
  - *No MongoDB installed yet?* Set `USE_MEMORY_DB=true` in `server/.env` (or leave `MONGODB_URI` unavailable in development) — the backend automatically starts a **clearly logged in-memory MongoDB development fallback** (`mongodb-memory-server`) and auto-seeds demo data so you can run a full hackathon demo immediately! (Data resets on restart in memory mode.)

### 1. Configure & Start Backend (`server/`)

```bash
cd server
cp .env.example .env
npm install
npm run dev
```

On first run (with `AUTO_SEED=true` or in memory fallback mode), the server automatically seeds:
- **1 Admin**, **5 Trainers**, **10 Trainees** (8 approved + 2 pending approval)
- **8 Courses**, **10 Learning Resources**, **5 Assessments + 1 Questionnaire**
- **16 Enrollments**, **9 Submissions**, **4 Certificates**, **4 Feedback items**
- **3 Announcements**, **3 Achievements**, **4 Notifications**, **5 Competency Mappings**

Manual seed commands:
```bash
npm run seed          # Seeds only if database is empty
npm run seed:reset    # Clears collections and re-seeds fresh demo data
```

### 2. Configure & Start Frontend (`client/`)

In a new terminal:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Demo Credentials (Hackathon Testing)

> These seeded accounts are tagged `isDemo: true` in MongoDB and are strictly for local/hackathon testing. Change `ADMIN_PASSWORD` and `JWT_SECRET` in `server/.env` for any real deployment.

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@capacityconnect.io` | `Admin@123456` |
| **Trainer** (AI/ML) | `ananya.sharma@capacityconnect.io` | `Password@123` |
| **Trainer** (Web/MERN) | `rohan.verma@capacityconnect.io` | `Password@123` |
| **Trainee** (Approved) | `aarav.mehta@learner.io` | `Password@123` |
| **Trainee** (Pending Approval) | `karan.malhotra@learner.io` | `Password@123` |

Try verifying certificate **`CC-2026-DEMO01`** on the public homepage or opening **Admin → Competency Mapping → Artificial Intelligence** to see Dr. Ananya Sharma automatically ranked #1 with full skill breakdown and explanation.

---

## File Upload Fallback Behavior

- When `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are set in `server/.env`, images, PDFs, PPTs, DOCs, resumes, and videos upload directly to **Cloudinary**.
- When Cloudinary credentials are blank, uploads safely fall back to local disk under `server/uploads/` and are served at `/uploads/<filename>`.

---

## Key REST API Endpoints

| Group | Method & Path | Access |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public |
| **Public** | `GET /api/public/home` | Public |
| **Verify Cert** | `GET /api/public/certificates/verify/:certificateId` | Public |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/change-password`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password` | Public / Protected |
| **Profiles & Notifs** | `GET/PUT /api/profile/trainee`, `POST /api/profile/trainee/resume`, `GET/PUT /api/profile/trainer`, `POST /api/profile/avatar`, `GET /api/profile/notifications`, `PUT /api/profile/notifications/read-all` | Protected |
| **Courses** | `GET /api/courses`, `GET /api/courses/:id`, `POST/PUT/DELETE /api/courses`, `POST /api/courses/:id/enroll`, `PUT /api/courses/:id/progress`, `GET /api/courses/my-enrollments`, `GET /api/courses/trainee/overview` | Role-gated |
| **Resources** | `GET/POST/PUT/DELETE /api/resources`, `POST /api/resources/:id/track/:action` | Role-gated |
| **Assessments** | `GET/POST/PUT/DELETE /api/assessments`, `POST /api/assessments/:id/start`, `PUT /api/assessments/submissions/:id/save`, `POST /api/assessments/submissions/:id/submit`, `GET /api/assessments/:id/submissions`, `GET /api/assessments/trainee/performance`, `GET /api/assessments/trainer/overview` | Role-gated |
| **Certs & Feedback** | `GET /api/engagement/certificates/mine`, `POST /api/engagement/certificates/claim/:courseId`, `GET /api/engagement/certificates/:id/download`, `GET/POST /api/engagement/feedback` | Role-gated |
| **Admin** | `GET /api/admin/analytics`, `GET/PUT /api/admin/users`, `GET /api/admin/profiles/:type`, `GET /api/admin/enrollments`, `GET /api/admin/certificates`, `GET /api/admin/assessments`, `GET/POST/DELETE /api/admin/announcements`, `GET/POST/DELETE /api/admin/achievements`, `GET/POST/DELETE /api/admin/competency/mappings`, `GET /api/admin/competency/recommend` | Admin only |

---

## Security Features

- Password hashing with `bcryptjs` (cost factor 12)
- Signed JWT auth tokens with backend role & approval verification on every protected route
- Admin accounts cannot be publicly self-assigned during registration
- Helmet security headers, CORS origin configuration, and Express rate limiting
- Strict Multer MIME type, file extension, and size limits
- Ownership checks ensuring trainers can only edit/delete their own courses, resources, and assessments
- Zero secrets or credentials embedded in frontend code

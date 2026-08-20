# XYZ AI — Intelligent School Management Portal

A secure, role-based school management platform engineered with React 19, TypeScript, Tailwind CSS, Google Gemini AI, and Firebase Firestore & Authentication.

---
├── src/
│   ├── components/
│   │   ├── Auth/
│   │   │   ├── LoginScreen.tsx        # Authentication-first role portal gateway
│   │   │   ├── LoginModal.tsx         # Quick auth modal for test switching
│   │   │   └── UnresolvedRoleScreen.tsx # Authorization error boundary
│   │   ├── Chat/
│   │   │   └── ChatInterface.tsx      # Gemini AI conversational interface with tool calling
│   │   ├── Dashboards/
│   │   │   ├── StudentDashboard.tsx   # Student academic & attendance portal
│   │   │   ├── ParentDashboard.tsx    # Parent ward monitoring & privacy portal
│   │   │   ├── TeacherDashboard.tsx   # Attendance marking & confirmation workflow
│   │   │   ├── PrincipalDashboard.tsx # School-wide analytics & stats
│   │   │   └── ActivityLogs.tsx       # Security & ACCESS_DENIED audit log viewer
│   │   ├── Modals/
│   │   │   └── EscalationModal.tsx    # Parent/Teacher support ticket creation
│   │   ├── Views/
│   │   │   ├── AttendanceView.tsx     # Full attendance registers & drilldown
│   │   │   ├── TimetableView.tsx      # 8-period school timetable grid
│   │   │   ├── EscalationsView.tsx    # Resolution status & tickets
│   │   │   └── AnnouncementsView.tsx  # Circulars & official datesheets
│   │   ├── Navbar.tsx                 # Top navigation, status indicator & user profile
│   │   └── Sidebar.tsx                # Role-filtered side navigation
│   ├── services/
│   │   ├── api.ts                     # API client & local mock handlers
│   │   ├── authContext.tsx            # Firebase Auth & RBAC state provider
│   │   ├── db.ts                      # Local initial seed dataset
│   │   ├── dbOperations.ts            # Client-side Firestore authorized operations
│   │   ├── firebase.ts                # Firebase app & Firestore initialization
│   │   └── firebaseConfig.ts          # Public configuration variables
│   ├── types.ts                       # TypeScript interfaces, enums, & schemas
│   ├── App.tsx                        # Main application router & role switcher
│   ├── main.tsx                       # React DOM root entry
│   └── index.css                      # Tailwind CSS v4 styling rules
├── server.ts                          # Express server with Vite middleware & Gemini API proxy
├── firestore.rules                    # Zero-trust Firestore security rules
├── package.json                       # Dependencies & scripts
├── vite.config.ts                     # Vite build & bundler configuration
├── tsconfig.json                      # TypeScript compiler settings
├── README.md                          # Architecture documentation & setup guide
└── .env.example                       # Required environment variables
## 🌟 Key Features

### 1. 🛡️ Role-Based Access Control (RBAC) & Dedicated Dashboards
The application provides customized experiences for four school user roles:

- **Student Portal**:
  - Personal subject-wise attendance breakdown and percentage indicators.
  - Daily 8-period timetable schedules with assigned classroom locations.
  - Examination circulars, datesheets, and academic notices.
  - Conversational AI assistant for schedule and attendance inquiries.

- **Parent Portal**:
  - Real-time ward attendance monitoring and monthly trends.
  - Direct escalation ticket creation with school administration and faculty.
  - **Zero-Trust Privacy Enforcement**: Parents can only access records for their linked children; unauthorized queries are strictly blocked and audited.

- **Teacher Portal**:
  - 1-click and AI-driven student attendance marking for assigned sections (e.g., Class 10-A, 10-B).
  - Explicit confirmation workflow before committing bulk or AI-suggested attendance updates.
  - Parent escalation resolution and classroom timetable management.

- **Principal Portal**:
  - Institution-wide attendance metrics, daily averages, and class comparison analytics.
  - Critical low-attendance alert triggers (< 75% threshold).
  - System-wide security audit and real-time activity trail (`ACCESS_DENIED` monitoring).

---

### 2. 🤖 Gemini AI Agent & Tool Calling
- **Natural Language Inquiries**: Students and parents can ask natural language questions (e.g., *"What is my attendance rate?"*, *"What class do I have in Period 3 on Tuesday?"*).
- **Authorized Tool Calling**: The AI triggers authorized database lookups (`getAttendance`, `getTimetable`, `getAnnouncements`, `submitAttendanceUpdate`).
- **Action Confirmation**: Attendance alterations require explicit teacher confirmation prior to database commits.
- **Privacy Guardrails**: If a parent inquires about a student other than their ward, the system refuses access and writes a security audit event.

---

### 3. ⚡ Real-Time Firebase Firestore Synchronization
- Real-time listeners (`onSnapshot`) keep rosters, attendance stats, and circulars synchronized across concurrent sessions.
- Comprehensive Firestore security rules prevent cross-tenant and cross-role data leaks.

---

## 🏗️ Architecture & Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Motion, Lucide React, Recharts
- **Backend / API**: Express server with Vite middleware integration
- **AI / LLM**: `@google/genai` (Gemini 2.5 / 2.0 Flash) with structured tool calling
- **Database & Auth**: Firebase Firestore & Firebase Authentication (Google Sign-In + Email/Password + Verified Institutional Personas)

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20+
- npm or yarn

### Installation
1. Clone repository and install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   Copy `.env.example` to `.env` and provide your credentials:
   ```env
   GEMINI_API_KEY=your_gemini_api_key
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
   VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
   VITE_FIREBASE_APP_ID=your_firebase_app_id
   ```

3. Start development server:
   ```bash
   npm run dev
   ```
   The application runs on `http://localhost:3000`.

4. Build for production:
   ```bash
   npm run build
   ```

---

## 🔒 Security & RBAC Matrix

| Role | Attendance Read | Attendance Write | School Analytics | Audit Logs |
| :--- | :---: | :---: | :---: | :---: |
| **Student** | Self Only | ❌ | ❌ | ❌ |
| **Parent** | Linked Ward Only | ❌ | ❌ | ❌ |
| **Teacher** | Assigned Classes | Assigned Classes | Class-Level | ❌ |
| **Principal** | School-Wide | ❌ | Full Access | Full Access |

---

## 📜 License
This project is licensed under the MIT License.

#Working project Link
https://intelligent-school-assistant.vercel.app/


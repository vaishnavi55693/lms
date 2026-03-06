# Full-Stack LMS (YouTube-based)

Production-oriented LMS with three roles (`student`, `instructor`, `admin`) using:

- `backend/`: Node.js + Express + Sequelize + SQLite + JWT
- `frontend/`: React + Vite + React Router

The platform stores only YouTube metadata (`youtube_url`, `youtube_video_id`) and embeds videos via iframe.

## Core Features

- Secure authentication and role-based authorization
- Course Listing page: title, thumbnail, instructor, short description, enroll action
- Course Details page: full description, learning outcomes, total lessons, total duration, enrollment
- Learning page:
  - YouTube iframe player at top
  - Ordered lesson list
  - Progress indicators
  - Next/Previous navigation
  - Mark-complete action that persists progress in backend
- Resume support from last watched lesson
- Progress tracking:
  - completed lessons
  - completion percentage (`completed/total * 100`)
  - backend persistence with `user_id`, `course_id`, `lesson_id`, `status`

## Database Schema

Implemented entities:

- `Users`
- `Courses`
- `Sections`
- `Lessons`
- `Enrollments`
- `Progress`

Lesson rows store metadata only: title, order, YouTube URL/video ID, duration.

## Backend Setup

1. `cd backend`
2. `cp .env.example .env` (or create equivalent manually on Windows)
3. `npm install`
4. `npm run seed`
5. `npm run dev`

Seed users:

- `admin@lms.com / Admin@123`
- `instructor@lms.com / Instructor@123`
- `student@lms.com / Student@123`

## Frontend Setup

1. `cd frontend`
2. `cp .env.example .env` (or create equivalent manually on Windows)
3. `npm install`
4. `npm run dev`

Frontend default URL: `http://localhost:5173`
Backend default URL: `http://localhost:4000`

## API Flow Summary

1. Frontend requests `/api/courses` for listing.
2. Frontend requests `/api/courses/:id` for details, totals, enrollment/progress summary.
3. Student enrolls via `/api/courses/:id/enroll`.
4. Learning page fetches ordered sections/lessons via `/api/courses/:id/learn`.
5. Frontend embeds `https://www.youtube.com/embed/:videoId`.
6. Frontend posts lesson events to `/api/progress` (`in_progress`/`completed`).
7. Backend computes completion metrics and returns updated progress.

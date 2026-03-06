import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { comparePassword, authRequired, hashPassword, requireRole, signToken } from "./auth.js";
import { config } from "./config.js";
import { Course, Enrollment, initDb, Lesson, Progress, Section, User } from "./models.js";
import { extractYoutubeVideoId, secondsToReadable } from "./utils.js";

const app = express();
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const isLocalhost =
        /^http:\/\/localhost:\d+$/i.test(origin) || /^http:\/\/127\.0\.0\.1:\d+$/i.test(origin);
      if (isLocalhost || config.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("CORS blocked for origin."), false);
    }
  })
);
app.use(morgan("dev"));
app.use(express.json());

function summarizeCourse(course, instructorName, totals) {
  return {
    id: course.id,
    title: course.title,
    thumbnailUrl: course.thumbnail_url,
    shortDescription: course.short_description,
    instructorName,
    totalLessons: totals.totalLessons,
    totalDurationSeconds: totals.totalDurationSeconds,
    totalDurationLabel: secondsToReadable(totals.totalDurationSeconds)
  };
}

async function getCourseTotals(courseId) {
  const lessons = await Lesson.findAll({
    include: [{ model: Section, where: { course_id: courseId }, attributes: [] }],
    attributes: ["id", "duration_seconds"]
  });
  const totalLessons = lessons.length;
  const totalDurationSeconds = lessons.reduce((acc, lesson) => acc + lesson.duration_seconds, 0);
  return { totalLessons, totalDurationSeconds };
}

async function getProgressSummary(userId, courseId, totalLessons) {
  const completedCount = await Progress.count({
    where: { user_id: userId, course_id: courseId, status: "completed" }
  });
  const completionPercentage = totalLessons === 0 ? 0 : Math.round((completedCount / totalLessons) * 100);
  const lastCompleted = await Progress.findOne({
    where: { user_id: userId, course_id: courseId, status: "completed" },
    order: [["updatedAt", "DESC"]]
  });
  return {
    completedLessons: completedCount,
    totalLessons,
    completionPercentage,
    lastCompletedLessonId: lastCompleted ? lastCompleted.lesson_id : null
  };
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "learntube-lms-backend" });
});

app.post("/api/auth/register", async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "name, email, and password are required." });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters." });
    }
    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: "Email already in use." });
    }
    const user = await User.create({
      name,
      email,
      password_hash: await hashPassword(password),
      role: "student"
    });
    const token = signToken(user);
    return res.status(201).json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    return next(err);
  }
});

app.post("/api/admin/users", authRequired, requireRole("admin"), async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      return res.status(400).json({ error: "name, email, password, and role are required." });
    }
    if (!["student", "instructor", "admin"].includes(role)) {
      return res.status(400).json({ error: "Invalid role." });
    }
    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: "Email already in use." });
    }
    const user = await User.create({
      name,
      email,
      password_hash: await hashPassword(password),
      role
    });
    return res.status(201).json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    });
  } catch (err) {
    return next(err);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "email and password are required." });
    }
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).json({ error: "Account not found. Please register first." });
    }
    const valid = await comparePassword(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Incorrect password." });
    }
    const token = signToken(user);
    return res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    return next(err);
  }
});

app.get("/api/courses", async (_req, res, next) => {
  try {
    const courses = await Course.findAll({
      include: [{ model: User, as: "instructor", attributes: ["name"] }],
      order: [["id", "ASC"]]
    });
    const payload = [];
    for (const course of courses) {
      const totals = await getCourseTotals(course.id);
      payload.push(summarizeCourse(course, course.instructor?.name || "Unknown", totals));
    }
    return res.json(payload);
  } catch (err) {
    return next(err);
  }
});

app.get("/api/courses/:courseId", authRequired, async (req, res, next) => {
  try {
    const courseId = Number(req.params.courseId);
    const course = await Course.findByPk(courseId, {
      include: [{ model: User, as: "instructor", attributes: ["name", "email"] }]
    });
    if (!course) return res.status(404).json({ error: "Course not found." });

    const totals = await getCourseTotals(courseId);
    const enrollment = await Enrollment.findOne({ where: { user_id: req.user.id, course_id: courseId } });
    const progress = await getProgressSummary(req.user.id, courseId, totals.totalLessons);
    return res.json({
      id: course.id,
      title: course.title,
      thumbnailUrl: course.thumbnail_url,
      shortDescription: course.short_description,
      fullDescription: course.full_description,
      learningOutcomes: course.learning_outcomes || [],
      instructorName: course.instructor?.name || "Unknown",
      totals: {
        totalLessons: totals.totalLessons,
        totalDurationSeconds: totals.totalDurationSeconds,
        totalDurationLabel: secondsToReadable(totals.totalDurationSeconds)
      },
      isEnrolled: Boolean(enrollment),
      progress
    });
  } catch (err) {
    return next(err);
  }
});

app.post("/api/courses/:courseId/enroll", authRequired, requireRole("student"), async (req, res, next) => {
  try {
    const courseId = Number(req.params.courseId);
    const course = await Course.findByPk(courseId);
    if (!course) return res.status(404).json({ error: "Course not found." });
    const [enrollment] = await Enrollment.findOrCreate({
      where: { user_id: req.user.id, course_id: courseId },
      defaults: { status: "enrolled" }
    });
    return res.status(201).json({
      enrollmentId: enrollment.id,
      status: enrollment.status,
      message: "Enrollment successful."
    });
  } catch (err) {
    return next(err);
  }
});

app.get("/api/courses/:courseId/learn", authRequired, async (req, res, next) => {
  try {
    const courseId = Number(req.params.courseId);
    const course = await Course.findByPk(courseId);
    if (!course) return res.status(404).json({ error: "Course not found." });

    const isPrivileged = ["admin", "instructor"].includes(req.user.role);
    if (!isPrivileged) {
      const enrollment = await Enrollment.findOne({ where: { user_id: req.user.id, course_id: courseId } });
      if (!enrollment) return res.status(403).json({ error: "Enroll before accessing lessons." });
    }

    const sections = await Section.findAll({
      where: { course_id: courseId },
      include: [{ model: Lesson, as: "lessons" }],
      order: [
        ["order_number", "ASC"],
        [{ model: Lesson, as: "lessons" }, "order_number", "ASC"]
      ]
    });

    const lessonsFlat = [];
    const structured = sections.map((section) => {
      const lessons = section.lessons.map((lesson) => {
        const item = {
          id: lesson.id,
          title: lesson.title,
          orderNumber: lesson.order_number,
          youtubeVideoId: lesson.youtube_video_id,
          youtubeUrl: lesson.youtube_url,
          durationSeconds: lesson.duration_seconds
        };
        lessonsFlat.push(item);
        return item;
      });
      return {
        id: section.id,
        title: section.title,
        orderNumber: section.order_number,
        lessons
      };
    });

    const progressRows = await Progress.findAll({ where: { user_id: req.user.id, course_id: courseId } });
    const completedLessonIds = progressRows
      .filter((item) => item.status === "completed")
      .map((item) => item.lesson_id);
    const totals = {
      totalLessons: lessonsFlat.length,
      completedLessons: completedLessonIds.length,
      completionPercentage: lessonsFlat.length
        ? Math.round((completedLessonIds.length / lessonsFlat.length) * 100)
        : 0
    };

    const lastActivity = progressRows.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0];
    let resumeLessonId = null;
    if (lastActivity) {
      if (lastActivity.status === "in_progress") {
        resumeLessonId = lastActivity.lesson_id;
      } else {
        const idx = lessonsFlat.findIndex((lesson) => lesson.id === lastActivity.lesson_id);
        const nextLesson = lessonsFlat[idx + 1];
        resumeLessonId = nextLesson ? nextLesson.id : lastActivity.lesson_id;
      }
    } else if (lessonsFlat.length) {
      resumeLessonId = lessonsFlat[0].id;
    }

    return res.json({
      course: { id: course.id, title: course.title },
      sections: structured,
      progress: {
        ...totals,
        completedLessonIds,
        resumeLessonId
      }
    });
  } catch (err) {
    return next(err);
  }
});

app.post("/api/progress", authRequired, requireRole("student"), async (req, res, next) => {
  try {
    const { course_id, lesson_id, status, last_position_seconds } = req.body;
    if (!course_id || !lesson_id || !status) {
      return res.status(400).json({ error: "course_id, lesson_id, and status are required." });
    }
    if (!["in_progress", "completed"].includes(status)) {
      return res.status(400).json({ error: "status must be in_progress or completed." });
    }
    const enrollment = await Enrollment.findOne({ where: { user_id: req.user.id, course_id } });
    if (!enrollment) {
      return res.status(403).json({ error: "You must enroll before updating progress." });
    }

    const lesson = await Lesson.findByPk(lesson_id, { include: [{ model: Section, where: { course_id } }] });
    if (!lesson) return res.status(404).json({ error: "Lesson not found in this course." });

    const [progress] = await Progress.findOrCreate({
      where: { user_id: req.user.id, course_id, lesson_id },
      defaults: {
        status,
        completed_at: status === "completed" ? new Date() : null,
        last_position_seconds: Number(last_position_seconds) || 0
      }
    });

    if (progress.status !== status || status === "completed") {
      progress.status = status;
      progress.last_position_seconds = Number(last_position_seconds) || progress.last_position_seconds;
      progress.completed_at = status === "completed" ? new Date() : null;
      await progress.save();
    }

    const lessonsInCourse = await Lesson.count({
      include: [{ model: Section, where: { course_id } }]
    });
    const completedLessons = await Progress.count({
      where: { user_id: req.user.id, course_id, status: "completed" }
    });
    const completionPercentage = lessonsInCourse
      ? Math.round((completedLessons / lessonsInCourse) * 100)
      : 0;

    if (completionPercentage >= 100 && enrollment.status !== "completed") {
      enrollment.status = "completed";
      await enrollment.save();
    }

    return res.status(201).json({
      user_id: req.user.id,
      course_id,
      lesson_id,
      status: progress.status,
      completedLessons,
      completionPercentage
    });
  } catch (err) {
    return next(err);
  }
});

app.get("/api/courses/:courseId/progress", authRequired, async (req, res, next) => {
  try {
    const courseId = Number(req.params.courseId);
    const lessonsInCourse = await Lesson.count({
      include: [{ model: Section, where: { course_id: courseId } }]
    });
    const completedLessons = await Progress.count({
      where: { user_id: req.user.id, course_id: courseId, status: "completed" }
    });
    const completionPercentage = lessonsInCourse
      ? Math.round((completedLessons / lessonsInCourse) * 100)
      : 0;
    return res.json({
      user_id: req.user.id,
      course_id: courseId,
      completedLessons,
      totalLessons: lessonsInCourse,
      completionPercentage
    });
  } catch (err) {
    return next(err);
  }
});

app.post("/api/instructor/courses", authRequired, requireRole(["instructor", "admin"]), async (req, res, next) => {
  try {
    const { title, thumbnail_url, short_description, full_description, learning_outcomes } = req.body;
    if (!title || !thumbnail_url || !short_description || !full_description) {
      return res.status(400).json({ error: "Missing course fields." });
    }
    const course = await Course.create({
      title,
      thumbnail_url,
      short_description,
      full_description,
      learning_outcomes: Array.isArray(learning_outcomes) ? learning_outcomes : [],
      instructor_id: req.user.id
    });
    return res.status(201).json(course);
  } catch (err) {
    return next(err);
  }
});

app.post(
  "/api/instructor/courses/:courseId/sections",
  authRequired,
  requireRole(["instructor", "admin"]),
  async (req, res, next) => {
    try {
      const courseId = Number(req.params.courseId);
      const course = await Course.findByPk(courseId);
      if (!course) return res.status(404).json({ error: "Course not found." });
      if (req.user.role !== "admin" && course.instructor_id !== req.user.id) {
        return res.status(403).json({ error: "Cannot edit another instructor's course." });
      }
      const { title, order_number } = req.body;
      if (!title || !order_number) return res.status(400).json({ error: "title and order_number required." });
      const section = await Section.create({ title, order_number, course_id: courseId });
      return res.status(201).json(section);
    } catch (err) {
      return next(err);
    }
  }
);

app.post(
  "/api/instructor/sections/:sectionId/lessons",
  authRequired,
  requireRole(["instructor", "admin"]),
  async (req, res, next) => {
    try {
      const sectionId = Number(req.params.sectionId);
      const section = await Section.findByPk(sectionId, { include: [Course] });
      if (!section) return res.status(404).json({ error: "Section not found." });
      const course = section.Course;
      if (req.user.role !== "admin" && course.instructor_id !== req.user.id) {
        return res.status(403).json({ error: "Cannot edit another instructor's course." });
      }

      const { title, order_number, youtube_input, duration_seconds } = req.body;
      const videoId = extractYoutubeVideoId(youtube_input);
      if (!title || !order_number || !videoId || !duration_seconds) {
        return res.status(400).json({ error: "title, order_number, youtube_input, duration_seconds required." });
      }

      const youtubeUrl = `https://www.youtube.com/watch?v=${videoId}`;
      const lesson = await Lesson.create({
        title,
        order_number,
        youtube_video_id: videoId,
        youtube_url: youtubeUrl,
        duration_seconds,
        section_id: sectionId
      });
      return res.status(201).json(lesson);
    } catch (err) {
      return next(err);
    }
  }
);

app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error." });
});

await initDb();

async function startServer() {
  const candidates = config.portCandidates.length ? config.portCandidates : [4001, 4002, 4003, 4010];
  for (const port of candidates) {
    const started = await new Promise((resolve, reject) => {
      const server = app
        .listen(port, () => resolve({ ok: true, server, port }))
        .on("error", (err) => reject(err));
    }).catch((err) => ({ ok: false, err, port }));

    if (started.ok) {
      console.log(`LMS backend running on http://localhost:${started.port}`);
      return;
    }
    if (started.err?.code === "EADDRINUSE") {
      console.warn(`Port ${started.port} is busy. Trying next port...`);
      continue;
    }
    throw started.err;
  }
  throw new Error(`No free port found. Tried: ${candidates.join(", ")}`);
}

await startServer();

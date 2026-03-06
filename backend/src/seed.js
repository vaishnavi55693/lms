import { hashPassword } from "./auth.js";
import { Course, Enrollment, initDb, Lesson, Progress, Section, User } from "./models.js";

async function seed() {
  await initDb();
  await Progress.destroy({ where: {} });
  await Enrollment.destroy({ where: {} });
  await Lesson.destroy({ where: {} });
  await Section.destroy({ where: {} });
  await Course.destroy({ where: {} });
  await User.destroy({ where: {} });

  const admin = await User.create({
    name: "Admin User",
    email: "admin@lms.com",
    password_hash: await hashPassword("Admin@123"),
    role: "admin"
  });

  const instructor = await User.create({
    name: "Jane Instructor",
    email: "instructor@lms.com",
    password_hash: await hashPassword("Instructor@123"),
    role: "instructor"
  });

  const student = await User.create({
    name: "Sam Student",
    email: "student@lms.com",
    password_hash: await hashPassword("Student@123"),
    role: "student"
  });

  const course = await Course.create({
    title: "Modern JavaScript Mastery",
    thumbnail_url:
      "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80",
    short_description: "Build modern JS apps with ESNext, async patterns, and architecture best practices.",
    full_description:
      "A complete course to become productive and confident with modern JavaScript. You will learn language fundamentals, asynchronous workflows, module systems, and how to structure scalable apps.",
    learning_outcomes: [
      "Write cleaner ES6+ JavaScript",
      "Handle async logic with promises and async/await",
      "Design modular and maintainable codebases",
      "Debug and optimize JS applications"
    ],
    instructor_id: instructor.id
  });

  const fundamentals = await Section.create({ title: "Fundamentals", order_number: 1, course_id: course.id });
  const advanced = await Section.create({ title: "Advanced Workflows", order_number: 2, course_id: course.id });

  await Lesson.bulkCreate([
    {
      title: "Course Intro",
      order_number: 1,
      youtube_video_id: "dQw4w9WgXcQ",
      youtube_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      duration_seconds: 420,
      section_id: fundamentals.id
    },
    {
      title: "ES6 Essentials",
      order_number: 2,
      youtube_video_id: "PkZNo7MFNFg",
      youtube_url: "https://www.youtube.com/watch?v=PkZNo7MFNFg",
      duration_seconds: 1500,
      section_id: fundamentals.id
    },
    {
      title: "Async/Await Deep Dive",
      order_number: 1,
      youtube_video_id: "V_Kr9OSfDeU",
      youtube_url: "https://www.youtube.com/watch?v=V_Kr9OSfDeU",
      duration_seconds: 1320,
      section_id: advanced.id
    }
  ]);

  const reactCourse = await Course.create({
    title: "React Frontend Engineering",
    thumbnail_url:
      "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=800&q=80",
    short_description: "Create scalable React apps with hooks, routing, state, and performance tuning.",
    full_description:
      "Hands-on React course focused on production patterns, clean component architecture, and practical optimization techniques for real-world frontend systems.",
    learning_outcomes: [
      "Build component-driven UIs with React",
      "Use routing and client-side navigation effectively",
      "Manage async data and state cleanly",
      "Apply performance best practices"
    ],
    instructor_id: instructor.id
  });

  const reactBasics = await Section.create({
    title: "React Core",
    order_number: 1,
    course_id: reactCourse.id
  });
  const reactApps = await Section.create({
    title: "App Patterns",
    order_number: 2,
    course_id: reactCourse.id
  });

  await Lesson.bulkCreate([
    {
      title: "Why React and JSX",
      order_number: 1,
      youtube_video_id: "Ke90Tje7VS0",
      youtube_url: "https://www.youtube.com/watch?v=Ke90Tje7VS0",
      duration_seconds: 1100,
      section_id: reactBasics.id
    },
    {
      title: "Hooks in Practice",
      order_number: 2,
      youtube_video_id: "TNhaISOUy6Q",
      youtube_url: "https://www.youtube.com/watch?v=TNhaISOUy6Q",
      duration_seconds: 980,
      section_id: reactBasics.id
    },
    {
      title: "Routing and Nested Layouts",
      order_number: 1,
      youtube_video_id: "Ul3y1LXxzdU",
      youtube_url: "https://www.youtube.com/watch?v=Ul3y1LXxzdU",
      duration_seconds: 1250,
      section_id: reactApps.id
    }
  ]);

  const nodeCourse = await Course.create({
    title: "Node.js API Development",
    thumbnail_url:
      "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80",
    short_description: "Design secure REST APIs with Node.js, Express, auth, and database persistence.",
    full_description:
      "A complete backend development course for building robust APIs with authentication, authorization, and maintainable service structure.",
    learning_outcomes: [
      "Create RESTful APIs with Express",
      "Implement JWT authentication and RBAC",
      "Model relational data and enforce integrity",
      "Handle API errors and validation"
    ],
    instructor_id: instructor.id
  });

  const nodeFoundation = await Section.create({
    title: "Backend Foundation",
    order_number: 1,
    course_id: nodeCourse.id
  });
  const nodeSecurity = await Section.create({
    title: "Security and Data",
    order_number: 2,
    course_id: nodeCourse.id
  });

  await Lesson.bulkCreate([
    {
      title: "Express Server Essentials",
      order_number: 1,
      youtube_video_id: "L72fhGm1tfE",
      youtube_url: "https://www.youtube.com/watch?v=L72fhGm1tfE",
      duration_seconds: 1020,
      section_id: nodeFoundation.id
    },
    {
      title: "REST API Routing",
      order_number: 2,
      youtube_video_id: "pKd0Rpw7O48",
      youtube_url: "https://www.youtube.com/watch?v=pKd0Rpw7O48",
      duration_seconds: 1180,
      section_id: nodeFoundation.id
    },
    {
      title: "JWT Auth + Role Guards",
      order_number: 1,
      youtube_video_id: "mbsmsi7l3r4",
      youtube_url: "https://www.youtube.com/watch?v=mbsmsi7l3r4",
      duration_seconds: 1360,
      section_id: nodeSecurity.id
    }
  ]);

  const pythonCourse = await Course.create({
    title: "Python for Data Analysis",
    thumbnail_url:
      "https://images.unsplash.com/photo-1518186233392-c232efbf2373?auto=format&fit=crop&w=800&q=80",
    short_description: "Analyze datasets using Python, pandas, visualization, and practical workflows.",
    full_description:
      "Learn end-to-end data analysis using Python, from cleaning and transformation to exploratory visualizations and actionable reporting.",
    learning_outcomes: [
      "Work with tabular data in pandas",
      "Clean and transform messy datasets",
      "Create visual data stories",
      "Extract insights for decision-making"
    ],
    instructor_id: instructor.id
  });

  const pyIntro = await Section.create({
    title: "Data Basics",
    order_number: 1,
    course_id: pythonCourse.id
  });
  const pyViz = await Section.create({
    title: "Visualization",
    order_number: 2,
    course_id: pythonCourse.id
  });

  await Lesson.bulkCreate([
    {
      title: "Pandas Quick Start",
      order_number: 1,
      youtube_video_id: "vmEHCJofslg",
      youtube_url: "https://www.youtube.com/watch?v=vmEHCJofslg",
      duration_seconds: 1230,
      section_id: pyIntro.id
    },
    {
      title: "Data Cleaning Patterns",
      order_number: 2,
      youtube_video_id: "Dcq6Xfif1C8",
      youtube_url: "https://www.youtube.com/watch?v=Dcq6Xfif1C8",
      duration_seconds: 980,
      section_id: pyIntro.id
    },
    {
      title: "Matplotlib and Seaborn",
      order_number: 1,
      youtube_video_id: "3Xc3CA655Y4",
      youtube_url: "https://www.youtube.com/watch?v=3Xc3CA655Y4",
      duration_seconds: 1150,
      section_id: pyViz.id
    }
  ]);

  await Enrollment.create({ user_id: student.id, course_id: course.id, status: "enrolled" });
  await Enrollment.create({ user_id: student.id, course_id: reactCourse.id, status: "enrolled" });

  console.log("Seed complete.");
  console.log("Admin:", admin.email, "Admin@123");
  console.log("Instructor:", instructor.email, "Instructor@123");
  console.log("Student:", student.email, "Student@123");
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});

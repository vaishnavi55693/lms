import { DataTypes, Sequelize } from "sequelize";
import { config } from "./config.js";

export const sequelize = new Sequelize({
  dialect: "sqlite",
  storage: config.dbPath,
  logging: false
});

export const User = sequelize.define("User", {
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
  password_hash: { type: DataTypes.STRING, allowNull: false },
  role: {
    type: DataTypes.ENUM("student", "instructor", "admin"),
    allowNull: false,
    defaultValue: "student"
  }
});

export const Course = sequelize.define("Course", {
  title: { type: DataTypes.STRING, allowNull: false },
  thumbnail_url: { type: DataTypes.STRING, allowNull: false },
  short_description: { type: DataTypes.TEXT, allowNull: false },
  full_description: { type: DataTypes.TEXT, allowNull: false },
  learning_outcomes: { type: DataTypes.JSON, allowNull: false, defaultValue: [] }
});

export const Section = sequelize.define("Section", {
  title: { type: DataTypes.STRING, allowNull: false },
  order_number: { type: DataTypes.INTEGER, allowNull: false }
});

export const Lesson = sequelize.define("Lesson", {
  title: { type: DataTypes.STRING, allowNull: false },
  order_number: { type: DataTypes.INTEGER, allowNull: false },
  youtube_video_id: { type: DataTypes.STRING, allowNull: false },
  youtube_url: { type: DataTypes.STRING, allowNull: false },
  duration_seconds: { type: DataTypes.INTEGER, allowNull: false, validate: { min: 1 } }
});

export const Enrollment = sequelize.define("Enrollment", {
  status: { type: DataTypes.ENUM("enrolled", "completed"), allowNull: false, defaultValue: "enrolled" }
}, {
  indexes: [{ unique: true, fields: ["user_id", "course_id"] }]
});

export const Progress = sequelize.define("Progress", {
  status: { type: DataTypes.ENUM("in_progress", "completed"), allowNull: false, defaultValue: "in_progress" },
  completed_at: { type: DataTypes.DATE, allowNull: true },
  last_position_seconds: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 }
}, {
  indexes: [{ unique: true, fields: ["user_id", "course_id", "lesson_id"] }]
});

Course.belongsTo(User, { as: "instructor", foreignKey: "instructor_id" });
User.hasMany(Course, { as: "courses", foreignKey: "instructor_id" });

Course.hasMany(Section, { as: "sections", foreignKey: "course_id", onDelete: "CASCADE" });
Section.belongsTo(Course, { foreignKey: "course_id" });

Section.hasMany(Lesson, { as: "lessons", foreignKey: "section_id", onDelete: "CASCADE" });
Lesson.belongsTo(Section, { foreignKey: "section_id" });

Course.belongsToMany(User, { through: Enrollment, foreignKey: "course_id", otherKey: "user_id" });
User.belongsToMany(Course, { through: Enrollment, foreignKey: "user_id", otherKey: "course_id" });

Enrollment.belongsTo(User, { foreignKey: "user_id" });
Enrollment.belongsTo(Course, { foreignKey: "course_id" });
User.hasMany(Enrollment, { foreignKey: "user_id" });
Course.hasMany(Enrollment, { foreignKey: "course_id" });

Progress.belongsTo(User, { foreignKey: "user_id" });
Progress.belongsTo(Course, { foreignKey: "course_id" });
Progress.belongsTo(Lesson, { foreignKey: "lesson_id" });
User.hasMany(Progress, { foreignKey: "user_id" });
Course.hasMany(Progress, { foreignKey: "course_id" });
Lesson.hasMany(Progress, { foreignKey: "lesson_id" });

export async function initDb() {
  await sequelize.sync();
}

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "../api";
import { useAuth } from "../state/AuthContext";

export default function CourseDetailsPage() {
  const { courseId } = useParams();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    if (!token) {
      setLoading(false);
      return;
    }
    apiFetch(`/courses/${courseId}`, { token })
      .then((data) => {
        if (active) setCourse(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [courseId, token]);

  async function enroll() {
    setBusy(true);
    setError("");
    try {
      await apiFetch(`/courses/${courseId}/enroll`, { token, method: "POST" });
      const refreshed = await apiFetch(`/courses/${courseId}`, { token });
      setCourse(refreshed);
      navigate(`/courses/${courseId}/learn`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!token) {
    return (
      <div className="empty-state">
        <p>Please log in to view course details and enroll.</p>
        <Link className="primary-btn" to="/login">
          Login
        </Link>
      </div>
    );
  }

  if (loading) return <p>Loading course details...</p>;
  if (error) return <p className="error">{error}</p>;
  if (!course) return <p>Course not found.</p>;

  return (
    <section className="details-layout">
      <img src={course.thumbnailUrl} alt={course.title} className="details-image" />
      <div>
        <h1>{course.title}</h1>
        <p className="muted">Instructor: {course.instructorName}</p>
        <p>{course.fullDescription}</p>
        <h3>Learning Outcomes</h3>
        <ul>
          {course.learningOutcomes.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <div className="course-meta">
          <span>{course.totals.totalLessons} lessons</span>
          <span>{course.totals.totalDurationLabel}</span>
          <span>Progress: {course.progress.completionPercentage}%</span>
        </div>
        <div className="actions">
          {course.isEnrolled || user.role !== "student" ? (
            <Link className="primary-btn" to={`/courses/${course.id}/learn`}>
              Continue Learning
            </Link>
          ) : (
            <button disabled={busy} className="primary-btn" onClick={enroll}>
              {busy ? "Enrolling..." : "Enroll Now"}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

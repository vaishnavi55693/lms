import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../api";
import { useAuth } from "../state/AuthContext";

export default function CoursesPage() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [enrollingId, setEnrollingId] = useState(null);

  useEffect(() => {
    let active = true;
    const guard = setTimeout(() => {
      if (active) {
        setError("Backend is not responding. Check if backend server is running.");
        setLoading(false);
      }
    }, 10000);

    apiFetch("/courses")
      .then((data) => {
        if (active) setCourses(data);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) {
          clearTimeout(guard);
          setLoading(false);
        }
      });
    return () => {
      active = false;
      clearTimeout(guard);
    };
  }, []);

  async function quickEnroll(courseId) {
    if (!token) {
      navigate("/login");
      return;
    }
    if (user?.role !== "student") {
      navigate(`/courses/${courseId}`);
      return;
    }
    setEnrollingId(courseId);
    setError("");
    try {
      await apiFetch(`/courses/${courseId}/enroll`, { token, method: "POST" });
      navigate(`/courses/${courseId}/learn`);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnrollingId(null);
    }
  }

  if (loading) return <p>Loading courses...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div>
      <h1>Course Catalog</h1>
      <div className="course-grid">
        {courses.map((course) => (
          <article className="course-card" key={course.id}>
            <img src={course.thumbnailUrl} alt={course.title} />
            <div className="course-body">
              <h3>{course.title}</h3>
              <p className="muted">By {course.instructorName}</p>
              <p>{course.shortDescription}</p>
              <div className="course-meta">
                <span>{course.totalLessons} lessons</span>
                <span>{course.totalDurationLabel}</span>
              </div>
              <div className="actions">
                <Link className="primary-btn" to={`/courses/${course.id}`}>
                  View Details
                </Link>
                <button
                  className="secondary-btn"
                  onClick={() => quickEnroll(course.id)}
                  disabled={enrollingId === course.id}
                >
                  {enrollingId === course.id ? "Enrolling..." : "Enroll"}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

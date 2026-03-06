import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { apiFetch } from "../api";
import { useAuth } from "../state/AuthContext";

function flattenLessons(sections) {
  return sections.flatMap((section) =>
    section.lessons.map((lesson) => ({ ...lesson, sectionTitle: section.title, sectionId: section.id }))
  );
}

function durationLabel(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export default function LearningPage() {
  const { courseId } = useParams();
  const { token, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [payload, setPayload] = useState(null);
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let active = true;
    apiFetch(`/courses/${courseId}/learn`, { token })
      .then((data) => {
        if (!active) return;
        setPayload(data);
        setActiveLessonId(data.progress.resumeLessonId);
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

  useEffect(() => {
    if (!activeLessonId || !token) return;
    apiFetch("/progress", {
      token,
      method: "POST",
      body: {
        user_id: user?.id,
        course_id: Number(courseId),
        lesson_id: activeLessonId,
        status: "in_progress"
      }
    }).catch(() => {});
  }, [activeLessonId, courseId, token, user]);

  const lessons = useMemo(() => flattenLessons(payload?.sections || []), [payload]);
  const activeIndex = lessons.findIndex((lesson) => lesson.id === activeLessonId);
  const activeLesson = activeIndex >= 0 ? lessons[activeIndex] : lessons[0];
  const completedSet = useMemo(() => new Set(payload?.progress.completedLessonIds || []), [payload]);

  async function markCompleted(lessonId) {
    setUpdating(true);
    try {
      const summary = await apiFetch("/progress", {
        token,
        method: "POST",
        body: {
          user_id: user?.id,
          course_id: Number(courseId),
          lesson_id: lessonId,
          status: "completed"
        }
      });
      setPayload((prev) => ({
        ...prev,
        progress: {
          ...prev.progress,
          completedLessonIds: Array.from(new Set([...(prev.progress.completedLessonIds || []), lessonId])),
          completedLessons: summary.completedLessons,
          completionPercentage: summary.completionPercentage
        }
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(false);
    }
  }

  function nextLesson() {
    if (activeIndex < lessons.length - 1) setActiveLessonId(lessons[activeIndex + 1].id);
  }

  function previousLesson() {
    if (activeIndex > 0) setActiveLessonId(lessons[activeIndex - 1].id);
  }

  if (loading) return <p>Loading lessons...</p>;
  if (error) return <p className="error">{error}</p>;
  if (!payload || !activeLesson) return <p>No lessons available.</p>;

  return (
    <section className="learn-layout">
      <div className="video-panel">
        <h1>{payload.course.title}</h1>
        <div className="progress-row">
          <div className="progress-track">
            <div style={{ width: `${payload.progress.completionPercentage}%` }} className="progress-fill" />
          </div>
          <span>
            {payload.progress.completedLessons}/{payload.progress.totalLessons} completed (
            {payload.progress.completionPercentage}%)
          </span>
        </div>
        <div className="iframe-wrap">
          <iframe
            src={`https://www.youtube.com/embed/${activeLesson.youtubeVideoId}`}
            title={activeLesson.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        <h3>{activeLesson.title}</h3>
        <p className="muted">
          Section: {activeLesson.sectionTitle} | Duration: {durationLabel(activeLesson.durationSeconds)}
        </p>
        <div className="actions">
          <button className="secondary-btn" onClick={previousLesson} disabled={activeIndex <= 0}>
            Previous
          </button>
          <button
            className="primary-btn"
            onClick={() => markCompleted(activeLesson.id)}
            disabled={completedSet.has(activeLesson.id) || updating}
          >
            {completedSet.has(activeLesson.id) ? "Completed" : updating ? "Saving..." : "Mark Completed"}
          </button>
          <button
            className="secondary-btn"
            onClick={nextLesson}
            disabled={activeIndex === -1 || activeIndex >= lessons.length - 1}
          >
            Next
          </button>
        </div>
      </div>

      <aside className="lesson-sidebar">
        <h3>Lessons</h3>
        <ol>
          {lessons.map((lesson) => (
            <li key={lesson.id}>
              <button
                className={`lesson-item ${lesson.id === activeLesson.id ? "active" : ""}`}
                onClick={() => setActiveLessonId(lesson.id)}
              >
                <div>
                  <strong>{lesson.title}</strong>
                  <p className="muted">{lesson.sectionTitle}</p>
                </div>
                <span className={completedSet.has(lesson.id) ? "done" : "pending"}>
                  {completedSet.has(lesson.id) ? "Done" : "Pending"}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </aside>
    </section>
  );
}

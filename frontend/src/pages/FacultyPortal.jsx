import { useEffect, useState } from "react";
import {
  Award,
  Check,
  ChevronRight,
  MessageSquare,
  ShieldCheck,
  Target,
  Users,
  X,
} from "lucide-react";
import {
  createFacultyEvaluation,
  getFacultyOverview,
  reviewFacultyApproval,
} from "../services/campusflowApi";
import "./FacultyPortal.css";

export default function FacultyPortal({ token, notify }) {
  const [data, setData] = useState(null);
  const [review, setReview] = useState(null);
  const [evalModal, setEvalModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const load = () =>
    getFacultyOverview(token)
      .then(setData)
      .catch((error) => notify(error.message));
  useEffect(() => {
    load();
  }, [token]);
  if (!data)
    return (
      <div className="panel faculty-loading">Loading faculty workspace…</div>
    );
  const pending = data.approvals.filter(
    (item) => item.status === "Pending",
  ).length;
  const average = data.evaluations.length
    ? Math.round(
        data.evaluations.reduce((sum, item) => sum + item.score, 0) /
          data.evaluations.length,
      )
    : 0;
  const submitReview = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await reviewFacultyApproval(
        review.id,
        {
          status: review.status,
          feedback: form.get("feedback"),
          score: Number(form.get("score")),
        },
        token,
      );
      setReview(null);
      await load();
      notify(`${review.status} review saved`);
    } catch (error) {
      notify(error.message);
    } finally {
      setSaving(false);
    }
  };
  const submitDirectEval = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await createFacultyEvaluation(
        {
          project_id: Number(form.get("project_id")) || 1,
          score: Number(form.get("score")),
          feedback: String(form.get("feedback") || "").trim(),
        },
        token,
      );
      setEvalModal(false);
      await load();
      notify("Evaluation recorded");
    } catch (error) {
      notify(error.message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <section className="faculty-page">
      <div className="faculty-hero panel">
        <div>
          <span className="eyebrow">FACULTY PORTAL</span>
          <h2>Review progress with confidence.</h2>
          <p>
            Assigned projects, milestone decisions, and evaluation evidence in
            one academic review workspace.
          </p>
        </div>
        <div className="faculty-badge">
          <Award size={18} />
          <span>
            <strong>{data.faculty.name}</strong>
            <small>Faculty reviewer</small>
          </span>
        </div>
      </div>
      <div className="faculty-metrics">
        <Metric
          icon={Target}
          value={data.projects.length}
          label="Assigned projects"
        />
        <Metric icon={ShieldCheck} value={pending} label="Pending reviews" />
        <Metric
          icon={Award}
          value={average ? `${average}%` : "—"}
          label="Average evaluation"
        />
        <Metric
          icon={Users}
          value={data.team_progress.length}
          label="Team members"
        />
      </div>
      <div className="faculty-grid">
        <section className="panel faculty-section">
          <div className="faculty-heading">
            <div>
              <span className="eyebrow">ASSIGNED PROJECTS</span>
              <h3>Project health overview</h3>
            </div>
            <span className="faculty-count">
              {data.projects.length} workspaces
            </span>
          </div>
          <div className="faculty-projects">
            {data.projects.map((project) => (
              <article className="faculty-project" key={project.id}>
                <div className="project-mark">
                  <Target size={15} />
                </div>
                <div>
                  <strong>{project.name}</strong>
                  <small>
                    {project.status} · Target {project.target_date || "Not set"}
                  </small>
                </div>
                <div className="project-score">
                  <b>{project.health_score}</b>
                  <small>health</small>
                </div>
                <ChevronRight size={15} className="muted-icon" />
              </article>
            ))}
          </div>
        </section>
        <section className="panel faculty-section">
          <div className="faculty-heading">
            <div>
              <span className="eyebrow">TEAM COMPARISON</span>
              <h3>Progress by contributor</h3>
            </div>
            <Users size={16} className="muted-icon" />
          </div>
          <div className="team-progress-list">
            {data.team_progress.map((member) => (
              <div className="faculty-team-row" key={member.initials}>
                <span
                  className="faculty-avatar"
                  style={{
                    background: `${member.color}18`,
                    color: member.color,
                  }}
                >
                  {member.initials}
                </span>
                <div className="faculty-team-main">
                  <div>
                    <strong>{member.name}</strong>
                    <span>
                      {member.completed_tasks}/{member.total_tasks} tasks
                      complete
                    </span>
                  </div>
                  <i>
                    <em
                      style={{
                        width: `${member.progress}%`,
                        background: member.color,
                      }}
                    />
                  </i>
                </div>
                <b>{member.progress}%</b>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="panel faculty-section">
        <div className="faculty-heading">
          <div>
            <span className="eyebrow">MILESTONE REVIEW QUEUE</span>
            <h3>Approve, request changes, or reject</h3>
          </div>
          <MessageSquare size={16} className="muted-icon" />
        </div>
        <div className="review-list">
          {data.approvals.length ? (
            data.approvals.map((item) => (
              <div className="review-item" key={item.id}>
                <div className="review-item-head">
                  <div>
                    <strong>Task #{item.task_id} milestone submission</strong>
                    <small>{item.status} · Submitted for faculty review</small>
                  </div>
                  <Status status={item.status} />
                </div>
                <p>{item.feedback || "No feedback has been added yet."}</p>
                <div className="review-actions">
                  <button
                    className="review-btn approve"
                    onClick={() => setReview({ ...item, status: "Approved" })}
                  >
                    <Check size={13} /> Approve
                  </button>
                  <button
                    className="review-btn changes"
                    onClick={() =>
                      setReview({ ...item, status: "Changes requested" })
                    }
                  >
                    Request changes
                  </button>
                  <button
                    className="review-btn reject"
                    onClick={() => setReview({ ...item, status: "Rejected" })}
                  >
                    <X size={13} /> Reject
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="faculty-empty">
              No milestone submissions are waiting for review.
            </div>
          )}
        </div>
      </section>
      <section className="panel faculty-section">
        <div className="faculty-heading">
          <div>
            <span className="eyebrow">EVALUATION HISTORY</span>
            <h3>Marks and faculty feedback</h3>
          </div>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => setEvalModal(true)}
          >
            <Award size={15} /> Add evaluation
          </button>
        </div>
        {data.evaluations.length ? (
          <div className="evaluation-list">
            {data.evaluations.map((item) => (
              <div className="evaluation-row" key={item.id}>
                <span>Task #{item.task_id || "Project"}</span>
                <strong>{item.score}/100</strong>
                <p>{item.feedback || "No written feedback."}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="faculty-empty">
            Reviewed scores will appear here after a milestone decision.
          </div>
        )}
      </section>
      <div className="faculty-grid">
        <section className="panel faculty-section">
          <div className="faculty-heading">
            <div>
              <span className="eyebrow">RISK VISIBILITY</span>
              <h3>Tracked project risks</h3>
            </div>
            <span className="faculty-count">{data.risks?.length || 0} risks</span>
          </div>
          {data.risks?.length ? (
            <div className="review-list">
              {data.risks.map((risk, idx) => (
                <div className="review-item" key={`${risk.title}-${idx}`}>
                  <div className="review-item-head">
                    <strong>{risk.title}</strong>
                    <Status status={risk.response} />
                  </div>
                  <small>
                    Owner: {risk.owner} · Impact: {risk.impact} · Probability:{" "}
                    {risk.probability}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <div className="faculty-empty">No open risks reported.</div>
          )}
        </section>
        <section className="panel faculty-section">
          <div className="faculty-heading">
            <div>
              <span className="eyebrow">ACTIVITY HISTORY</span>
              <h3>Recent student updates</h3>
            </div>
            <span className="faculty-count">
              {data.activity?.length || 0} events
            </span>
          </div>
          {data.activity?.length ? (
            <div className="review-list">
              {data.activity.map((ev, idx) => (
                <div className="review-item" key={`${ev.actor}-${idx}`}>
                  <strong>{ev.actor}</strong> {ev.message}
                  <small style={{ display: "block" }}>{ev.time_label}</small>
                </div>
              ))}
            </div>
          ) : (
            <div className="faculty-empty">No recent activity recorded.</div>
          )}
        </section>
      </div>
      {review && (
        <div className="modal-backdrop" onMouseDown={() => setReview(null)}>
          <form
            className="task-modal faculty-review-modal"
            onSubmit={submitReview}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">FACULTY DECISION</span>
                <h2>{review.status}</h2>
              </div>
              <button
                type="button"
                className="close-btn"
                onClick={() => setReview(null)}
              >
                <X size={18} />
              </button>
            </div>
            <label>
              Evaluation score (0–100)
              <input
                name="score"
                type="number"
                min="0"
                max="100"
                defaultValue={review.score || 85}
                required
              />
            </label>
            <label>
              Feedback
              <textarea
                name="feedback"
                defaultValue={review.feedback || ""}
                placeholder="Give the team clear, actionable feedback…"
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setReview(null)}
              >
                Cancel
              </button>
              <button className="primary-btn" disabled={saving}>
                {saving ? "Saving…" : "Save decision"}
              </button>
            </div>
          </form>
        </div>
      )}
      {evalModal && (
        <div className="modal-backdrop" onMouseDown={() => setEvalModal(false)}>
          <form
            className="task-modal faculty-review-modal"
            onSubmit={submitDirectEval}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">FACULTY EVALUATION</span>
                <h2>Record project marks</h2>
              </div>
              <button
                type="button"
                className="close-btn"
                onClick={() => setEvalModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <label>
              Project
              <select
                name="project_id"
                defaultValue={data.projects[0]?.id || 1}
              >
                {data.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Evaluation score (0–100)
              <input
                name="score"
                type="number"
                min="0"
                max="100"
                defaultValue={88}
                required
              />
            </label>
            <label>
              Feedback
              <textarea
                name="feedback"
                placeholder="Write constructive academic evaluation feedback…"
                required
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setEvalModal(false)}
              >
                Cancel
              </button>
              <button className="primary-btn" disabled={saving}>
                {saving ? "Saving…" : "Save evaluation"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

function Metric({ icon: Icon, value, label }) {
  const submitDirectEval = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await createFacultyEvaluation(
        {
          project_id: Number(form.get("project_id")) || 1,
          score: Number(form.get("score")),
          feedback: String(form.get("feedback") || "").trim(),
        },
        token,
      );
      setEvalModal(false);
      await load();
      notify("Evaluation recorded");
    } catch (error) {
      notify(error.message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="faculty-metric">
      <span>
        <Icon size={15} />
      </span>
      <strong>{value}</strong>
      <small>{label}</small>
    </div>
  );
}
function Status({ status }) {
  const submitDirectEval = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await createFacultyEvaluation(
        {
          project_id: Number(form.get("project_id")) || 1,
          score: Number(form.get("score")),
          feedback: String(form.get("feedback") || "").trim(),
        },
        token,
      );
      setEvalModal(false);
      await load();
      notify("Evaluation recorded");
    } catch (error) {
      notify(error.message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <span
      className={`status-pill ${status.toLowerCase().replaceAll(" ", "-")}`}
    >
      <i />
      {status}
    </span>
  );
}

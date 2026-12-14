import { useEffect, useState } from "react";
import {
  ArrowDownToLine,
  ArrowLeft,
  CalendarDays,
  Check,
  Clock3,
  FileText,
  MessageSquare,
  Plus,
  ShieldCheck,
  Target,
  Users,
  X,
} from "lucide-react";
import {
  createProjectMilestone,
  downloadTaskFile,
  getProjectDetail,
  updateMilestone,
} from "../services/campusflowApi";
import "./ProjectDetail.css";

export default function ProjectDetail({
  projectId,
  token,
  role,
  notify,
  onBack,
}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [milestoneName, setMilestoneName] = useState("");
  const [milestoneDate, setMilestoneDate] = useState("");

  const load = () => {
    if (!projectId) return;
    getProjectDetail(projectId, token)
      .then((res) => {
        setData(res);
        setError("");
      })
      .catch((e) => setError(e.message));
  };

  useEffect(() => {
    load();
  }, [projectId, token]);

  const addMilestone = async (e) => {
    e.preventDefault();
    if (!milestoneName.trim()) return;
    try {
      await createProjectMilestone(
        projectId,
        {
          name: milestoneName.trim(),
          due_date: milestoneDate.trim() || "TBD",
        },
        token,
      );
      setMilestoneName("");
      setMilestoneDate("");
      load();
      notify?.("Milestone added");
    } catch (err) {
      notify?.(err.message);
    }
  };

  const reviewMilestone = async (id, status) => {
    try {
      await updateMilestone(id, { status }, token);
      load();
      notify?.(`Milestone ${status.toLowerCase()}`);
    } catch (err) {
      notify?.(err.message);
    }
  };

  if (error) return <div className="panel empty-state">{error}</div>;
  if (!data)
    return <div className="panel project-loading">Loading project detail…</div>;

  const { project, task_summary } = data;
  const canReviewMilestones = role === "faculty" || role === "admin";

  return (
    <section className="project-detail">
      <button className="back-link" onClick={onBack}>
        <ArrowLeft size={15} /> Back to operations
      </button>
      <div className="project-hero">
        <div>
          <span className="eyebrow">PROJECT DETAIL</span>
          <h2>{project.name}</h2>
          <p>
            {project.description ||
              "Everything your team needs to move this project from plan to final demo."}
          </p>
          <small style={{ color: "var(--muted)" }}>
            Faculty advisor: <strong>{project.faculty_name || "Unassigned"}</strong>
          </small>
        </div>
        <div className="project-health">
          <strong>{project.health_score}</strong>
          <span>health score</span>
          <b>{project.status}</b>
        </div>
      </div>

      <div className="detail-stats">
        <span>
          <Target size={15} />
          <small>Target date</small>
          <b>{project.target_date || "Not set"}</b>
        </span>
        <span>
          <Check size={15} />
          <small>Tasks completed</small>
          <b>
            {task_summary?.completed ?? 0}/{task_summary?.total ?? data.tasks.length}
          </b>
        </span>
        <span>
          <Users size={15} />
          <small>Team members</small>
          <b>{data.team.length}</b>
        </span>
        <span>
          <ShieldCheck size={15} />
          <small>Faculty reviews</small>
          <b>{data.faculty_feedback.length}</b>
        </span>
      </div>

      <div className="detail-columns">
        <div className="detail-main">
          <section className="panel detail-block">
            <div className="detail-heading">
              <div>
                <span className="eyebrow">MILESTONES</span>
                <h3>Project timeline</h3>
              </div>
              <CalendarDays size={17} className="muted-icon" />
            </div>
            <div className="timeline">
              {data.milestones.length ? (
                data.milestones.map((milestone, index) => (
                  <div className="timeline-row" key={milestone.id || milestone.name}>
                    <span
                      className={`timeline-marker ${
                        milestone.status === "Completed" ||
                        milestone.status === "Approved"
                          ? "complete"
                          : milestone.status === "In progress"
                            ? "current"
                            : ""
                      }`}
                    >
                      {milestone.status === "Completed" ||
                      milestone.status === "Approved" ? (
                        <Check size={12} />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <div style={{ flex: 1 }}>
                      <strong>{milestone.name}</strong>
                      <small>
                        {milestone.status} · {milestone.date}
                      </small>
                    </div>
                    {canReviewMilestones && milestone.id && (
                      <div style={{ display: "flex", gap: "6px" }}>
                        <button
                          type="button"
                          className="secondary-btn"
                          style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                          onClick={() => reviewMilestone(milestone.id, "Approved")}
                        >
                          <Check size={12} /> Approve
                        </button>
                        <button
                          type="button"
                          className="danger-btn"
                          style={{ padding: "4px 8px", fontSize: "0.75rem" }}
                          onClick={() => reviewMilestone(milestone.id, "Rejected")}
                        >
                          <X size={12} /> Reject
                        </button>
                      </div>
                    )}
                    {index < data.milestones.length - 1 && <i />}
                  </div>
                ))
              ) : (
                <div className="side-empty">No milestones added yet.</div>
              )}
            </div>
            <form
              onSubmit={addMilestone}
              style={{
                display: "flex",
                gap: "8px",
                marginTop: "14px",
                flexWrap: "wrap",
              }}
            >
              <input
                value={milestoneName}
                onChange={(e) => setMilestoneName(e.target.value)}
                placeholder="Add milestone…"
                style={{ flex: 2, minWidth: "150px" }}
              />
              <input
                value={milestoneDate}
                onChange={(e) => setMilestoneDate(e.target.value)}
                placeholder="Date (e.g. Dec 18)"
                style={{ flex: 1, minWidth: "110px" }}
              />
              <button className="secondary-btn">
                <Plus size={14} /> Add
              </button>
            </form>
          </section>

          <section className="panel detail-block">
            <div className="detail-heading">
              <div>
                <span className="eyebrow">DELIVERY</span>
                <h3>Project tasks</h3>
              </div>
              <span className="detail-count">{data.tasks.length} tracked</span>
            </div>
            <div className="detail-task-list">
              {data.tasks.length ? (
                data.tasks.slice(0, 8).map((task) => (
                  <div className="detail-task" key={task.id}>
                    <span className="task-check" />
                    <span>
                      <strong>{task.title}</strong>
                      <small>
                        {task.owner} · Due {task.due} · {task.priority}
                      </small>
                    </span>
                    <Status value={task.status} />
                  </div>
                ))
              ) : (
                <div className="side-empty">No tasks linked to this project yet.</div>
              )}
            </div>
          </section>
        </div>

        <aside className="detail-side">
          <section className="panel detail-block">
            <div className="detail-heading">
              <div>
                <span className="eyebrow">TEAM</span>
                <h3>Contributors</h3>
              </div>
              <Users size={17} className="muted-icon" />
            </div>
            {data.team.length ? (
              data.team.map((member) => (
                <div className="member-row" key={member.initials}>
                  <span
                    className="member-avatar"
                    style={{ background: `${member.color}18`, color: member.color }}
                  >
                    {member.initials}
                  </span>
                  <span>
                    <strong>{member.name}</strong>
                    <small>{member.role}</small>
                  </span>
                  <b>{member.allocation}%</b>
                </div>
              ))
            ) : (
              <div className="side-empty">No team members assigned yet.</div>
            )}
          </section>

          <section className="panel detail-block">
            <div className="detail-heading">
              <div>
                <span className="eyebrow">DOCUMENTS</span>
                <h3>Project files</h3>
              </div>
              <FileText size={17} className="muted-icon" />
            </div>
            {data.documents.length ? (
              data.documents.map((doc) => (
                <div
                  className="document-row"
                  key={doc.id}
                  style={{ justifyContent: "space-between" }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <FileText size={15} />
                    <span>
                      <strong>{doc.name}</strong>
                      <small>{Math.ceil(doc.size_bytes / 1024)} KB</small>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Download ${doc.name}`}
                    onClick={() =>
                      downloadTaskFile(doc.id, doc.name, token).catch((err) =>
                        notify?.(err.message),
                      )
                    }
                  >
                    <ArrowDownToLine size={14} />
                  </button>
                </div>
              ))
            ) : (
              <div className="side-empty">No documents uploaded yet.</div>
            )}
          </section>

          <section className="panel detail-block">
            <div className="detail-heading">
              <div>
                <span className="eyebrow">FACULTY FEEDBACK</span>
                <h3>Review history</h3>
              </div>
              <MessageSquare size={17} className="muted-icon" />
            </div>
            {data.faculty_feedback.length ? (
              data.faculty_feedback.map((review) => (
                <div className="feedback-row" key={review.id}>
                  <Status value={review.status} />
                  <p>{review.feedback || "No written feedback yet."}</p>
                </div>
              ))
            ) : (
              <div className="side-empty">No faculty feedback yet.</div>
            )}
          </section>
        </aside>
      </div>

      <section className="panel detail-block activity-block">
        <div className="detail-heading">
          <div>
            <span className="eyebrow">ACTIVITY</span>
            <h3>Recent project history</h3>
          </div>
          <Clock3 size={17} className="muted-icon" />
        </div>
        {data.activity.length ? (
          data.activity.map((event, index) => (
            <div className="history-row" key={`${event.actor}-${index}`}>
              <span className="history-dot" />
              <span>
                <strong>{event.actor}</strong> {event.message}
              </span>
              <small>{event.time_label}</small>
            </div>
          ))
        ) : (
          <div className="side-empty">No activity recorded yet.</div>
        )}
      </section>
    </section>
  );
}

function Status({ status, value }) {
  const current = status ?? value ?? "Unknown";
  return (
    <span className={`status-pill ${current.toLowerCase().replace(" ", "-")}`}>
      <i />
      {current}
    </span>
  );
}

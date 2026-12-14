import { CalendarDays, CheckCircle2, Clock3, AlertTriangle } from "lucide-react";

export default function CalendarPage({ tasks = [], summary, onOpenPlan }) {
  const rows = tasks.map((row) =>
    Array.isArray(row)
      ? {
          id: row[0],
          title: row[1],
          owner: row[2],
          due: row[3],
          status: row[4],
          priority: row[6] || "Normal",
        }
      : row,
  );
  const completed = rows.filter((t) => ["Done", "Completed"].includes(t.status));
  const pending = rows.filter((t) => !["Done", "Completed"].includes(t.status));
  const targetDate = summary?.target_date
    ? new Date(`${summary.target_date}T00:00:00`).toLocaleDateString([], {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Not set";

  return (
    <section className="detail-layout">
      <div className="panel full-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">MILESTONE CALENDAR</span>
            <h2>Schedule & upcoming deadlines</h2>
          </div>
          <button type="button" className="secondary-btn" onClick={onOpenPlan}>
            Open task board
          </button>
        </div>

        <div className="metric-grid" style={{ marginBottom: "20px" }}>
          <div className="metric-card">
            <div className="metric-top">
              <span className="metric-icon" style={{ color: "#6d5dfc", background: "#6d5dfc14" }}>
                <CalendarDays size={17} />
              </span>
              <span className="metric-label">Target milestone</span>
            </div>
            <div className="metric-value">{targetDate}</div>
            <div className="metric-detail">
              {summary?.days_to_milestone ?? "—"} days remaining
            </div>
          </div>
          <div className="metric-card">
            <div className="metric-top">
              <span className="metric-icon" style={{ color: "#ed8b45", background: "#ed8b4514" }}>
                <Clock3 size={17} />
              </span>
              <span className="metric-label">Upcoming tasks</span>
            </div>
            <div className="metric-value">{pending.length}</div>
            <div className="metric-detail">Active items with due dates</div>
          </div>
          <div className="metric-card">
            <div className="metric-top">
              <span className="metric-icon" style={{ color: "#db6570", background: "#db657014" }}>
                <AlertTriangle size={17} />
              </span>
              <span className="metric-label">Overdue tasks</span>
            </div>
            <div className="metric-value">{summary?.overdue_tasks ?? 0}</div>
            <div className="metric-detail">Requires immediate attention</div>
          </div>
          <div className="metric-card">
            <div className="metric-top">
              <span className="metric-icon" style={{ color: "#33a27f", background: "#33a27f14" }}>
                <CheckCircle2 size={17} />
              </span>
              <span className="metric-label">Completed</span>
            </div>
            <div className="metric-value">{completed.length}</div>
            <div className="metric-detail">Delivered on schedule</div>
          </div>
        </div>

        <div className="panel-heading">
          <div>
            <span className="eyebrow">TIMELINE</span>
            <h3>Scheduled tasks</h3>
          </div>
        </div>
        {rows.length ? (
          <div className="task-list">
            {rows.map((task) => {
              const isDone = ["Done", "Completed"].includes(task.status);
              const isUrgent =
                !isDone && ["Today", "Tomorrow"].includes(task.due);
              return (
                <div className="task-row" key={task.id}>
                  <span className="avatar avatar-small" style={{ background: "#6d5dfc18", color: "#6d5dfc" }}>
                    {task.owner}
                  </span>
                  <span style={{ flex: 1 }}>
                    <strong>{task.title}</strong>
                    <small style={{ display: "block", color: "var(--muted)" }}>
                      Due {task.due} · Priority {task.priority}
                      {isUrgent ? " · Due soon" : ""}
                    </small>
                  </span>
                  <span className={`status-pill ${task.status.toLowerCase().replace(" ", "-")}`}>
                    <i />
                    {task.status}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            No scheduled tasks yet. Add tasks in the Project plan to populate the calendar.
          </div>
        )}
      </div>
    </section>
  );
}

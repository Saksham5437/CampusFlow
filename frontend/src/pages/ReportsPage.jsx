import { useEffect, useState } from "react";
import {
  ArrowDownToLine,
  Award,
  BarChart3,
  FileSpreadsheet,
  FolderKanban,
  Printer,
  RefreshCw,
} from "lucide-react";
import { downloadCsvReport, getReportsSummary } from "../services/campusflowApi";

const EXPORTS = [
  {
    key: "tasks",
    title: "Automated task report",
    description: "All tasks with owner, due date, status, and priority.",
    endpoint: "/reports/tasks.csv",
    filename: "campusflow-tasks-report.csv",
    icon: FileSpreadsheet,
  },
  {
    key: "projects",
    title: "Project summary report",
    description: "Project status, health score, target date, and description.",
    endpoint: "/reports/projects.csv",
    filename: "campusflow-project-summary.csv",
    icon: FolderKanban,
  },
  {
    key: "weekly",
    title: "Weekly progress report",
    description: "Team member task completion percentages and allocations.",
    endpoint: "/reports/weekly-progress.csv",
    filename: "campusflow-weekly-progress.csv",
    icon: BarChart3,
  },
  {
    key: "evaluations",
    title: "Faculty evaluation report",
    description: "Recorded faculty scores, feedback, and timestamps.",
    endpoint: "/reports/faculty-evaluations.csv",
    filename: "campusflow-faculty-evaluations.csv",
    icon: Award,
  },
];

export default function ReportsPage({ token, notify }) {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      setSummary(await getReportsSummary(token));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const handleExport = async (item) => {
    setExporting(item.key);
    try {
      await downloadCsvReport(item.endpoint, item.filename, token);
      notify(`Exported ${item.filename}`);
    } catch (err) {
      notify(err.message);
    } finally {
      setExporting("");
    }
  };

  return (
    <section className="detail-layout">
      <div className="panel full-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">REPORTS & EXPORTS</span>
            <h2>Academic & operational reports</h2>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button type="button" className="secondary-btn" onClick={load}>
              <RefreshCw size={15} /> Refresh
            </button>
            <button
              type="button"
              className="primary-btn"
              onClick={() => window.print()}
            >
              <Printer size={15} /> Printable view
            </button>
          </div>
        </div>

        <div className="ops-grid" style={{ marginBottom: "24px" }}>
          {EXPORTS.map((item) => {
            const Icon = item.icon;
            return (
              <div className="ops-card" key={item.key}>
                <span className="ops-icon purple">
                  <Icon size={17} />
                </span>
                <strong style={{ fontSize: "1rem" }}>{item.title}</strong>
                <p>{item.description}</p>
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={exporting === item.key}
                  onClick={() => handleExport(item)}
                >
                  <ArrowDownToLine size={14} />
                  {exporting === item.key ? "Exporting…" : "Export CSV"}
                </button>
              </div>
            );
          })}
        </div>

        {loading ? (
          <div className="empty-state">Loading printable report summary…</div>
        ) : error ? (
          <div className="empty-state">{error}</div>
        ) : summary ? (
          <div className="printable-report">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">PRINTABLE SUMMARY</span>
                <h3>Weekly & faculty evaluation snapshot</h3>
              </div>
              <small style={{ color: "var(--muted)" }}>
                Generated {new Date(summary.generated_at).toLocaleString()}
              </small>
            </div>

            <div className="ops-table" style={{ marginBottom: "20px" }}>
              <h4 style={{ marginBottom: "10px" }}>Team weekly progress</h4>
              {summary.weekly_progress?.length ? (
                summary.weekly_progress.map((member) => (
                  <div className="ops-row" key={member.initials}>
                    <span>
                      <strong>{member.name}</strong> ({member.role})
                    </span>
                    <span>
                      {member.completed_tasks}/{member.total_tasks} tasks
                    </span>
                    <strong>{member.completion_pct}%</strong>
                  </div>
                ))
              ) : (
                <div className="empty-state">No team progress records yet.</div>
              )}
            </div>

            <div className="ops-table">
              <h4 style={{ marginBottom: "10px" }}>Faculty evaluations</h4>
              {summary.evaluations?.length ? (
                summary.evaluations.map((ev) => (
                  <div className="ops-row" key={ev.id}>
                    <span>Task #{ev.task_id || "Project"}</span>
                    <strong>{ev.score}/100</strong>
                    <span className="ops-muted">
                      {ev.feedback || "No written feedback."}
                    </span>
                  </div>
                ))
              ) : (
                <div className="empty-state">
                  No faculty evaluations recorded yet.
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

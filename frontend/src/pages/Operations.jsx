import { useEffect, useState } from "react";
import {
  ArrowDownToLine,
  ArrowUpRight,
  Bell,
  ClipboardCheck,
  Edit3,
  FileText,
  History,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import {
  createCampusFlowProject,
  deleteCampusFlowProject,
  downloadCsvReport,
  getCampusFlowTeam,
  getFacultyOptions,
  getOperationsData,
  updateCampusFlowProject,
} from "../services/campusflowApi";
import "./Operations.css";
import "./OperationsExtra.css";

export default function Operations({
  token,
  role,
  notify,
  onOpenProject,
  onProjectsChanged,
}) {
  const [data, setData] = useState({
    projects: [],
    approvals: [],
    notifications: [],
    audit: [],
  });
  const [team, setTeam] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [projectName, setProjectName] = useState("");
  const [editor, setEditor] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [ops, teamRows, facultyRows] = await Promise.all([
        getOperationsData(token),
        getCampusFlowTeam(token).catch(() => []),
        getFacultyOptions(token).catch(() => []),
      ]);
      setData(ops);
      setTeam(teamRows);
      setFacultyList(facultyRows);
    } catch {
      notify("Unable to load operations data");
    }
  };

  useEffect(() => {
    load();
  }, [token]);

  const quickCreate = async (event) => {
    event.preventDefault();
    if (!projectName.trim()) {
      notify("Project name is required");
      return;
    }
    try {
      await createCampusFlowProject({ name: projectName.trim() }, token);
      setProjectName("");
      await load();
      onProjectsChanged?.();
      notify("Project created successfully");
    } catch (error) {
      notify(error.message);
    }
  };

  const saveProjectModal = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    if (!name) {
      notify("Project name is required");
      return;
    }
    const memberIds = form.getAll("member_ids").map((val) => Number(val));
    const facultyVal = form.get("faculty_id");
    const payload = {
      name,
      description: String(form.get("description") || "").trim(),
      status: String(form.get("status") || "On track"),
      target_date: String(form.get("target_date") || "").trim() || null,
      faculty_id: facultyVal ? Number(facultyVal) : null,
      member_ids: memberIds,
    };
    setSaving(true);
    try {
      if (editor?.id) {
        await updateCampusFlowProject(editor.id, payload, token);
        notify("Project updated");
      } else {
        await createCampusFlowProject(payload, token);
        notify("Project created");
      }
      setEditor(null);
      await load();
      onProjectsChanged?.();
    } catch (error) {
      notify(error.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmRemoveProject = async () => {
    if (!confirmDelete) return;
    try {
      await deleteCampusFlowProject(confirmDelete.id, token);
      setConfirmDelete(null);
      await load();
      onProjectsChanged?.();
      notify("Project deleted");
    } catch (error) {
      notify(error.message);
    }
  };

  const handleExportTasks = async () => {
    try {
      await downloadCsvReport(
        "/reports/tasks.csv",
        "campusflow-tasks-report.csv",
        token,
      );
      notify("Task report exported");
    } catch (error) {
      notify(error.message);
    }
  };

  return (
    <section className="detail-layout">
      <div className="panel full-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">PRODUCTION OPERATIONS</span>
            <h2>Manage the workspace</h2>
          </div>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="secondary-btn"
              onClick={handleExportTasks}
            >
              <ArrowDownToLine size={15} /> Export task report
            </button>
            <button
              type="button"
              className="primary-btn"
              onClick={() =>
                setEditor({
                  name: "",
                  description: "",
                  status: "On track",
                  target_date: "",
                  faculty_id: facultyList[0]?.id || "",
                })
              }
            >
              <Plus size={15} /> New project
            </button>
          </div>
        </div>
        <div className="ops-grid">
          <div className="ops-card">
            <span className="ops-icon purple">
              <FileText size={17} />
            </span>
            <strong>{data.projects.length}</strong>
            <small>Projects in workspace</small>
            <form onSubmit={quickCreate}>
              <input
                value={projectName}
                onChange={(event) => setProjectName(event.target.value)}
                placeholder="New project name"
                aria-label="New project name"
              />
              <button className="primary-btn">
                <Plus size={14} /> Create
              </button>
            </form>
          </div>
          <div className="ops-card">
            <span className="ops-icon amber">
              <ClipboardCheck size={17} />
            </span>
            <strong>{data.approvals.length}</strong>
            <small>Faculty approval requests</small>
            <p>
              Review requests can be approved, rejected, or returned with
              feedback.
            </p>
          </div>
          <div className="ops-card">
            <span className="ops-icon green">
              <Bell size={17} />
            </span>
            <strong>{data.notifications.length}</strong>
            <small>Notifications</small>
            <p>Keep deadlines, task changes, and review decisions visible.</p>
          </div>
          <div className="ops-card">
            <span className="ops-icon red">
              <History size={17} />
            </span>
            <strong>{data.audit.length}</strong>
            <small>Audit events</small>
            <p>
              Every project, task, comment, approval, and file action is
              recorded.
            </p>
          </div>
        </div>
        <div className="ops-projects">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">PROJECTS</span>
              <h2>Open a project workspace</h2>
            </div>
            <ArrowUpRight size={18} className="muted-icon" />
          </div>
          {data.projects.length ? (
            data.projects.map((project) => (
              <div
                className="project-card"
                key={project.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                }}
              >
                <button
                  type="button"
                  onClick={() => onOpenProject(project.id)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    background: "none",
                    border: 0,
                    color: "inherit",
                    textAlign: "left",
                    flex: 1,
                    cursor: "pointer",
                  }}
                >
                  <span className="project-card-icon">
                    <FileText size={16} />
                  </span>
                  <span>
                    <strong>{project.name}</strong>
                    <small>
                      {project.status} · Target{" "}
                      {project.target_date || "Not set"}
                    </small>
                  </span>
                </button>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <button
                    type="button"
                    className="secondary-btn"
                    aria-label={`Edit ${project.name}`}
                    onClick={() => setEditor(project)}
                    style={{ padding: "6px 10px" }}
                  >
                    <Edit3 size={14} /> Edit
                  </button>
                  {(role === "admin" || role === "faculty") && (
                    <button
                      type="button"
                      className="danger-btn"
                      aria-label={`Delete ${project.name}`}
                      onClick={() => setConfirmDelete(project)}
                      style={{ padding: "6px 10px" }}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Open ${project.name}`}
                    onClick={() => onOpenProject(project.id)}
                  >
                    <ArrowUpRight size={15} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-state">
              Create your first project to open its detail workspace.
            </div>
          )}
        </div>
        <div className="ops-table">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">REVIEW QUEUE</span>
              <h2>Faculty approvals</h2>
            </div>
            <ShieldCheck size={18} className="muted-icon" />
          </div>
          {data.approvals.length ? (
            data.approvals.map((approval) => (
              <div className="ops-row" key={approval.id}>
                <span>Task #{approval.task_id}</span>
                <StatusBadge status={approval.status} />
                <span className="ops-muted">
                  {approval.feedback || "Waiting for review"}
                </span>
              </div>
            ))
          ) : (
            <div className="empty-state">No approval requests yet.</div>
          )}
        </div>
      </div>

      {editor && (
        <div className="modal-backdrop" onMouseDown={() => setEditor(null)}>
          <div
            className="task-modal"
            role="dialog"
            aria-modal="true"
            aria-label={editor.id ? "Edit project" : "Create project"}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">
                  {editor.id ? "EDIT PROJECT" : "NEW PROJECT"}
                </span>
                <h2>{editor.id ? "Update project details" : "Create project"}</h2>
              </div>
              <button className="close-btn" onClick={() => setEditor(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={saveProjectModal}>
              <label>
                Project name
                <input
                  name="name"
                  defaultValue={editor.name || ""}
                  placeholder="e.g. CampusFlow Capstone"
                  required
                  autoFocus
                />
              </label>
              <label>
                Description
                <textarea
                  name="description"
                  rows={3}
                  defaultValue={editor.description || ""}
                  placeholder="Scope, goals, and deliverables"
                />
              </label>
              <div className="editor-grid">
                <label>
                  Status
                  <select
                    name="status"
                    defaultValue={editor.status || "On track"}
                  >
                    <option>On track</option>
                    <option>Needs attention</option>
                    <option>At risk</option>
                    <option>Completed</option>
                  </select>
                </label>
                <label>
                  Target date
                  <input
                    type="date"
                    name="target_date"
                    defaultValue={editor.target_date || ""}
                  />
                </label>
              </div>
              <label>
                Assigned faculty
                <select
                  name="faculty_id"
                  defaultValue={editor.faculty_id || ""}
                >
                  <option value="">Unassigned</option>
                  {facultyList.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.email})
                    </option>
                  ))}
                </select>
              </label>
              {team.length > 0 && (
                <div style={{ marginBottom: "14px" }}>
                  <span
                    style={{
                      display: "block",
                      fontSize: "0.82rem",
                      fontWeight: 600,
                      marginBottom: "6px",
                    }}
                  >
                    Team members
                  </span>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "6px",
                      maxHeight: "120px",
                      overflowY: "auto",
                    }}
                  >
                    {team
                      .filter((m) => m.role !== "Faculty")
                      .map((member) => (
                        <label
                          key={member.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            fontSize: "0.85rem",
                            fontWeight: 400,
                            margin: 0,
                          }}
                        >
                          <input
                            type="checkbox"
                            name="member_ids"
                            value={member.id}
                            defaultChecked={!editor.id}
                            style={{ width: "auto" }}
                          />
                          {member.name}
                        </label>
                      ))}
                  </div>
                </div>
              )}
              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setEditor(null)}
                >
                  Cancel
                </button>
                <button className="primary-btn" disabled={saving}>
                  {saving
                    ? "Saving…"
                    : editor.id
                      ? "Save changes"
                      : "Create project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setConfirmDelete(null)}
        >
          <div
            className="task-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm project deletion"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">CONFIRM DELETE</span>
                <h2>Delete “{confirmDelete.name}”?</h2>
              </div>
              <button
                className="close-btn"
                onClick={() => setConfirmDelete(null)}
              >
                <X size={18} />
              </button>
            </div>
            <p style={{ margin: "0 0 18px", color: "var(--muted)" }}>
              This permanently deletes the project, milestones, and
              collaboration history.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={confirmRemoveProject}
              >
                Delete project
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function StatusBadge({ status }) {
  return (
    <span className={`status-pill ${status.toLowerCase().replace(" ", "-")}`}>
      <i />
      {status}
    </span>
  );
}

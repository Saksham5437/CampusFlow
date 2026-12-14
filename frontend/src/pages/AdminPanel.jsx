import { useEffect, useMemo, useState } from "react";
import {
  Check,
  DatabaseBackup,
  Filter,
  LockKeyhole,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
} from "lucide-react";
import {
  adminResetUserPassword,
  createDatabaseBackup,
  getAdminOverview,
  updateAdminUser,
} from "../services/campusflowApi";
import "./AdminPanel.css";

const tabs = ["Overview", "Users", "Login activity", "Audit logs", "Backups"];
const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString([], {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "Never";

export default function AdminPanel({ token, notify }) {
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("Overview");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [auditFilter, setAuditFilter] = useState("all");
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const load = async () => {
    setBusy(true);
    try {
      setData(await getAdminOverview(token));
    } catch (error) {
      notify(error.message);
    } finally {
      setBusy(false);
    }
  };
  useEffect(() => {
    load();
  }, [token]);
  const users = useMemo(
    () =>
      (data?.users || []).filter(
        (user) =>
          (roleFilter === "all" || user.role === roleFilter) &&
          `${user.name} ${user.email} ${user.role}`
            .toLowerCase()
            .includes(query.toLowerCase()),
      ),
    [data, query, roleFilter],
  );
  const logs = useMemo(
    () =>
      (data?.audit_logs || []).filter(
        (log) => auditFilter === "all" || log.action === auditFilter,
      ),
    [data, auditFilter],
  );
  const updateUser = async (id, payload, message) => {
    try {
      await updateAdminUser(id, payload, token);
      notify(message);
      await load();
    } catch (error) {
      notify(error.message);
    }
  };
  const backup = async () => {
    try {
      const result = await createDatabaseBackup(token);
      notify(`Backup created: ${result.filename}`);
      await load();
    } catch (error) {
      notify(error.message);
    }
  };
  const submitPasswordReset = async (e) => {
    e.preventDefault();
    if (!resetTarget || newPassword.length < 8) {
      notify("Password must be at least 8 characters");
      return;
    }
    try {
      await adminResetUserPassword(resetTarget.id, newPassword, token);
      notify(`Password reset for ${resetTarget.email}`);
      setResetTarget(null);
      setNewPassword("");
      await load();
    } catch (error) {
      notify(error.message);
    }
  };
  if (!data)
    return (
      <div className="admin-loading">
        <RefreshCw size={18} /> Loading administration controls…
      </div>
    );
  return (
    <section className="admin-shell">
      <div className="admin-hero">
        <div>
          <span className="eyebrow">SECURITY & ADMINISTRATION</span>
          <h2>Control the workspace with confidence.</h2>
          <p>
            Manage identity, access, activity, and recoverability from one
            accountable control room.
          </p>
        </div>
        <div className="admin-hero-badge">
          <ShieldCheck size={18} />
          <span>
            <strong>Protected workspace</strong>
            <small>Role-based controls enabled</small>
          </span>
        </div>
      </div>
      <div className="admin-tabs" role="tablist">
        {tabs.map((item) => (
          <button
            key={item}
            className={tab === item ? "active" : ""}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
        <button className="admin-refresh" onClick={load} aria-label="Refresh">
          <RefreshCw size={15} />
        </button>
      </div>
      {tab === "Overview" && (
        <Overview
          metrics={data.metrics}
          users={data.users}
          activity={data.login_activity}
          setTab={setTab}
        />
      )}
      {tab === "Users" && (
        <UsersTable
          users={users}
          query={query}
          setQuery={setQuery}
          roleFilter={roleFilter}
          setRoleFilter={setRoleFilter}
          updateUser={updateUser}
          onResetPassword={(user) => {
            setResetTarget(user);
            setNewPassword("");
          }}
        />
      )}
      {tab === "Login activity" && <LoginTable rows={data.login_activity} />}
      {tab === "Audit logs" && (
        <AuditTable
          rows={logs}
          filter={auditFilter}
          setFilter={setAuditFilter}
        />
      )}
      {tab === "Backups" && (
        <BackupPanel
          onBackup={backup}
          logs={data.audit_logs.filter((item) => item.action === "backup")}
        />
      )}
      {resetTarget && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setResetTarget(null)}
        >
          <form
            className="task-modal"
            onSubmit={submitPasswordReset}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">ADMIN PASSWORD RESET</span>
                <h2>Reset password for {resetTarget.name}</h2>
              </div>
            </div>
            <label>
              New password (min 8 characters)
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                required
                autoFocus
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setResetTarget(null)}
              >
                Cancel
              </button>
              <button className="primary-btn">Update password</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

function Overview({ metrics, users, activity, setTab }) {
  return (
    <>
      <div className="admin-metrics">
        {[
          [metrics.users, "Total accounts", UserCheck, "#6d5dfc"],
          [
            metrics.pending_approvals,
            "Pending approvals",
            LockKeyhole,
            "#e0a52b",
          ],
          [metrics.active_users, "Active accounts", ShieldCheck, "#33a27f"],
          [metrics.failed_logins_24h, "Failed sign-ins", UserX, "#d25f72"],
        ].map(([value, label, Icon, color]) => (
          <div className="admin-metric" key={label}>
            <span style={{ color, background: `${color}14` }}>
              <Icon size={17} />
            </span>
            <strong>{value}</strong>
            <small>{label}</small>
          </div>
        ))}
      </div>
      <div className="admin-grid">
        <div className="admin-card">
          <div className="admin-card-head">
            <div>
              <span className="eyebrow">ACCESS REVIEW</span>
              <h3>Accounts needing attention</h3>
            </div>
            <button className="text-btn" onClick={() => setTab("Users")}>
              Review users
            </button>
          </div>
          {users
            .filter((user) => !user.is_approved || !user.is_active)
            .slice(0, 4)
            .map((user) => (
              <div className="attention-row" key={user.id}>
                <div className="admin-avatar">
                  {user.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <strong>{user.name}</strong>
                  <small>{user.email}</small>
                </div>
                <em className={!user.is_active ? "danger" : "warning"}>
                  {!user.is_active ? "Deactivated" : "Approval pending"}
                </em>
              </div>
            ))}
          {!users.some((user) => !user.is_approved || !user.is_active) && (
            <p className="admin-empty">
              All accounts are currently approved and active.
            </p>
          )}
        </div>
        <div className="admin-card">
          <div className="admin-card-head">
            <div>
              <span className="eyebrow">RECENT ACTIVITY</span>
              <h3>Latest sign-ins</h3>
            </div>
            <button
              className="text-btn"
              onClick={() => setTab("Login activity")}
            >
              View all
            </button>
          </div>
          {activity.slice(0, 5).map((row) => (
            <div className="activity-row" key={row.id}>
              <span
                className={`activity-dot ${row.successful ? "success" : "failed"}`}
              />
              <div>
                <strong>{row.email}</strong>
                <small>
                  {row.successful ? "Successful sign-in" : "Failed sign-in"} ·{" "}
                  {formatDate(row.created_at)}
                </small>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function UsersTable({
  users,
  query,
  setQuery,
  roleFilter,
  setRoleFilter,
  updateUser,
  onResetPassword,
}) {
  return (
    <div className="admin-card table-card">
      <div className="admin-card-head">
        <div>
          <span className="eyebrow">IDENTITY DIRECTORY</span>
          <h3>Users, roles, and permissions</h3>
        </div>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <select
            aria-label="Filter users by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="all">All roles</option>
            <option value="student">Student</option>
            <option value="faculty">Faculty</option>
            <option value="admin">Admin</option>
          </select>
          <label className="admin-search">
            <Search size={15} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search users"
            />
          </label>
        </div>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Status</th>
              <th>Last login</th>
              <th>Controls</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>
                  <strong>{user.name}</strong>
                  <small>{user.email}</small>
                </td>
                <td>
                  <select
                    value={user.role}
                    onChange={(e) =>
                      updateUser(
                        user.id,
                        { role: e.target.value },
                        "Role updated",
                      )
                    }
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td>
                  <button
                    className={`status-toggle ${user.is_approved ? "approved" : "pending"}`}
                    onClick={() =>
                      updateUser(
                        user.id,
                        { is_approved: !user.is_approved },
                        user.is_approved ? "Approval revoked" : "User approved",
                      )
                    }
                  >
                    {user.is_approved ? "Approved" : "Pending"}
                  </button>
                  <button
                    className={`status-toggle ${user.is_active ? "active" : "inactive"}`}
                    onClick={() =>
                      updateUser(
                        user.id,
                        { is_active: !user.is_active },
                        user.is_active
                          ? "Account deactivated"
                          : "Account activated",
                      )
                    }
                  >
                    {user.is_active ? "Active" : "Inactive"}
                  </button>
                </td>
                <td>{formatDate(user.last_login_at)}</td>
                <td>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    <button
                      className="table-action"
                      onClick={() =>
                        updateUser(
                          user.id,
                          { is_approved: true },
                          "User approved",
                        )
                      }
                    >
                      <Check size={14} /> Approve
                    </button>
                    <button
                      className="table-action"
                      onClick={() => onResetPassword(user)}
                    >
                      <LockKeyhole size={14} /> Reset
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LoginTable({ rows }) {
  return (
    <div className="admin-card table-card">
      <div className="admin-card-head">
        <div>
          <span className="eyebrow">LOGIN ACTIVITY</span>
          <h3>Sign-in history</h3>
        </div>
        <span className="soft-label">Last 250 events</span>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Account</th>
              <th>Result</th>
              <th>IP address</th>
              <th>Browser</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <strong>{row.email}</strong>
                </td>
                <td>
                  <span
                    className={`result-pill ${row.successful ? "success" : "failed"}`}
                  >
                    {row.successful ? "Successful" : "Failed"}
                  </span>
                </td>
                <td>{row.ip_address}</td>
                <td>{row.user_agent.slice(0, 40)}</td>
                <td>{formatDate(row.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AuditTable({ rows, filter, setFilter }) {
  return (
    <div className="admin-card table-card">
      <div className="admin-card-head">
        <div>
          <span className="eyebrow">AUDIT TRAIL</span>
          <h3>Every important change, traceable</h3>
        </div>
        <label className="filter-select">
          <Filter size={14} />
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All actions</option>
            <option value="create">Create</option>
            <option value="update">Update</option>
            <option value="review">Review</option>
            <option value="backup">Backup</option>
          </select>
        </label>
      </div>
      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Action</th>
              <th>Entity</th>
              <th>Detail</th>
              <th>Account</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <span className="action-pill">{row.action}</span>
                </td>
                <td>
                  {row.entity} · {row.entity_id}
                </td>
                <td>{row.detail || "—"}</td>
                <td>{row.account_id || "System"}</td>
                <td>{formatDate(row.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function BackupPanel({ onBackup, logs }) {
  return (
    <div className="backup-layout">
      <div className="admin-card backup-card">
        <span className="backup-icon">
          <DatabaseBackup size={24} />
        </span>
        <span className="eyebrow">RECOVERY READY</span>
        <h3>Database backups</h3>
        <p>
          Create a consistent SQLite snapshot of CampusFlow’s current data.
          Backups are stored outside the application tables for recovery and
          demonstration evidence.
        </p>
        <button className="primary-btn" onClick={onBackup}>
          <DatabaseBackup size={15} /> Create backup now
        </button>
      </div>
      <div className="admin-card">
        <div className="admin-card-head">
          <div>
            <span className="eyebrow">BACKUP HISTORY</span>
            <h3>Recent snapshots</h3>
          </div>
        </div>
        {logs.length ? (
          logs.map((log) => (
            <div className="backup-row" key={log.id}>
              <DatabaseBackup size={16} />
              <div>
                <strong>{log.entity_id}</strong>
                <small>
                  {formatDate(log.created_at)} · {log.detail}
                </small>
              </div>
            </div>
          ))
        ) : (
          <p className="admin-empty">No manual backups created yet.</p>
        )}
      </div>
    </div>
  );
}

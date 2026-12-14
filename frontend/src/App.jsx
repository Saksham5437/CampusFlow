import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  FolderKanban,
  Gauge,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  MoreHorizontal,
  Menu,
  Moon,
  Plus,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  X,
  Sun,
} from "lucide-react";
import {
  createCampusFlowTask,
  confirmPasswordReset,
  getCampusFlowData,
  getCurrentUser,
  getNotifications,
  loginCampusFlow,
  markAllNotificationsRead,
  markNotificationRead,
  registerCampusFlow,
  requestPasswordReset,
} from "./services/campusflowApi";
import PublicLandingPage from "./pages/LandingPage";
import Operations from "./pages/Operations";
import ProjectDetail from "./pages/ProjectDetail";
import TaskBoard from "./pages/TaskBoard";
import FacultyPortal from "./pages/FacultyPortal";
import AcademicToolkit from "./pages/AcademicToolkit";
import Analytics from "./pages/Analytics";
import Collaboration from "./pages/Collaboration";
import AdminPanel from "./pages/AdminPanel";
import CalendarPage from "./pages/CalendarPage";
import ReportsPage from "./pages/ReportsPage";
import "./ProfessionalFinishing.css";

const taskSeed = [
  [1, "Set up authentication flow", "AK", "Today", "In progress", "violet"],
  [2, "Review project risk register", "RS", "Tomorrow", "Review", "amber"],
  [3, "Create faculty feedback form", "NM", "Dec 10", "Todo", "blue"],
  [4, "Prepare sprint demo notes", "VP", "Dec 11", "Todo", "green"],
];
const people = [
  ["AK", "Aarav Kapoor", "Product & Frontend", 82, "#6d5dfc"],
  ["RS", "Riya Shah", "Backend & API", 68, "#ed8b45"],
  ["NM", "Nisha Mehta", "UX & Documentation", 54, "#33a27f"],
  ["VP", "Vihaan Patel", "QA & Analytics", 44, "#3e91e8"],
];
const nav = [
  ["Overview", LayoutDashboard],
  ["Project plan", FolderKanban],
  ["Team workload", Users],
  ["Risks & issues", ShieldAlert],
  ["Operations", Settings2],
  ["Academic toolkit", GraduationCap],
  ["Analytics", BarChart3],
  ["Collaboration", Users],
];

function readTokenRole(token) {
  try {
    return JSON.parse(atob(token.split(".")[1])).role;
  } catch {
    return null;
  }
}

function Avatar({ initials, color = "#6d5dfc", small = false }) {
  return (
    <span
      className={`avatar ${small ? "avatar-small" : ""}`}
      style={{ background: `${color}18`, color }}
    >
      {initials}
    </span>
  );
}
function Status({ value }) {
  return (
    <span className={`status-pill ${value.toLowerCase().replace(" ", "-")}`}>
      <i />
      {value}
    </span>
  );
}
function Metric({ icon: Icon, label, value, detail, trend, color }) {
  return (
    <div className="metric-card">
      <div className="metric-top">
        <span
          className="metric-icon"
          style={{ color, background: `${color}14` }}
        >
          <Icon size={17} />
        </span>
        <span className="metric-label">{label}</span>
        <MoreHorizontal size={16} className="muted-icon" />
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-detail">
        <b className={trend.startsWith("+") ? "trend-up" : "trend-neutral"}>
          {trend}
        </b>
        {detail}
      </div>
    </div>
  );
}
function Ring({ value }) {
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <div className="progress-ring">
      <svg viewBox="0 0 110 110">
        <circle className="ring-track" cx="55" cy="55" r={r} />
        <circle
          className="ring-value"
          cx="55"
          cy="55"
          r={r}
          style={{
            strokeDasharray: c,
            strokeDashoffset: c - (value / 100) * c,
          }}
        />
      </svg>
      <div>
        <strong>{value}%</strong>
        <span>complete</span>
      </div>
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState(() =>
    localStorage.getItem("campusflow_token"),
  );
  const [introSeen, setIntroSeen] = useState(
    () => localStorage.getItem("campusflow_intro_seen") === "true",
  );
  const [role, setRole] = useState(
    () =>
      localStorage.getItem("campusflow_role") ||
      readTokenRole(localStorage.getItem("campusflow_token")) ||
      "student",
  );
  const [userName, setUserName] = useState(
    () => localStorage.getItem("campusflow_name") || "",
  );
  const [showLanding, setShowLanding] = useState(false);
  useEffect(() => {
    const expireSession = () => {
      localStorage.removeItem("campusflow_token");
      setToken(null);
    };
    window.addEventListener("campusflow-auth-expired", expireSession);
    return () =>
      window.removeEventListener("campusflow-auth-expired", expireSession);
  }, []);
  const forceLanding = new URLSearchParams(window.location.search).has(
    "landing",
  );
  if (!introSeen || forceLanding || showLanding)
    return (
      <PublicLandingPage
        onContinue={() => {
          localStorage.setItem("campusflow_intro_seen", "true");
          if (forceLanding) {
            window.history.replaceState({}, "", window.location.pathname);
          }
          setIntroSeen(true);
          setShowLanding(false);
        }}
      />
    );
  if (!token)
    return (
      <LoginScreen
        onHome={() => {
          setShowLanding(true);
          window.scrollTo(0, 0);
        }}
        onLogin={(value, account) => {
          localStorage.setItem("campusflow_token", value);
          localStorage.setItem("campusflow_role", account?.role || "student");
          if (account?.name) localStorage.setItem("campusflow_name", account.name);
          setRole(account?.role || "student");
          setUserName(account?.name || "");
          setToken(value);
        }}
      />
    );
  return (
    <Workspace
      token={token}
      role={role}
      initialName={userName}
      onHome={() => {
        setShowLanding(true);
        window.scrollTo(0, 0);
      }}
      onLogout={() => {
        localStorage.removeItem("campusflow_token");
        localStorage.removeItem("campusflow_role");
        localStorage.removeItem("campusflow_name");
        setToken(null);
      }}
    />
  );
}

function LandingPage({ onContinue }) {
  return (
    <div className="landing-page">
      <header className="landing-nav">
        <div className="brand">
          <span className="brand-mark">
            <Sparkles size={17} />
          </span>
          <span>
            campus<span className="brand-accent">flow</span>
          </span>
        </div>
        <div className="landing-nav-actions">
          <button className="landing-link" onClick={onContinue}>
            Sign in
          </button>
          <button className="primary-btn" onClick={onContinue}>
            Get started <ArrowUpRight size={15} />
          </button>
        </div>
      </header>
      <main>
        <section className="landing-hero">
          <div className="landing-copy">
            <span className="landing-kicker">
              <span className="live-dot" />
              THE ACADEMIC PROJECT WORKSPACE
            </span>
            <h1>Bring every project milestone into focus.</h1>
            <p>
              CampusFlow gives student teams one calm, clear place to plan work,
              share ownership, manage risks, and show real progress to faculty.
            </p>
            <div className="landing-cta">
              <button
                className="primary-btn landing-primary"
                onClick={onContinue}
              >
                Start your workspace <ArrowUpRight size={15} />
              </button>
              <button className="landing-secondary" onClick={onContinue}>
                Explore the dashboard <ChevronDown size={15} />
              </button>
            </div>
            <div className="landing-trust">
              <span>
                <Check size={14} />
                Task planning
              </span>
              <span>
                <Check size={14} />
                Team visibility
              </span>
              <span>
                <Check size={14} />
                Risk tracking
              </span>
            </div>
          </div>
          <div className="hero-preview">
            <div className="preview-top">
              <span className="preview-dot purple" />
              <span className="preview-dot green" />
              <span className="preview-dot orange" />
              <span className="preview-title">CampusFlow overview</span>
              <MoreHorizontal size={15} />
            </div>
            <div className="preview-content">
              <div className="preview-sidebar">
                <span className="preview-logo">✦</span>
                <i />
                <i />
                <i />
                <i />
              </div>
              <div className="preview-main">
                <div className="preview-breadcrumb">
                  SPRINT 04 · DEC 02—13, 2026
                </div>
                <strong>Good afternoon, Aarav</strong>
                <div className="preview-metrics">
                  <span>
                    <small>Project health</small>
                    <b>On track</b>
                  </span>
                  <span>
                    <small>Tasks done</small>
                    <b>18/24</b>
                  </span>
                  <span>
                    <small>Open risks</small>
                    <b>03</b>
                  </span>
                </div>
                <div className="preview-chart">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                  <svg viewBox="0 0 330 80" preserveAspectRatio="none">
                    <path
                      d="M0 70 L55 63 L110 52 L165 42 L220 27 L275 18 L330 7"
                      fill="none"
                      stroke="#6d5dfc"
                      strokeWidth="3"
                    />
                  </svg>
                </div>
                <div className="preview-rows">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="landing-features">
          <div className="landing-section-head">
            <span className="eyebrow">DESIGNED FOR STUDENT TEAMS</span>
            <h2>Less chasing. More building.</h2>
            <p>
              Everything your team needs to move from an idea to a confident
              final demo.
            </p>
          </div>
          <div className="feature-grid">
            <article>
              <span className="feature-number">01</span>
              <Target size={20} />
              <h3>Plan with clarity</h3>
              <p>
                Turn a large college project into milestones, tasks, owners, and
                deadlines that everyone can understand.
              </p>
            </article>
            <article>
              <span className="feature-number">02</span>
              <Gauge size={20} />
              <h3>See the real picture</h3>
              <p>
                Use health scores, progress charts, and workload signals to know
                whether the project is actually on track.
              </p>
            </article>
            <article>
              <span className="feature-number">03</span>
              <ShieldAlert size={20} />
              <h3>Act before risks grow</h3>
              <p>
                Capture risks early, assign an owner, and make mitigation part
                of the everyday workflow.
              </p>
            </article>
          </div>
        </section>
        <section className="landing-bottom">
          <div>
            <span className="eyebrow">READY WHEN YOUR TEAM IS</span>
            <h2>A better way to run the project.</h2>
          </div>
          <button className="primary-btn" onClick={onContinue}>
            Open CampusFlow <ArrowUpRight size={15} />
          </button>
        </section>
      </main>
      <footer className="landing-footer">
        <span>
          campus<span className="brand-accent">flow</span>
        </span>
        <span>Academic project management, made visible.</span>
      </footer>
    </div>
  );
}

function SearchOverlay({ query, setQuery, results, onClose, onSelect }) {
  return (
    <div
      className="search-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Global search"
      onMouseDown={onClose}
    >
      <div
        className="search-dialog"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="search-dialog-head">
          <Search size={18} />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tasks, people, or workspace sections"
            aria-label="Search tasks, people, or workspace sections"
          />
          <button
            className="close-btn"
            onClick={onClose}
            aria-label="Close search"
          >
            <X size={17} />
          </button>
        </div>
        <div className="search-dialog-body">
          {!query && (
            <div className="search-empty">
              <Search size={24} />
              <strong>Search the workspace</strong>
              <span>
                Try a task name, team member, or feature like analytics.
              </span>
            </div>
          )}
          {query && !results.length && (
            <div className="search-empty">
              <Search size={24} />
              <strong>No matches found</strong>
              <span>Try a different keyword or check the spelling.</span>
            </div>
          )}
          {results.map((result) => (
            <button
              className="search-result"
              key={`${result.type}-${result.label}`}
              onClick={() => onSelect(result)}
            >
              <span
                className={`search-result-icon ${result.type.toLowerCase()}`}
              >
                {result.type.slice(0, 1)}
              </span>
              <span>
                <strong>{result.label}</strong>
                <small>
                  {result.type} · {result.meta}
                </small>
              </span>
              <ArrowUpRight size={15} />
            </button>
          ))}
        </div>
        <div className="search-dialog-foot">
          <span>Navigate with search</span>
          <kbd>ESC</kbd>
        </div>
      </div>
    </div>
  );
}

function Workspace({ token, role, initialName, onHome, onLogout }) {
  const [page, setPage] = useState("Overview");
  const [tasks, setTasks] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [modal, setModal] = useState(false);
  const [newTask, setNewTask] = useState("");
  const [toast, setToast] = useState("");
  const [apiStatus, setApiStatus] = useState("Connecting");
  const [teamData, setTeamData] = useState([]);
  const [riskData, setRiskData] = useState([]);
  const [summaryData, setSummaryData] = useState(null);
  const [activityData, setActivityData] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [profile, setProfile] = useState({ name: initialName || "", email: "" });
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("campusflow_theme") || "light",
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("campusflow_theme", theme);
  }, [theme]);
  useEffect(() => {
    const onKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
  const searchResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return [];
    const results = [];
    tasks.forEach(([id, title, owner, due, status]) => {
      if (`${title} ${owner} ${due} ${status}`.toLowerCase().includes(query))
        results.push({
          type: "Task",
          label: title,
          meta: `${status} · Due ${due}`,
          page: "Project plan",
        });
    });
    (teamData || []).forEach(
      ([initials, name, projectRole]) => {
        if (`${name} ${projectRole}`.toLowerCase().includes(query))
          results.push({
            type: "Team",
            label: name,
            meta: projectRole,
            page: "Team workload",
          });
      },
    );
    [
      "Operations",
      "Academic toolkit",
      "Analytics",
      "Collaboration",
      "Calendar",
      "Reports",
      ...(role === "faculty" || role === "admin" ? ["Faculty portal"] : []),
      ...(role === "admin" ? ["Security & admin"] : []),
    ].forEach((item) => {
      if (item.toLowerCase().includes(query))
        results.push({
          type: "Page",
          label: item,
          meta: "Open workspace section",
          page: item,
        });
    });
    return results.slice(0, 8);
  }, [searchQuery, tasks, teamData, role]);
  const refreshWorkspace = () => {
    setLoadingData(true);
    return getCampusFlowData(token)
      .then((data) => {
        setTasks(
          (data.tasks || []).map((task) => [
            task.id,
            task.title,
            task.owner,
            task.due,
            task.status,
            task.tone,
            task.priority,
          ]),
        );
        setTeamData(
          (data.team || []).map((member) => [
            member.initials,
            member.name,
            member.role,
            member.allocation,
            member.color,
          ]),
        );
        setRiskData(
          (data.risks || []).map((risk) => [
            risk.title,
            risk.owner,
            risk.impact,
            risk.probability,
            risk.response,
            risk.color,
          ]),
        );
        if (data.summary) setSummaryData(data.summary);
        setActivityData(data.activity || []);
        setApiStatus("Live data");
      })
      .catch(() => {
        setApiStatus("Offline");
      })
      .finally(() => setLoadingData(false));
  };
  useEffect(() => {
    refreshWorkspace();
    getCurrentUser(token)
      .then((me) => setProfile({ name: me.name || me.email, email: me.email }))
      .catch(() => {});
    getNotifications(token)
      .then(setNotifications)
      .catch(() => {});
  }, [token]);
  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const displayName =
    profile.name ||
    (role === "faculty"
      ? "Dr. Meera Sharma"
      : role === "admin"
        ? "Admin"
        : "Student");
  const displayInitials = displayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "CF";
  const notify = (message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2400);
  };
  const addTask = async (e) => {
    e.preventDefault();
    if (!newTask.trim()) return;
    const payload = {
      title: newTask.trim(),
      owner: "AK",
      due: "Dec 12",
      status: "Todo",
      tone: "blue",
      priority: "Normal",
    };
    try {
      const saved = await createCampusFlowTask(payload, token);
      setTasks((old) => [taskRow(saved), ...old]);
      setApiStatus("Live data");
      refreshWorkspace();
      setNewTask("");
      setModal(false);
      notify("Task added to the project plan");
    } catch (err) {
      notify(err.message || "Unable to create task");
    }
  };
  const taskRow = (task) => [
    task.id,
    task.title,
    task.owner,
    task.due,
    task.status,
    task.tone || "blue",
    task.priority || "Normal",
  ];
  const handleTaskCreated = (task) => {
    setTasks((old) => [taskRow(task), ...old]);
    setApiStatus("Live data");
    refreshWorkspace();
  };
  const handleTaskUpdated = (task) => {
    setTasks((old) =>
      old.map((row) => (row[0] === task.id ? taskRow(task) : row)),
    );
    setApiStatus("Live data");
    refreshWorkspace();
  };
  const handleTaskDeleted = (id) => {
    setTasks((old) => old.filter((row) => row[0] !== id));
    setApiStatus("Live data");
    refreshWorkspace();
  };
  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? "mobile-open" : ""}`}>
        <button
          className="brand brand-home"
          onClick={onHome}
          aria-label="Go to CampusFlow landing page"
        >
          <span className="brand-mark">
            <Sparkles size={17} />
          </span>
          <span>
            campus<span className="brand-accent">flow</span>
          </span>
        </button>
        <div className="workspace-switcher">
          <span className="workspace-dot">C</span>
          <span>
            <strong>CampusFlow</strong>
            <small>Academic projects</small>
          </span>
          <ChevronDown size={15} />
        </div>
        <div className="sidebar-label">Workspace</div>
        <nav className="sidebar-nav">
          {nav.map(([label, Icon]) => (
            <button
              className={page === label ? "active" : ""}
              onClick={() => {
                setPage(label);
                setMobileNavOpen(false);
              }}
              key={label}
              aria-current={page === label ? "page" : undefined}
            >
              <Icon size={17} />
              <span>{label}</span>
              {label === "Risks & issues" && (
                <em>{summaryData?.open_risks ?? riskData.length}</em>
              )}
            </button>
          ))}
        </nav>
        {(role === "faculty" || role === "admin") && (
          <>
            <div className="sidebar-label">Faculty</div>
            <nav className="sidebar-nav">
              <button
                className={page === "Faculty portal" ? "active" : ""}
                onClick={() => {
                  setPage("Faculty portal");
                  setMobileNavOpen(false);
                }}
                aria-current={page === "Faculty portal" ? "page" : undefined}
              >
                <ShieldCheck size={17} />
                <span>Faculty portal</span>
              </button>
            </nav>
          </>
        )}
        {role === "admin" && (
          <>
            <div className="sidebar-label">Administration</div>
            <nav className="sidebar-nav">
              <button
                className={page === "Security & admin" ? "active" : ""}
                onClick={() => {
                  setPage("Security & admin");
                  setMobileNavOpen(false);
                }}
                aria-current={page === "Security & admin" ? "page" : undefined}
              >
                <ShieldCheck size={17} />
                <span>Security & admin</span>
              </button>
            </nav>
          </>
        )}
        <div className="sidebar-label">Manage</div>
        <nav className="sidebar-nav">
          <button
            className={page === "Calendar" ? "active" : ""}
            onClick={() => {
              setPage("Calendar");
              setMobileNavOpen(false);
            }}
            aria-current={page === "Calendar" ? "page" : undefined}
          >
            <CalendarDays size={17} />
            <span>Calendar</span>
          </button>
          <button
            className={page === "Reports" ? "active" : ""}
            onClick={() => {
              setPage("Reports");
              setMobileNavOpen(false);
            }}
            aria-current={page === "Reports" ? "page" : undefined}
          >
            <BarChart3 size={17} />
            <span>Reports</span>
          </button>
        </nav>
        <div className="sidebar-bottom">
          <button
            type="button"
            className="side-help"
            onClick={() => setPage("Academic toolkit")}
            style={{ width: "100%", textAlign: "left", border: 0, cursor: "pointer" }}
          >
            <CircleHelp size={17} />
            <div>
              <strong>Need a hand?</strong>
              <span>Open academic toolkit</span>
            </div>
            <ArrowUpRight size={15} />
          </button>
          <button className="profile-row" onClick={onLogout}>
            <Avatar
              initials={displayInitials}
              color={role === "faculty" ? "#ed8b45" : "#6d5dfc"}
            />
            <span>
              <strong>{displayName}</strong>
              <small>
                {role.charAt(0).toUpperCase() + role.slice(1)} · Sign out
              </small>
            </span>
            <MoreHorizontal size={16} />
          </button>
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="mobile-menu-btn"
              aria-label="Open navigation"
              onClick={() => setMobileNavOpen((open) => !open)}
            >
              <Menu size={18} />
            </button>
            <span>Workspace</span>
            <span>/</span>
            <strong>{page}</strong>
          </div>
          <div className="topbar-actions">
            <span
              className={`data-badge ${apiStatus === "Live data" ? "live" : ""}`}
            >
              <i />
              {apiStatus}
            </span>
            <button
              className="search-btn"
              aria-label="Open global search"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={16} />
              <span>Search</span>
              <kbd>⌘ K</kbd>
            </button>
            <div style={{ position: "relative" }}>
              <button
                className="icon-btn"
                aria-label={`Notifications (${unreadCount} unread)`}
                onClick={() => setNotifOpen((open) => !open)}
              >
                <Bell size={17} />
                {unreadCount > 0 && <i />}
              </button>
              {notifOpen && (
                <div
                  className="panel"
                  style={{
                    position: "absolute",
                    right: 0,
                    top: "44px",
                    width: "320px",
                    maxHeight: "360px",
                    overflowY: "auto",
                    zIndex: 60,
                    padding: "14px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "10px",
                    }}
                  >
                    <strong>
                      Notifications {unreadCount > 0 ? `(${unreadCount})` : ""}
                    </strong>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        className="text-btn"
                        onClick={() =>
                          markAllNotificationsRead(token)
                            .then(() =>
                              setNotifications((old) =>
                                old.map((n) => ({ ...n, is_read: true })),
                              ),
                            )
                            .catch(() => {})
                        }
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {notifications.length ? (
                    notifications.slice(0, 8).map((n) => (
                      <div
                        key={n.id}
                        style={{
                          padding: "8px 0",
                          borderTop: "1px solid var(--border)",
                          opacity: n.is_read ? 0.65 : 1,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            gap: "8px",
                          }}
                        >
                          <strong style={{ fontSize: "0.85rem" }}>
                            {n.title}
                          </strong>
                          {!n.is_read && (
                            <button
                              type="button"
                              className="text-btn"
                              style={{ fontSize: "0.75rem" }}
                              onClick={() =>
                                markNotificationRead(n.id, token)
                                  .then(() =>
                                    setNotifications((old) =>
                                      old.map((item) =>
                                        item.id === n.id
                                          ? { ...item, is_read: true }
                                          : item,
                                      ),
                                    ),
                                  )
                                  .catch(() => {})
                              }
                            >
                              Read
                            </button>
                          )}
                        </div>
                        <small style={{ color: "var(--muted)" }}>{n.body}</small>
                      </div>
                    ))
                  ) : (
                    <div className="empty-state" style={{ padding: "16px" }}>
                      You are all caught up.
                    </div>
                  )}
                </div>
              )}
            </div>
            <button
              className="icon-btn theme-toggle"
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              onClick={() =>
                setTheme((value) => (value === "light" ? "dark" : "light"))
              }
            >
              {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            </button>
            <button
              className="icon-btn"
              aria-label="Open settings"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings2 size={17} />
            </button>
          </div>
        </header>
        <div className="page-wrap">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span className="live-dot" />
                SPRINT 04 · DEC 02—13, 2026
              </div>
              <h1>
                {page === "Overview"
                  ? `Good afternoon, ${displayName.split(" ")[0]}`
                  : page}
              </h1>
              <p>
                {page === "Overview"
                  ? "Here is what is happening across your academic project today."
                  : "Keep the team aligned and the next milestone in sight."}
              </p>
            </div>
            {page !== "Project plan" && page !== "Security & admin" && (
              <button className="primary-btn" onClick={() => setModal(true)}>
                <Plus size={16} /> Add task
              </button>
            )}
          </div>
          {page === "Overview" ? (
            loadingData && !tasks.length && !summaryData ? (
              <div className="panel empty-state">Loading workspace data…</div>
            ) : (
              <Overview
                tasks={tasks}
                risks={riskData}
                summary={summaryData}
                activity={activityData}
                add={() => setModal(true)}
              />
            )
          ) : page === "Project plan" ? (
            <Plan
              tasks={tasks}
              token={token}
              notify={notify}
              onTaskCreated={handleTaskCreated}
              onTaskUpdated={handleTaskUpdated}
              onTaskDeleted={handleTaskDeleted}
            />
          ) : page === "Team workload" ? (
            <Team members={teamData} />
          ) : page === "Risks & issues" ? (
            <Risks rows={riskData} />
          ) : page === "Operations" ? (
            <Operations
              token={token}
              role={role}
              notify={notify}
              onProjectsChanged={refreshWorkspace}
              onOpenProject={(id) => {
                setSelectedProjectId(id);
                setPage("Project detail");
              }}
            />
          ) : page === "Academic toolkit" ? (
            <AcademicToolkit
              tasks={tasks}
              members={teamData}
              notify={notify}
            />
          ) : page === "Analytics" ? (
            <Analytics tasks={tasks} members={teamData} risks={riskData} />
          ) : page === "Collaboration" ? (
            <Collaboration
              projectId={selectedProjectId || 1}
              token={token}
              notify={notify}
            />
          ) : page === "Calendar" ? (
            <CalendarPage
              tasks={tasks}
              summary={summaryData}
              onOpenPlan={() => setPage("Project plan")}
            />
          ) : page === "Reports" ? (
            <ReportsPage token={token} notify={notify} />
          ) : page === "Faculty portal" &&
            (role === "faculty" || role === "admin") ? (
            <FacultyPortal token={token} notify={notify} />
          ) : page === "Security & admin" && role === "admin" ? (
            <AdminPanel token={token} notify={notify} />
          ) : page === "Project detail" && selectedProjectId ? (
            <ProjectDetail
              projectId={selectedProjectId}
              token={token}
              role={role}
              notify={notify}
              onBack={() => setPage("Operations")}
            />
          ) : (
            <Overview
              tasks={tasks}
              risks={riskData}
              summary={summaryData}
              activity={activityData}
              add={() => setModal(true)}
            />
          )}
        </div>
      </main>
      {settingsOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setSettingsOpen(false)}
        >
          <div
            className="task-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Workspace settings"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">WORKSPACE SETTINGS</span>
                <h2>Profile & preferences</h2>
              </div>
              <button
                className="close-btn"
                onClick={() => setSettingsOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div style={{ display: "grid", gap: "12px", marginBottom: "18px" }}>
              <div>
                <small style={{ color: "var(--muted)" }}>Signed in as</small>
                <div style={{ fontWeight: 600 }}>{displayName}</div>
                <small style={{ color: "var(--muted)" }}>
                  {profile.email || role}
                </small>
              </div>
              <div>
                <small style={{ color: "var(--muted)" }}>Appearance</small>
                <div style={{ marginTop: "6px", display: "flex", gap: "8px" }}>
                  <button
                    type="button"
                    className={theme === "light" ? "primary-btn" : "secondary-btn"}
                    onClick={() => setTheme("light")}
                  >
                    Light mode
                  </button>
                  <button
                    type="button"
                    className={theme === "dark" ? "primary-btn" : "secondary-btn"}
                    onClick={() => setTheme("dark")}
                  >
                    Dark mode
                  </button>
                </div>
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => {
                  setSettingsOpen(false);
                  onHome();
                }}
              >
                View landing page
              </button>
              <button
                type="button"
                className="primary-btn"
                onClick={() => setSettingsOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
      {searchOpen && (
        <SearchOverlay
          query={searchQuery}
          setQuery={setSearchQuery}
          results={searchResults}
          onClose={() => {
            setSearchOpen(false);
            setSearchQuery("");
          }}
          onSelect={(result) => {
            setPage(result.page);
            setSearchOpen(false);
            setSearchQuery("");
          }}
        />
      )}
      {modal && (
        <div className="modal-backdrop" onMouseDown={() => setModal(false)}>
          <div className="task-modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <span className="eyebrow">NEW WORK ITEM</span>
                <h2>Add a task</h2>
              </div>
              <button className="close-btn" onClick={() => setModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={addTask}>
              <label>
                Task name
                <input
                  autoFocus
                  value={newTask}
                  onChange={(e) => setNewTask(e.target.value)}
                  placeholder="e.g. Finalize project architecture"
                />
              </label>
              <label>
                Project
                <select defaultValue="CampusFlow">
                  <option>CampusFlow</option>
                  <option>Research Portal</option>
                </select>
              </label>
              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setModal(false)}
                >
                  Cancel
                </button>
                <button className="primary-btn">Create task</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast">
          <Check size={16} />
          {toast}
        </div>
      )}
    </div>
  );
}

function Overview({ tasks, risks, summary, activity, add }) {
  const total = summary?.total_tasks ?? tasks.length;
  const completed =
    summary?.completed_tasks ??
    tasks.filter((task) => ["Done", "Completed"].includes(task[4])).length;
  const health =
    summary?.health ?? (total ? Math.round((completed / total) * 100) : 0);
  const target = summary?.target_date
    ? new Date(`${summary.target_date}T00:00:00`).toLocaleDateString([], {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Not set";
  const flow = ["Todo", "In progress", "Review", "Completed"].map((label) => {
    const value =
      label === "Completed" ? completed : summary?.status_counts?.[label] || 0;
    return [label, value];
  });
  const max = Math.max(total, 1);
  const actualPoints = flow
    .map(
      ([, value], index) =>
        `${(index / (flow.length - 1)) * 520},${170 - (value / max) * 140}`,
    )
    .join(" ");
  const plannedPoints = flow
    .map(
      (item, index) =>
        `${(index / (flow.length - 1)) * 520},${30 + index * 35}`,
    )
    .join(" ");
  const priorityTasks = tasks
    .filter((task) => !["Done", "Completed"].includes(task[4]))
    .slice(0, 4);
  return (
    <>
      <section className="metric-grid">
        <Metric
          icon={Target}
          label="Project health"
          value={summary?.status || "Calculating"}
          detail="calculated from live records"
          trend={`${health}/100`}
          color="#33a27f"
        />
        <Metric
          icon={ListChecks}
          label="Tasks completed"
          value={`${completed}/${total}`}
          detail="stored project tasks"
          trend={`${health ? Math.round((completed / Math.max(total, 1)) * 100) : 0}%`}
          color="#6d5dfc"
        />
        <Metric
          icon={Clock3}
          label="Days to milestone"
          value={summary?.days_to_milestone ?? "—"}
          detail="project target date"
          trend={target}
          color="#ed8b45"
        />
        <Metric
          icon={AlertTriangle}
          label="Open risks"
          value={summary?.open_risks ?? risks.length}
          detail={`${summary?.total_risks ?? risks.length} tracked risks`}
          trend={
            summary?.overdue_tasks
              ? `${summary.overdue_tasks} overdue tasks`
              : "No overdue tasks"
          }
          color="#db6570"
        />
      </section>
      <section className="dashboard-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">PROJECT HEALTH</span>
              <h2>Delivery confidence</h2>
            </div>
            <button className="text-btn">
              Live calculation <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="progress-content">
            <Ring value={health} />
            <div className="health-copy">
              <div className="health-score">
                <strong>{health}</strong>
                <span>/ 100</span>
                <b>{summary?.status || "Calculating"}</b>
              </div>
              <p>
                Calculated from task completion, deadline pressure, open risks,
                and approval history.
              </p>
              {[
                ["Scope", summary?.scope_score ?? 0, "#6d5dfc"],
                ["Schedule", summary?.schedule_score ?? 0, "#33a27f"],
                ["Quality", summary?.quality_score ?? 0, "#ed8b45"],
              ].map(([label, value, color]) => (
                <div className="health-bar" key={label}>
                  <span>{label}</span>
                  <b>{value}%</b>
                  <i>
                    <em style={{ width: `${value}%`, background: color }} />
                  </i>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="panel chart-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">TASK FLOW</span>
              <h2>Actual work by status</h2>
            </div>
            <span className="live-data-label">Live database</span>
          </div>
          <div className="chart-legend">
            <span>
              <i className="planned" />
              Workflow target
            </span>
            <span>
              <i className="actual" />
              Actual tasks
            </span>
          </div>
          <div className="line-chart">
            <div className="chart-y">
              <span>{max}</span>
              <span>{Math.round(max / 2)}</span>
              <span>0</span>
            </div>
            <div className="chart-area">
              <svg
                viewBox="0 0 520 180"
                preserveAspectRatio="none"
                role="img"
                aria-label="Actual task counts by workflow status"
              >
                <polyline
                  points={plannedPoints}
                  fill="none"
                  stroke="#c8c1ff"
                  strokeWidth="2"
                  strokeDasharray="5 6"
                />
                <polyline
                  points={actualPoints}
                  fill="none"
                  stroke="#6d5dfc"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
              <div className="chart-x">
                {flow.map(([label]) => (
                  <span key={label}>{label}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
      <section className="lower-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">UP NEXT</span>
              <h2>Open project tasks</h2>
            </div>
            <button className="text-btn" onClick={add}>
              <Plus size={14} /> Add task
            </button>
          </div>
          <div className="task-list">
            {priorityTasks.length ? (
              priorityTasks.map(([id, title, owner, due, status, tone]) => (
                <div className="task-row" key={id}>
                  <span className="task-check" />
                  <div className="task-main">
                    <strong>{title}</strong>
                    <span>CampusFlow · Due {due}</span>
                  </div>
                  <Avatar
                    initials={owner}
                    color={
                      tone === "amber"
                        ? "#ed8b45"
                        : tone === "blue"
                          ? "#3e91e8"
                          : tone === "green"
                            ? "#33a27f"
                            : "#6d5dfc"
                    }
                    small
                  />
                  <Status value={status} />
                </div>
              ))
            ) : (
              <div className="empty-state">
                <ListChecks size={18} />
                <strong>No open tasks</strong>
                <span>All stored tasks are complete.</span>
              </div>
            )}
          </div>
        </div>
        <Activity rows={activity} />
      </section>
    </>
  );
}
function Activity({ rows = [] }) {
  return (
    <div className="panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">TEAM PULSE</span>
          <h2>Recent activity</h2>
        </div>
        <MoreHorizontal size={17} className="muted-icon" />
      </div>
      <div className="activity-list">
        {rows.length ? (
          rows.map((item) => (
            <div
              className="activity-item"
              key={item.id || `${item.actor}-${item.time_label}`}
            >
              <Avatar
                initials={(item.actor || "SY").slice(0, 2).toUpperCase()}
                color={item.actor === "Risk update" ? "#ed8b45" : "#6d5dfc"}
                small
              />
              <div>
                <p>
                  <strong>{item.actor}</strong> {item.message}
                </p>
                <span>{item.time_label}</span>
              </div>
            </div>
          ))
        ) : (
          <div className="empty-state">
            <Clock3 size={18} />
            <strong>No activity recorded</strong>
            <span>Updates will appear here as the team works.</span>
          </div>
        )}
      </div>
    </div>
  );
}
function Plan({
  tasks,
  token,
  notify,
  onTaskCreated,
  onTaskUpdated,
  onTaskDeleted,
}) {
  return (
    <section className="detail-layout">
      <div className="panel full-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">DELIVERY PLAN</span>
            <h2>Tasks, dependencies, and delivery flow</h2>
          </div>
          <div className="heading-actions">
            <button className="secondary-btn">
              <CalendarDays size={15} /> Gantt view
            </button>
          </div>
        </div>
        <div className="milestone-strip">
          <div>
            <span className="milestone-icon">
              <Check size={15} />
            </span>
            <div>
              <small>Completed</small>
              <strong>Discovery</strong>
            </div>
          </div>
          <div className="milestone-line complete" />
          <div>
            <span className="milestone-icon current">
              <Gauge size={15} />
            </span>
            <div>
              <small>In progress</small>
              <strong>Build MVP</strong>
            </div>
          </div>
          <div className="milestone-line" />
          <div>
            <span className="milestone-icon">
              <Target size={15} />
            </span>
            <div>
              <small>Due Dec 13</small>
              <strong>Demo ready</strong>
            </div>
          </div>
        </div>
        <TaskBoard
          tasks={tasks}
          token={token}
          notify={notify}
          onTaskCreated={onTaskCreated}
          onTaskUpdated={onTaskUpdated}
          onTaskDeleted={onTaskDeleted}
        />
      </div>
    </section>
  );
}
function Table({ rows }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Task</th>
            <th>Owner</th>
            <th>Due date</th>
            <th>Status</th>
            <th>Priority</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map(([id, title, owner, due, status, tone]) => (
            <tr key={id}>
              <td>
                <div className="table-task">
                  <span className="task-check" />
                  {title}
                </div>
              </td>
              <td>
                <Avatar
                  initials={owner}
                  color={tone === "amber" ? "#ed8b45" : "#6d5dfc"}
                  small
                />
              </td>
              <td>{due}</td>
              <td>
                <Status value={status} />
              </td>
              <td>
                <span
                  className={status === "Review" ? "priority high" : "priority"}
                >
                  {status === "Review" ? "High" : "Normal"}
                </span>
              </td>
              <td>
                <MoreHorizontal size={16} className="muted-icon" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Team({ members }) {
  return (
    <section className="detail-layout">
      <div className="panel full-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">CAPACITY PLANNING</span>
            <h2>Team workload</h2>
          </div>
          <button className="select-btn">
            This sprint <ChevronDown size={14} />
          </button>
        </div>
        <div className="team-summary">
          {[
            [members.length, "contributors"],
            [24, "active tasks"],
            ["62%", "average load"],
            ["12h", "available capacity"],
          ].map(([x, y]) => (
            <div key={y}>
              <strong>{x}</strong>
              <span>{y}</span>
            </div>
          ))}
        </div>
        <div className="workload-list">
          {members.map(([i, n, r, l, c]) => (
            <div className="workload-row" key={i}>
              <Avatar initials={i} color={c} />
              <div className="person-details">
                <strong>{n}</strong>
                <span>{r}</span>
              </div>
              <div className="load-track">
                <div>
                  <span>Current allocation</span>
                  <b>{l}%</b>
                </div>
                <i>
                  <em style={{ width: `${l}%`, background: c }} />
                </i>
              </div>
              <span className={`load-status ${l > 75 ? "busy" : "available"}`}>
                {l > 75 ? "Near capacity" : "Available"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
function Risks({ rows }) {
  const risks = rows.length
    ? rows
    : [
        [
          "Third-party API dependency",
          "Riya Shah",
          "High",
          "Medium",
          "Mitigating",
          "#ed8b45",
        ],
        [
          "Late faculty feedback",
          "Aarav Kapoor",
          "Medium",
          "Medium",
          "Monitoring",
          "#e0a52b",
        ],
        [
          "Scope creep in analytics",
          "Nisha Mehta",
          "Medium",
          "Low",
          "Accepted",
          "#33a27f",
        ],
      ];
  return (
    <section className="detail-layout">
      <div className="panel full-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">RISK REGISTER</span>
            <h2>Risks & issues</h2>
          </div>
          <button className="primary-btn">
            <Plus size={15} /> Log risk
          </button>
        </div>
        <div className="risk-callout">
          <div className="risk-callout-icon">
            <AlertTriangle size={18} />
          </div>
          <div>
            <strong>One risk needs a decision this week</strong>
            <p>
              The API provider’s rate limit may affect the reporting demo.
              Consider a fallback data source before Dec 09.
            </p>
          </div>
          <button className="text-btn">
            Review plan <ArrowUpRight size={14} />
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Risk / issue</th>
                <th>Owner</th>
                <th>Impact</th>
                <th>Probability</th>
                <th>Response</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {risks.map(([title, owner, impact, prob, status, color]) => (
                <tr key={title}>
                  <td>
                    <div className="risk-title">
                      <i style={{ background: color }} />
                      {title}
                    </div>
                  </td>
                  <td>{owner}</td>
                  <td className="risk-level">{impact}</td>
                  <td>{prob}</td>
                  <td>
                    <Status value={status} />
                  </td>
                  <td>
                    <MoreHorizontal size={16} className="muted-icon" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function LoginScreen({ onLogin, onHome }) {
  const [register, setRegister] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [name, setName] = useState("");
  const [regRole, setRegRole] = useState("student");
  const [email, setEmail] = useState("admin@campusflow.local");
  const [password, setPassword] = useState("CampusFlow123!");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const result = register
        ? await registerCampusFlow(name, email, password, regRole)
        : await loginCampusFlow(email, password);
      onLogin(result.access_token, result.account);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };
  const startReset = async (event) => {
    event.preventDefault();
    setError("");
    setResetMessage("");
    setSubmitting(true);
    try {
      const result = await requestPasswordReset(email);
      setResetToken(result.demo_token || "");
      setResetMessage(
        "Reset instructions prepared. For this local demo, use the token shown below.",
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };
  const finishReset = async (event) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await confirmPasswordReset(email, resetToken, password);
      setResetMode(false);
      setResetMessage("Password updated. You can sign in now.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <div className="login-shell">
      <div className="login-card">
        <button
          type="button"
          className="brand login-brand brand-home"
          onClick={onHome}
          aria-label="Go to CampusFlow landing page"
        >
          <span className="brand-mark">
            <Sparkles size={17} />
          </span>
          <span>
            campus<span className="brand-accent">flow</span>
          </span>
        </button>
        <span className="eyebrow">PROJECT WORKSPACE</span>
        <h1>
          {resetMode
            ? "Reset your password"
            : register
              ? "Create your account"
              : "Welcome back"}
        </h1>
        <p>
          {resetMode
            ? "Recover access securely with a time-limited reset token."
            : register
              ? "Join your project workspace and start collaborating."
              : "Sign in to keep your academic project moving."}
        </p>
        {resetMode ? (
          <form onSubmit={resetToken ? finishReset : startReset}>
            <label>
              Email
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            {resetToken && (
              <label>
                Reset token
                <input
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                />
              </label>
            )}
            {resetToken && (
              <label>
                New password
                <input
                  required
                  minLength={8}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </label>
            )}
            {error && <div className="login-error">{error}</div>}
            {resetMessage && (
              <div className="login-success">{resetMessage}</div>
            )}
            <button className="primary-btn login-submit">
              {resetToken ? "Update password" : "Send reset link"}{" "}
              <ArrowUpRight size={15} />
            </button>
          </form>
        ) : (
          <form onSubmit={submit}>
            {register && (
              <>
                <label>
                  Full name
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                  />
                </label>
                <label>
                  Role
                  <select
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value)}
                  >
                    <option value="student">Student</option>
                    <option value="faculty">Faculty</option>
                  </select>
                </label>
              </>
            )}
            <label>
              Email
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label>
              Password
              <input
                required
                minLength={8}
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {error && <div className="login-error">{error}</div>}
            <button className="primary-btn login-submit" disabled={submitting}>
              {submitting
                ? "Please wait…"
                : register
                  ? "Create account"
                  : "Sign in"}{" "}
              <ArrowUpRight size={15} />
            </button>
          </form>
        )}
        {!register && !resetMode && (
          <div className="demo-note">
            <strong>Local demo account</strong>
            <span>Admin: admin@campusflow.local · CampusFlow123!</span>
            <span>Faculty: faculty@campusflow.local · Faculty123!</span>
          </div>
        )}
        {!register && !resetMode && (
          <button
            className="auth-switch"
            onClick={() => {
              setResetMode(true);
              setError("");
              setResetMessage("");
            }}
          >
            Forgot password?
          </button>
        )}
        <button
          className="auth-switch"
          onClick={() => {
            setRegister(!register);
            setResetMode(false);
            setError("");
          }}
        >
          {register
            ? "Already have an account? Sign in"
            : "New to CampusFlow? Create an account"}
        </button>
      </div>
    </div>
  );
}

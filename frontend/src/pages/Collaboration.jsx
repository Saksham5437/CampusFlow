import { useEffect, useState } from "react";
import {
  Bell,
  CalendarDays,
  Check,
  Clock3,
  FileText,
  GitCommitHorizontal,
  MessageCircle,
  Plus,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  createCollaborationItem,
  getCollaboration,
} from "../services/campusflowApi";
import "./Collaboration.css";

const TABS = [
  ["Team chat", MessageCircle],
  ["Announcements", Bell],
  ["Shared notes", FileText],
  ["Meetings", CalendarDays],
  ["Decision log", ShieldCheck],
  ["Version history", GitCommitHorizontal],
];

export default function Collaboration({ projectId, token, notify }) {
  const [active, setActive] = useState("Team chat");
  const [data, setData] = useState(null);
  const [draft, setDraft] = useState({});
  const load = () =>
    getCollaboration(projectId, token)
      .then(setData)
      .catch((error) => notify(error.message));
  useEffect(() => {
    load();
  }, [projectId, token]);
  if (!data)
    return (
      <div className="panel collaboration-loading">
        Loading shared collaboration space…
      </div>
    );
  const submit = async (event) => {
    event.preventDefault();
    const kind = {
      "Team chat": "messages",
      Announcements: "announcements",
      "Shared notes": "notes",
      Meetings: "meetings",
      "Decision log": "decisions",
      "Version history": "versions",
    }[active];
    const payload =
      active === "Team chat"
        ? { body: draft.body || "" }
        : active === "Announcements"
          ? { title: draft.title || "", body: draft.body || "" }
          : active === "Shared notes"
            ? { title: draft.title || "", body: draft.body || "" }
            : active === "Meetings"
              ? {
                  title: draft.title || "",
                  scheduled_for: draft.scheduled_for || "",
                  attendees: draft.attendees || "Project team",
                }
              : active === "Decision log"
                ? {
                    title: draft.title || "",
                    outcome: draft.outcome || "",
                    rationale: draft.rationale || "",
                  }
                : { label: draft.label || "", summary: draft.summary || "" };
    if (!Object.values(payload).some((value) => value.trim())) return;
    try {
      await createCollaborationItem(projectId, kind, payload, token);
      setDraft({});
      await load();
      notify(`${active} updated`);
    } catch (error) {
      notify(error.message);
    }
  };
  return (
    <section className="collaboration-page">
      <div className="collaboration-hero panel">
        <div>
          <span className="eyebrow">COLLABORATION HUB</span>
          <h2>Keep the team in the same room.</h2>
          <p>
            Conversations, decisions, meetings and project evidence stay
            connected to the workspace.
          </p>
        </div>
        <div className="collaboration-hero-meta">
          <Users size={17} />
          <span>
            <strong>{data.current_user}</strong>
            <small>Shared project workspace</small>
          </span>
        </div>
      </div>
      <div
        className="collaboration-tabs"
        role="tablist"
        aria-label="Collaboration tools"
      >
        {TABS.map(([label, Icon]) => (
          <button
            key={label}
            className={active === label ? "active" : ""}
            onClick={() => setActive(label)}
            role="tab"
            aria-selected={active === label}
          >
            <Icon size={14} />
            {label}
          </button>
        ))}
      </div>
      <div className="collaboration-layout">
        <section className="panel collaboration-main">
          <div className="collaboration-heading">
            <div>
              <span className="eyebrow">{active.toUpperCase()}</span>
              <h3>{heading(active)}</h3>
            </div>
            <span className="collaboration-count">
              {countFor(active, data)} records
            </span>
          </div>
          {active === "Team chat" && (
            <div className="chat-list">
              {data.messages.length ? (
                data.messages.map((item) => (
                  <div className="chat-row" key={item.id}>
                    <span className="chat-avatar">{initials(item.author)}</span>
                    <div>
                      <div>
                        <strong>{item.author}</strong>
                        <small>{formatDate(item.created_at)}</small>
                      </div>
                      <p>{item.body}</p>
                    </div>
                  </div>
                ))
              ) : (
                <Empty text="No team messages yet." />
              )}
            </div>
          )}
          {active === "Announcements" && (
            <div className="record-list">
              {data.announcements.length ? (
                data.announcements.map((item) => (
                  <div className="record-card" key={item.id}>
                    <div className="record-icon announcement">
                      <Bell size={15} />
                    </div>
                    <div>
                      <strong>{item.title}</strong>
                      <small>{formatDate(item.created_at)}</small>
                      <p>{item.body}</p>
                    </div>
                  </div>
                ))
              ) : (
                <Empty text="No announcements yet." />
              )}
            </div>
          )}
          {active === "Shared notes" && (
            <div className="record-list">
              {data.notes.length ? (
                data.notes.map((item) => (
                  <div className="record-card" key={item.id}>
                    <div className="record-icon note">
                      <FileText size={15} />
                    </div>
                    <div>
                      <strong>{item.title}</strong>
                      <small>Updated {formatDate(item.updated_at)}</small>
                      <p>{item.body}</p>
                    </div>
                  </div>
                ))
              ) : (
                <Empty text="No shared notes yet." />
              )}
            </div>
          )}
          {active === "Meetings" && (
            <div className="record-list">
              {data.meetings.length ? (
                data.meetings.map((item) => (
                  <div className="record-card meeting-card" key={item.id}>
                    <div className="record-icon meeting">
                      <CalendarDays size={15} />
                    </div>
                    <div>
                      <strong>{item.title}</strong>
                      <small>{item.scheduled_for}</small>
                      <p>{item.attendees}</p>
                    </div>
                    <Clock3 size={15} className="muted-icon" />
                  </div>
                ))
              ) : (
                <Empty text="No meetings scheduled yet." />
              )}
            </div>
          )}
          {active === "Decision log" && (
            <div className="record-list">
              {data.decisions.length ? (
                data.decisions.map((item) => (
                  <div className="record-card" key={item.id}>
                    <div className="record-icon decision">
                      <Check size={15} />
                    </div>
                    <div>
                      <strong>{item.title}</strong>
                      <small>{formatDate(item.created_at)}</small>
                      <p>
                        <b>Outcome:</b> {item.outcome}
                      </p>
                      <p>
                        <b>Why:</b> {item.rationale}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <Empty text="No project decisions logged yet." />
              )}
            </div>
          )}
          {active === "Version history" && (
            <div className="record-list">
              {data.versions.length ? (
                data.versions.map((item) => (
                  <div className="record-card version-card" key={item.id}>
                    <span className="version-label">{item.label}</span>
                    <div>
                      <strong>{item.summary}</strong>
                      <small>{formatDate(item.created_at)}</small>
                    </div>
                  </div>
                ))
              ) : (
                <Empty text="No version snapshots yet." />
              )}
            </div>
          )}
        </section>
        <aside className="panel collaboration-compose">
          <div className="compose-head">
            <div>
              <span className="eyebrow">ADD TO PROJECT</span>
              <h3>{composeTitle(active)}</h3>
            </div>
            <Plus size={16} className="muted-icon" />
          </div>
          <form onSubmit={submit}>
            {active === "Team chat" && (
              <label>
                Message
                <textarea
                  value={draft.body || ""}
                  onChange={(event) =>
                    setDraft({ ...draft, body: event.target.value })
                  }
                  placeholder="Share an update with the team…"
                  autoFocus
                />
              </label>
            )}
            {[
              "Announcements",
              "Shared notes",
              "Meetings",
              "Decision log",
              "Version history",
            ].includes(active) && (
              <label>
                {active === "Version history" ? "Version label" : "Title"}
                <input
                  value={
                    draft[active === "Version history" ? "label" : "title"] ||
                    ""
                  }
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      [active === "Version history" ? "label" : "title"]:
                        event.target.value,
                    })
                  }
                  placeholder={
                    active === "Meetings"
                      ? "e.g. Sprint review"
                      : "Give this record a clear title"
                  }
                />
              </label>
            )}
            {active === "Meetings" && (
              <>
                <label>
                  Scheduled for
                  <input
                    value={draft.scheduled_for || ""}
                    onChange={(event) =>
                      setDraft({ ...draft, scheduled_for: event.target.value })
                    }
                    placeholder="Dec 12 · 4:00 PM"
                  />
                </label>
                <label>
                  Attendees
                  <input
                    value={draft.attendees || ""}
                    onChange={(event) =>
                      setDraft({ ...draft, attendees: event.target.value })
                    }
                    placeholder="Project team, Faculty reviewer"
                  />
                </label>
              </>
            )}
            {active !== "Team chat" && active !== "Meetings" && (
              <label>
                {active === "Decision log" ? "Outcome" : "Details"}
                <textarea
                  value={
                    draft[active === "Decision log" ? "outcome" : "body"] ||
                    draft.summary ||
                    ""
                  }
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      [active === "Decision log"
                        ? "outcome"
                        : active === "Version history"
                          ? "summary"
                          : "body"]: event.target.value,
                    })
                  }
                  placeholder="Write the project evidence here…"
                />
              </label>
            )}
            {active === "Decision log" && (
              <label>
                Rationale
                <textarea
                  value={draft.rationale || ""}
                  onChange={(event) =>
                    setDraft({ ...draft, rationale: event.target.value })
                  }
                  placeholder="Why was this decision made?"
                />
              </label>
            )}
            <button className="primary-btn">
              <Send size={14} /> Save{" "}
              {active === "Team chat"
                ? "message"
                : active.slice(0, -1).toLowerCase()}
            </button>
          </form>
          <div className="compose-tip">
            <ShieldCheck size={14} />
            <span>
              Every collaboration record is linked to the project and included
              in the audit trail.
            </span>
          </div>
        </aside>
      </div>
    </section>
  );
}

function heading(active) {
  return {
    "Team chat": "Project conversation",
    Announcements: "Important updates",
    "Shared notes": "Working documents",
    Meetings: "Upcoming sessions",
    "Decision log": "Why the team chose it",
    "Version history": "Evidence of progress",
  }[active];
}
function composeTitle(active) {
  return {
    "Team chat": "Send a message",
    Announcements: "Publish announcement",
    "Shared notes": "Create shared note",
    Meetings: "Schedule meeting",
    "Decision log": "Log a decision",
    "Version history": "Create snapshot",
  }[active];
}
function countFor(active, data) {
  return data[
    {
      "Team chat": "messages",
      Announcements: "announcements",
      "Shared notes": "notes",
      Meetings: "meetings",
      "Decision log": "decisions",
      "Version history": "versions",
    }[active]
  ].length;
}
function formatDate(value) {
  return new Date(value).toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
function initials(name) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
function Empty({ text }) {
  return <div className="collaboration-empty">{text}</div>;
}

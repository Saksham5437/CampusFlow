import { useMemo } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CalendarClock,
  Gauge,
  Lightbulb,
  ShieldAlert,
  Target,
  Users,
} from "lucide-react";
import "./Analytics.css";

export default function Analytics({ tasks, members, risks }) {
  const rows = tasks.map(([id, title, owner, due, status, tone, priority]) => ({
    id,
    title,
    owner,
    due,
    status,
    tone,
    priority,
  }));
  const completed = rows.filter((task) =>
    ["Done", "Completed"].includes(task.status),
  ).length;
  const total = rows.length;
  const progress = total ? Math.round((completed / total) * 100) : 0;
  const urgent = rows.filter(
    (task) =>
      ["Today", "Tomorrow"].includes(task.due) &&
      !["Done", "Completed"].includes(task.status),
  ).length;
  const scheduleVariance = urgent
    ? `-${urgent} task${urgent > 1 ? "s" : ""}`
    : "On plan";
  const burndown = buildBurndown(Math.max(total, 1), completed);
  const forecast =
    progress >= 100
      ? "Complete"
      : progress > 0
        ? `${Math.max(1, Math.ceil((100 - progress) / Math.max(progress, 1)))} sprint${Math.ceil((100 - progress) / Math.max(progress, 1)) > 1 ? "s" : ""}`
        : "Next sprint";
  const performance = useMemo(
    () =>
      members
        .filter((member) => member[2] !== "Faculty")
        .map((member) => {
          const owned = rows.filter((task) => task.owner === member[0]);
          const done = owned.filter((task) =>
            ["Done", "Completed"].includes(task.status),
          ).length;
          return {
            initials: member[0],
            name: member[1],
            color: member[4],
            allocation: member[3] || 0,
            owned: owned.length,
            done,
            efficiency: owned.length
              ? Math.round((done / owned.length) * 100)
              : 0,
          };
        }),
    [members, tasks],
  );
  const riskItems = risks.map(
    ([title, owner, impact, probability, response, color]) => ({
      title,
      owner,
      impact,
      probability,
      response,
      color,
    }),
  );
  const suggestions = buildSuggestions(performance, urgent);
  return (
    <section className="analytics-page">
      <div className="analytics-hero panel">
        <div>
          <span className="eyebrow">ADVANCED ANALYTICS</span>
          <h2>Make the next project decision visible.</h2>
          <p>
            Live delivery signals calculated from tasks, deadlines, workload and
            risk records.
          </p>
        </div>
        <div className="analytics-hero-mark">
          <BarChart3 size={22} />
        </div>
      </div>
      <div className="analytics-metrics">
        <Metric
          icon={Gauge}
          label="Completion"
          value={`${progress}%`}
          detail={`${completed}/${rows.length || 0} tasks complete`}
          color="#6d5dfc"
        />
        <Metric
          icon={CalendarClock}
          label="Schedule variance"
          value={scheduleVariance}
          detail={urgent ? "urgent due dates" : "no urgent tasks"}
          color="#ed8b45"
        />
        <Metric
          icon={Target}
          label="Forecast"
          value={forecast}
          detail="based on current velocity"
          color="#33a27f"
        />
        <Metric
          icon={ShieldAlert}
          label="Risk exposure"
          value={`${riskItems.filter((risk) => risk.impact === "High").length} high`}
          detail={`${riskItems.length} tracked risks`}
          color="#db6570"
        />
      </div>
      <div className="analytics-grid">
        <ChartPanel
          title="Burndown chart"
          eyebrow="SPRINT DELIVERY"
          icon={ArrowDownRight}
          note="Remaining work should move down as tasks are completed."
        >
          <BurndownChart data={burndown} />
        </ChartPanel>
        <ChartPanel
          title="Schedule variance"
          eyebrow="DEADLINE PRESSURE"
          icon={CalendarClock}
          note="Urgent unfinished tasks are counted as schedule pressure."
        >
          <div className="variance-visual">
            <div className="variance-score">
              <strong>{urgent ? urgent : 0}</strong>
              <span>urgent tasks</span>
            </div>
            <div className="variance-bars">
              <Bar
                label="On schedule"
                value={Math.max(0, rows.length - urgent)}
                total={rows.length || 1}
                color="#33a27f"
              />
              <Bar
                label="Needs attention"
                value={urgent}
                total={rows.length || 1}
                color="#ed8b45"
              />
            </div>
          </div>
        </ChartPanel>
      </div>
      <div className="analytics-grid">
        <ChartPanel
          title="Team performance trends"
          eyebrow="DELIVERY BY OWNER"
          icon={Users}
          note="Efficiency = completed tasks ÷ owned tasks; allocation shows current capacity."
        >
          <div className="performance-list">
            {performance.map((member) => (
              <div className="performance-row" key={member.initials}>
                <span
                  className="performance-avatar"
                  style={{
                    background: `${member.color}18`,
                    color: member.color,
                  }}
                >
                  {member.initials}
                </span>
                <div>
                  <strong>{member.name}</strong>
                  <small>
                    {member.done}/{member.owned} complete · {member.allocation}%
                    allocated
                  </small>
                  <i>
                    <em
                      style={{
                        width: `${member.efficiency}%`,
                        background: member.color,
                      }}
                    />
                  </i>
                </div>
                <b>{member.efficiency}%</b>
              </div>
            ))}
          </div>
        </ChartPanel>
        <ChartPanel
          title="Risk prediction"
          eyebrow="EARLY WARNING SIGNALS"
          icon={ShieldAlert}
          note="Exposure score combines impact and probability to prioritize review."
        >
          <div className="risk-prediction-list">
            {riskItems.map((risk) => {
              const score =
                risk.impact === "High"
                  ? risk.probability === "High"
                    ? 90
                    : 70
                  : risk.probability === "High"
                    ? 60
                    : risk.probability === "Medium"
                      ? 45
                      : 25;
              return (
                <div className="risk-prediction-row" key={risk.title}>
                  <span
                    className="risk-signal"
                    style={{ background: risk.color }}
                  />
                  <div>
                    <strong>{risk.title}</strong>
                    <small>
                      {risk.owner} · {risk.response}
                    </small>
                    <i>
                      <em
                        style={{ width: `${score}%`, background: risk.color }}
                      />
                    </i>
                  </div>
                  <b>{score}</b>
                </div>
              );
            })}
          </div>
        </ChartPanel>
      </div>
      <div className="analytics-grid">
        <ChartPanel
          title="Workload balancing suggestions"
          eyebrow="CAPACITY ACTIONS"
          icon={Lightbulb}
          note="Recommendations are generated from allocation and unfinished work."
        >
          <div className="suggestion-list">
            {suggestions.map((suggestion) => (
              <div className="suggestion-row" key={suggestion}>
                <Lightbulb size={14} />
                {suggestion}
              </div>
            ))}
          </div>
        </ChartPanel>
        <ChartPanel
          title="Project completion forecast"
          eyebrow="DELIVERY OUTLOOK"
          icon={Target}
          note="Forecast updates as tasks move across the Kanban board."
        >
          <div className="forecast-visual">
            <div
              className="forecast-track"
              style={{ "--progress": `${progress}%` }}
            >
              <span className="forecast-now" style={{ left: `${progress}%` }}>
                <i />
                Today
              </span>
              <span className="forecast-target">
                <i />
                Target demo
              </span>
            </div>
            <div className="forecast-labels">
              <span>0% delivered</span>
              <strong>{progress}% current</strong>
              <span>100% complete</span>
            </div>
            <p>
              {progress
                ? `At the current delivery rate, the remaining work is expected in approximately ${forecast}.`
                : "Complete the first task to establish a reliable delivery velocity."}
            </p>
          </div>
        </ChartPanel>
      </div>
    </section>
  );
}

function Metric({ icon: Icon, label, value, detail, color }) {
  return (
    <div className="analytics-metric">
      <span style={{ color, background: `${color}14` }}>
        <Icon size={16} />
      </span>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
        <em>{detail}</em>
      </div>
    </div>
  );
}
function ChartPanel({ title, eyebrow, icon: Icon, note, children }) {
  return (
    <section className="panel analytics-panel">
      <div className="analytics-panel-head">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h3>{title}</h3>
        </div>
        <Icon size={17} className="muted-icon" />
      </div>
      <p className="analytics-note">{note}</p>
      {children}
    </section>
  );
}
function Bar({ label, value, total, color }) {
  return (
    <div className="variance-bar">
      <div>
        <span>{label}</span>
        <b>{value}</b>
      </div>
      <i>
        <em
          style={{
            width: `${Math.round((value / total) * 100)}%`,
            background: color,
          }}
        />
      </i>
    </div>
  );
}
function BurndownChart({ data }) {
  const max = Math.max(...data.map((item) => item.planned), 1);
  const points = data
    .map(
      (item, index) =>
        `${(index / (data.length - 1)) * 100},${100 - (item.remaining / max) * 80}`,
    )
    .join(" ");
  const planned = data
    .map(
      (item, index) =>
        `${(index / (data.length - 1)) * 100},${100 - (item.planned / max) * 80}`,
    )
    .join(" ");
  return (
    <div
      className="burndown-chart"
      role="img"
      aria-label="Burndown chart comparing planned and actual remaining work"
    >
      <div className="chart-y-labels">
        <span>{max}</span>
        <span>{Math.round(max / 2)}</span>
        <span>0</span>
      </div>
      <div className="burndown-area">
        <div className="grid-lines">
          <i />
          <i />
          <i />
        </div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline
            points={planned}
            fill="none"
            stroke="#c9c3ff"
            strokeWidth="2"
            strokeDasharray="4 4"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points={points}
            fill="none"
            stroke="#6d5dfc"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <div className="chart-x-labels">
          {data.map((item) => (
            <span key={item.label}>{item.label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
function buildBurndown(total, completed) {
  const labels = ["Start", "Day 2", "Day 4", "Day 6", "Today"];
  const remaining = Math.max(0, total - completed);
  return labels.map((label, index) => ({
    label,
    planned: Math.max(
      0,
      total - Math.round((total / (labels.length - 1)) * index),
    ),
    remaining:
      index === labels.length - 1
        ? remaining
        : Math.max(
            remaining,
            total - Math.round((total / (labels.length - 1)) * index * 0.4),
          ),
  }));
}
function buildSuggestions(performance, urgent) {
  const suggestions = [];
  const busy = performance.filter(
    (member) => member.allocation >= 75 && member.efficiency < 100,
  );
  const available = performance.filter((member) => member.allocation < 60);
  if (busy.length && available.length)
    suggestions.push(
      `Move one unstarted task from ${busy[0].name} to ${available[0].name}.`,
    );
  else if (busy.length)
    suggestions.push(
      `${busy[0].name} is near capacity; avoid assigning new work this sprint.`,
    );
  else
    suggestions.push(
      "Current allocations are balanced; review again after the next task update.",
    );
  if (urgent)
    suggestions.push(
      `Review ${urgent} urgent due date${urgent > 1 ? "s" : ""} in the next stand-up.`,
    );
  suggestions.push(
    "Use the contribution calculator in Academic toolkit after each weekly review.",
  );
  return suggestions;
}

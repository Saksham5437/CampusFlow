import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Check,
  ClipboardList,
  Copy,
  Download,
  FileText,
  GitBranch,
  GraduationCap,
  Lightbulb,
  Presentation,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import "./AcademicToolkit.css";

const REPORT_SECTIONS = [
  ["Cover Page", "Project title, course, team members and date."],
  ["1. Introduction", "Problem statement, objectives, scope and stakeholders."],
  [
    "2. Requirements",
    "Functional/non-functional requirements and assumptions.",
  ],
  [
    "3. Selected Process Model",
    "Diagram, phases/iterations and justification.",
  ],
  ["4. Project Plan", "WBS, task allocation, schedule, milestones and risks."],
  [
    "5. Software Design",
    "DFD Level 0/1/2, data dictionary, sequence/transaction and architecture diagrams.",
  ],
  [
    "6. Tools and Collaboration",
    "Trello/OpenProject board, GitHub repository and contribution evidence.",
  ],
  [
    "7. Ethical and Professional Considerations",
    "Issues, impact and mitigation.",
  ],
  ["8. Conclusion and References", "Summary, limitations and cited sources."],
];
const PPT_SLIDES = [
  "Title and team",
  "Problem statement",
  "Objectives and scope",
  "Stakeholders and users",
  "Requirements",
  "Process model",
  "Project plan and milestones",
  "System architecture",
  "DFD/UML design",
  "Live project dashboard",
  "Risks, ethics and mitigation",
  "Conclusion and future scope",
];
const VIVA_QUESTIONS = [
  [
    "Project motivation",
    "Why did you choose this problem and who benefits from the solution?",
  ],
  [
    "Requirements",
    "How did you identify functional and non-functional requirements?",
  ],
  [
    "Process model",
    "Why is your selected process model suitable for this project?",
  ],
  [
    "Architecture",
    "Explain the separation between the frontend, backend and database.",
  ],
  [
    "Data flow",
    "Walk through what happens when a student creates and updates a task.",
  ],
  [
    "Security",
    "How are authentication, role permissions and audit logs handled?",
  ],
  ["Testing", "Which test cases prove that the most important workflows work?"],
  [
    "Project management",
    "How did your team track risks, workload and contribution?",
  ],
  [
    "Limitations",
    "What would you improve before deploying this system to a college?",
  ],
];

export default function AcademicToolkit({ tasks, members, notify }) {
  const [active, setActive] = useState("Report & PPT");
  const [projectName, setProjectName] = useState(
    "CampusFlow Academic Project Workspace",
  );
  const [problem, setProblem] = useState(
    "Student project work is fragmented across chats, spreadsheets and documents, making progress and contribution difficult to track.",
  );
  const [technologies, setTechnologies] = useState(
    "React, FastAPI, SQLite, JWT authentication",
  );
  const [weeklyFocus, setWeeklyFocus] = useState(
    "Complete the MVP review workflow and prepare the faculty demonstration.",
  );
  const [allocation, setAllocation] = useState(() =>
    Object.fromEntries(members.map((member) => [member[0], member[3]])),
  );
  const contributorMembers = members.filter(
    (member) => member[2] !== "Faculty",
  );
  useEffect(() => {
    setAllocation((old) =>
      Object.fromEntries(
        contributorMembers.map((member) => [
          member[0],
          old[member[0]] ?? member[3] ?? 0,
        ]),
      ),
    );
  }, [members]);
  const taskObjects = tasks.map(
    ([id, title, owner, due, status, tone, priority]) => ({
      id,
      title,
      owner,
      due,
      status,
      tone,
      priority,
    }),
  );
  const completed = taskObjects.filter((task) =>
    ["Done", "Completed"].includes(task.status),
  ).length;
  const progress = taskObjects.length
    ? Math.round((completed / taskObjects.length) * 100)
    : 0;
  const reportText = useMemo(
    () =>
      REPORT_SECTIONS.map(([title, detail]) => `${title}\n${detail}`).join(
        "\n\n",
      ),
    [],
  );
  const pptText = useMemo(
    () =>
      PPT_SLIDES.map(
        (slide, index) =>
          `Slide ${index + 1}: ${slide}\nSuggested content: ${slide === "Live project dashboard" ? "Insert a screenshot of the Overview, Project plan and Faculty portal pages." : `Explain ${slide.toLowerCase()} using the project evidence.`}`,
      ).join("\n\n"),
    [],
  );
  const weeklyText = `Weekly Progress Report — ${projectName}\n\nFocus: ${weeklyFocus}\nTasks tracked: ${taskObjects.length}\nTasks completed: ${completed}\nProgress: ${progress}%\nOpen risks: 3\nNext action: Review the remaining tasks with the faculty reviewer.`;
  const synopsisText = `Project Synopsis — ${projectName}\n\nProblem: ${problem}\n\nProposed solution: CampusFlow centralizes academic project planning, tasks, milestones, workload, risks and faculty review in one role-based workspace.\n\nTechnology: ${technologies}\n\nExpected outcome: Better visibility, accountable collaboration, evidence-based faculty evaluation and a clear path from project idea to final demo.`;
  const copy = async (text) => {
    await navigator.clipboard?.writeText(text);
    notify("Generated content copied");
  };
  const download = (filename, text) => {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
    notify("File downloaded");
  };
  const updateAllocation = (initials, value) =>
    setAllocation((old) => ({
      ...old,
      [initials]: Math.max(0, Number(value) || 0),
    }));
  const totalAllocation =
    contributorMembers.reduce(
      (sum, member) => sum + (Number(allocation[member[0]]) || 0),
      0,
    ) || 1;
  return (
    <section className="academic-toolkit">
      <div className="toolkit-hero panel">
        <div>
          <span className="eyebrow">ACADEMIC TOOLKIT</span>
          <h2>Turn project evidence into submission-ready content.</h2>
          <p>
            Generate structured report sections, presentation content, diagrams,
            weekly updates and viva preparation from the live workspace.
          </p>
        </div>
        <span className="toolkit-hero-icon">
          <GraduationCap size={23} />
        </span>
      </div>
      <div
        className="toolkit-tabs"
        role="tablist"
        aria-label="Academic toolkit"
      >
        <Tab
          label="Report & PPT"
          icon={FileText}
          active={active}
          setActive={setActive}
        />
        <Tab
          label="Diagrams"
          icon={GitBranch}
          active={active}
          setActive={setActive}
        />
        <Tab
          label="Synopsis & weekly"
          icon={ClipboardList}
          active={active}
          setActive={setActive}
        />
        <Tab
          label="Viva & contribution"
          icon={Lightbulb}
          active={active}
          setActive={setActive}
        />
      </div>
      {active === "Report & PPT" && (
        <div className="toolkit-grid">
          <GeneratorPanel
            title="Automatic report structure"
            icon={FileText}
            action={() =>
              download("campusflow-report-structure.txt", reportText)
            }
          >
            <div className="report-outline">
              {REPORT_SECTIONS.map(([title, detail]) => (
                <div key={title}>
                  <strong>{title}</strong>
                  <span>{detail}</span>
                </div>
              ))}
            </div>
          </GeneratorPanel>
          <GeneratorPanel
            title="PPT content generator"
            icon={Presentation}
            action={() =>
              download("campusflow-presentation-outline.txt", pptText)
            }
          >
            <div className="slide-list">
              {PPT_SLIDES.map((slide, index) => (
                <div key={slide}>
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <strong>{slide}</strong>
                  <small>
                    {slide === "Live project dashboard"
                      ? "Use real localhost screenshots."
                      : "Presentation-ready talking points."}
                  </small>
                </div>
              ))}
            </div>
          </GeneratorPanel>
        </div>
      )}
      {active === "Diagrams" && <DiagramStudio notify={notify} />}
      {active === "Synopsis & weekly" && (
        <div className="toolkit-grid">
          <GeneratorPanel
            title="Project synopsis generator"
            icon={Sparkles}
            action={() => copy(synopsisText)}
          >
            <label className="tool-input">
              Project name
              <input
                value={projectName}
                onChange={(event) => setProjectName(event.target.value)}
              />
            </label>
            <label className="tool-input">
              Problem statement
              <textarea
                value={problem}
                onChange={(event) => setProblem(event.target.value)}
              />
            </label>
            <label className="tool-input">
              Technology stack
              <input
                value={technologies}
                onChange={(event) => setTechnologies(event.target.value)}
              />
            </label>
            <GeneratedOutput text={synopsisText} />
          </GeneratorPanel>
          <GeneratorPanel
            title="Weekly progress report"
            icon={RefreshCw}
            action={() =>
              download("campusflow-weekly-progress.txt", weeklyText)
            }
          >
            <label className="tool-input">
              This week's focus
              <textarea
                value={weeklyFocus}
                onChange={(event) => setWeeklyFocus(event.target.value)}
              />
            </label>
            <div className="weekly-progress">
              <strong>{progress}%</strong>
              <span>
                {completed} of {taskObjects.length} tracked tasks complete
              </span>
              <i>
                <em style={{ width: `${progress}%` }} />
              </i>
            </div>
            <GeneratedOutput text={weeklyText} />
          </GeneratorPanel>
        </div>
      )}
      {active === "Viva & contribution" && (
        <div className="toolkit-grid">
          <GeneratorPanel
            title="Viva preparation"
            icon={Lightbulb}
            action={() =>
              download(
                "campusflow-viva-questions.txt",
                VIVA_QUESTIONS.map(([q, a], i) => `${i + 1}. ${q}\n${a}`).join(
                  "\n\n",
                ),
              )
            }
          >
            <div className="viva-list">
              {VIVA_QUESTIONS.map(([question, answer], index) => (
                <details key={question} open={index < 2}>
                  <summary>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    {question}
                  </summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </GeneratorPanel>
          <GeneratorPanel
            title="Contribution percentage"
            icon={BarChart3}
            action={() =>
              download(
                "campusflow-contribution-report.txt",
                contributorMembers
                  .map(
                    (member) =>
                      `${member[1]}: ${Math.round(((Number(allocation[member[0]]) || 0) / totalAllocation) * 100)}%`,
                  )
                  .join("\n"),
              )
            }
          >
            <p className="tool-note">
              Adjust the evidence-based workload values, then use the normalized
              percentages in the report.
            </p>
            <div className="contribution-list">
              {contributorMembers.map((member) => {
                const percent = Math.round(
                  ((Number(allocation[member[0]]) || 0) / totalAllocation) *
                    100,
                );
                return (
                  <div className="contribution-row" key={member[0]}>
                    <div>
                      <span
                        className="contribution-avatar"
                        style={{
                          background: `${member[4]}18`,
                          color: member[4],
                        }}
                      >
                        {member[0]}
                      </span>
                      <strong>{member[1]}</strong>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={allocation[member[0]] ?? 0}
                        onChange={(event) =>
                          updateAllocation(member[0], event.target.value)
                        }
                        aria-label={`${member[1]} workload`}
                      />
                    </div>
                    <i>
                      <em
                        style={{ width: `${percent}%`, background: member[4] }}
                      />
                    </i>
                    <b>{percent}%</b>
                  </div>
                );
              })}
            </div>
          </GeneratorPanel>
        </div>
      )}
    </section>
  );
}

function Tab({ label, icon: Icon, active, setActive }) {
  return (
    <button
      className={`toolkit-tab ${active === label ? "active" : ""}`}
      role="tab"
      aria-selected={active === label}
      onClick={() => setActive(label)}
    >
      <Icon size={15} />
      {label}
    </button>
  );
}
function GeneratorPanel({ title, icon: Icon, action, children }) {
  return (
    <section className="panel toolkit-panel">
      <div className="toolkit-panel-head">
        <div>
          <Icon size={17} className="toolkit-icon" />
          <h3>{title}</h3>
        </div>
        <button className="secondary-btn" onClick={action}>
          <Download size={14} /> Export
        </button>
      </div>
      {children}
    </section>
  );
}
function GeneratedOutput({ text }) {
  return (
    <div className="generated-output">
      <div>
        <strong>Generated preview</strong>
        <button
          className="copy-btn"
          onClick={() => navigator.clipboard?.writeText(text)}
        >
          <Copy size={13} /> Copy
        </button>
      </div>
      <pre>{text}</pre>
    </div>
  );
}
function DiagramStudio({ notify }) {
  const [diagram, setDiagram] = useState("DFD Level 0");
  const uml = ["Student", "CampusFlow", "Faculty"];
  const dfd = [
    "Student / Team",
    "CampusFlow API",
    "SQLite Database",
    "Faculty Reviewer",
  ];
  const source =
    diagram === "UML use-case"
      ? "Student --> (Manage tasks)\nStudent --> (View progress)\nFaculty --> (Review milestone)\nFaculty --> (Give evaluation)"
      : "Student --> CampusFlow API\nCampusFlow API --> SQLite Database\nFaculty Reviewer --> CampusFlow API";
  return (
    <div className="diagram-studio">
      <section className="panel toolkit-panel">
        <div className="toolkit-panel-head">
          <div>
            <GitBranch size={17} className="toolkit-icon" />
            <h3>UML and DFD diagram studio</h3>
          </div>
          <button
            className="secondary-btn"
            onClick={() => {
              const blob = new Blob([source], { type: "text/plain" });
              const url = URL.createObjectURL(blob);
              const a = document.createElement("a");
              a.href = url;
              a.download = `${diagram.toLowerCase().replaceAll(" ", "-")}.txt`;
              a.click();
              URL.revokeObjectURL(url);
              notify("Diagram source downloaded");
            }}
          >
            <Download size={14} /> Export source
          </button>
        </div>
        <div className="diagram-tabs">
          <button
            className={diagram === "DFD Level 0" ? "selected" : ""}
            onClick={() => setDiagram("DFD Level 0")}
          >
            DFD Level 0
          </button>
          <button
            className={diagram === "DFD Level 1" ? "selected" : ""}
            onClick={() => setDiagram("DFD Level 1")}
          >
            DFD Level 1
          </button>
          <button
            className={diagram === "UML use-case" ? "selected" : ""}
            onClick={() => setDiagram("UML use-case")}
          >
            UML use-case
          </button>
        </div>
        <div
          className={`diagram-canvas ${diagram === "UML use-case" ? "uml-canvas" : "dfd-canvas"}`}
          role="img"
          aria-label={`${diagram} diagram for CampusFlow`}
        >
          {(diagram === "UML use-case" ? uml : dfd).map((node, index) => (
            <div className={`diagram-node node-${index}`} key={node}>
              {node}
            </div>
          ))}
          <div className="diagram-connectors">
            <span />
            <span />
            <span />
          </div>
          {diagram === "UML use-case" ? (
            <>
              <div className="usecase">Manage tasks</div>
              <div className="usecase">Review milestone</div>
              <div className="usecase">Give evaluation</div>
            </>
          ) : (
            <>
              <div className="flow-label label-one">Task and progress data</div>
              <div className="flow-label label-two">Review feedback</div>
            </>
          )}
        </div>
        <div className="diagram-legend">
          <span>
            <i className="legend-entity" />
            External entity
          </span>
          <span>
            <i className="legend-process" />
            Process
          </span>
          <span>
            <i className="legend-data" />
            Data store
          </span>
        </div>
      </section>
    </div>
  );
}

import { useEffect, useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  ChevronDown,
  Edit3,
  FileUp,
  Link2,
  MessageCircle,
  Paperclip,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  addTaskComment,
  addTaskDependency,
  addTaskSubtask,
  createCampusFlowTask,
  deleteCampusFlowTask,
  downloadTaskFile,
  getTaskComments,
  getTaskDependencies,
  getTaskFiles,
  getTaskSubtasks,
  updateCampusFlowTask,
  updateTaskSubtask,
  uploadTaskFile,
} from "../services/campusflowApi";
import "./TaskBoard.css";

const COLUMNS = ["Todo", "In progress", "Review", "Done"];

export default function TaskBoard({
  tasks,
  token,
  notify,
  onTaskCreated,
  onTaskUpdated,
  onTaskDeleted,
}) {
  const [query, setQuery] = useState("");
  const [priority, setPriority] = useState("All priorities");
  const [editor, setEditor] = useState(null);
  const [selected, setSelected] = useState(null);
  const [confirmDeleteTask, setConfirmDeleteTask] = useState(null);
  const [draggedId, setDraggedId] = useState(null);
  const [saving, setSaving] = useState(false);
  const filtered = useMemo(
    () =>
      tasks.map(toTask).filter((task) => {
        const matchesQuery =
          !query.trim() ||
          task.title.toLowerCase().includes(query.toLowerCase()) ||
          task.owner.toLowerCase().includes(query.toLowerCase());
        const matchesPriority =
          priority === "All priorities" || task.priority === priority;
        return matchesQuery && matchesPriority;
      }),
    [tasks, query, priority],
  );

  const saveTask = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload = {
      title: form.get("title").trim(),
      owner: form.get("owner").trim() || "AK",
      due: form.get("due").trim() || "Not set",
      status: form.get("status") || editor.status || "Todo",
      tone: editor.tone || "blue",
      priority: form.get("priority"),
    };
    if (!payload.title) return;
    setSaving(true);
    try {
      if (editor.mode === "edit" || editor.id) {
        const saved = await updateCampusFlowTask(editor.id, payload, token);
        onTaskUpdated(saved);
        setSelected((old) =>
          old?.id === saved.id
            ? toTask([
                saved.id,
                saved.title,
                saved.owner,
                saved.due,
                saved.status,
                saved.tone,
                saved.priority,
              ])
            : old,
        );
        notify("Task updated");
      } else {
        const saved = await createCampusFlowTask(payload, token);
        onTaskCreated(saved);
        notify("Task created");
      }
      setEditor(null);
    } catch (error) {
      notify(error.message);
    } finally {
      setSaving(false);
    }
  };

  const moveTask = async (taskId, status) => {
    const task = tasks.map(toTask).find((item) => item.id === taskId);
    if (!task || task.status === status) return;
    try {
      const saved = await updateCampusFlowTask(
        taskId,
        {
          title: task.title,
          owner: task.owner,
          due: task.due,
          status,
          tone: task.tone,
          priority: task.priority,
        },
        token,
      );
      onTaskUpdated(saved);
      notify(`Moved to ${status}`);
    } catch (error) {
      notify(error.message);
    }
  };

  const removeTask = (task) => {
    setConfirmDeleteTask(task);
  };
  const confirmRemoveTask = async () => {
    if (!confirmDeleteTask) return;
    try {
      await deleteCampusFlowTask(confirmDeleteTask.id, token);
      onTaskDeleted(confirmDeleteTask.id);
      setSelected(null);
      setConfirmDeleteTask(null);
      notify("Task deleted");
    } catch (error) {
      notify(error.message);
    }
  };

  return (
    <section className="task-board-wrap">
      <div className="task-board-toolbar">
        <div className="board-search">
          <Search size={15} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tasks or owners"
          />
        </div>
        <label className="board-filter">
          Priority
          <select
            value={priority}
            onChange={(event) => setPriority(event.target.value)}
          >
            <option>All priorities</option>
            <option>High</option>
            <option>Normal</option>
            <option>Low</option>
          </select>
          <ChevronDown size={13} />
        </label>
        <button
          className="primary-btn"
          onClick={() =>
            setEditor({ mode: "create", status: "Todo", tone: "blue" })
          }
        >
          <Plus size={15} /> Add task
        </button>
      </div>
      <div className="due-reminder">
        <CalendarClock size={15} />
        <span>
          <strong>Due-date reminders</strong>{" "}
          {tasks.filter((row) => ["Today", "Tomorrow"].includes(row[3])).length}{" "}
          tasks need attention today or tomorrow.
        </span>
      </div>
      <div className="kanban-board">
        {COLUMNS.map((column) => (
          <div
            className="kanban-column"
            key={column}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              if (draggedId) moveTask(draggedId, column);
              setDraggedId(null);
            }}
          >
            <div className="kanban-column-head">
              <div>
                <span className="column-dot" data-status={column} />
                <h3>{column}</h3>
              </div>
              <b>{filtered.filter((task) => task.status === column).length}</b>
            </div>
            <div className="kanban-cards">
              {filtered
                .filter((task) => task.status === column)
                .map((task) => (
                  <article
                    className="kanban-card"
                    key={task.id}
                    draggable
                    onDragStart={() => setDraggedId(task.id)}
                    onClick={() => setSelected(task)}
                  >
                    <div className="kanban-card-top">
                      <span
                        className={`priority priority-${task.priority.toLowerCase()}`}
                      >
                        {task.priority}
                      </span>
                      <button
                        className="card-menu"
                        onClick={(event) => {
                          event.stopPropagation();
                          setEditor({ ...task, mode: "edit" });
                        }}
                        aria-label={`Edit ${task.title}`}
                      >
                        <Edit3 size={14} />
                      </button>
                    </div>
                    <h4>{task.title}</h4>
                    <div className="kanban-card-meta">
                      <span>{task.owner}</span>
                      <span
                        className={
                          task.due === "Today" || task.due === "Tomorrow"
                            ? "due-soon"
                            : ""
                        }
                      >
                        <CalendarClock size={12} />
                        {task.due}
                      </span>
                    </div>
                    <div className="kanban-card-footer">
                      <span className="drag-hint">Drag to move</span>
                      <button
                        className="delete-task"
                        onClick={(event) => {
                          event.stopPropagation();
                          removeTask(task);
                        }}
                        aria-label={`Delete ${task.title}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </article>
                ))}
              {!filtered.some((task) => task.status === column) && (
                <div className="empty-column">Drop tasks here</div>
              )}
            </div>
          </div>
        ))}
      </div>
      {selected && (
        <TaskDrawer
          task={selected}
          tasks={tasks.map(toTask)}
          token={token}
          notify={notify}
          onClose={() => setSelected(null)}
          onEdit={() => setEditor({ ...selected, mode: "edit" })}
          onDelete={() => removeTask(selected)}
        />
      )}
      {editor && (
        <TaskEditor
          editor={editor}
          saving={saving}
          onClose={() => setEditor(null)}
          onSubmit={saveTask}
        />
      )}
      {confirmDeleteTask && (
        <div
          className="modal-backdrop"
          onMouseDown={() => setConfirmDeleteTask(null)}
        >
          <div
            className="task-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm task deletion"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <span className="eyebrow">CONFIRM DELETE</span>
                <h2>Delete “{confirmDeleteTask.title}”?</h2>
              </div>
              <button
                className="close-btn"
                onClick={() => setConfirmDeleteTask(null)}
              >
                <X size={18} />
              </button>
            </div>
            <p style={{ margin: "0 0 18px", color: "var(--muted)" }}>
              This will permanently remove the task, its subtasks, comments, and
              dependencies.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setConfirmDeleteTask(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="danger-btn"
                onClick={confirmRemoveTask}
              >
                Delete task
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function TaskDrawer({ task, tasks, token, notify, onClose, onEdit, onDelete }) {
  const [comments, setComments] = useState([]);
  const [subtasks, setSubtasks] = useState([]);
  const [dependencies, setDependencies] = useState([]);
  const [files, setFiles] = useState([]);
  const [comment, setComment] = useState("");
  const [subtask, setSubtask] = useState("");
  const [dependency, setDependency] = useState("");
  useEffect(() => {
    Promise.all([
      getTaskComments(task.id, token),
      getTaskSubtasks(task.id, token),
      getTaskDependencies(task.id, token),
      getTaskFiles(task.id, token),
    ])
      .then(([c, s, d, f]) => {
        setComments(c);
        setSubtasks(s);
        setDependencies(d);
        setFiles(f);
      })
      .catch(() => notify("Unable to load task details"));
  }, [task.id, token]);
  const submitComment = async (event) => {
    event.preventDefault();
    if (!comment.trim()) return;
    try {
      const saved = await addTaskComment(task.id, comment.trim(), token);
      setComments((old) => [...old, saved]);
      setComment("");
      notify("Comment added");
    } catch (error) {
      notify(error.message);
    }
  };
  const addSubtask = async (event) => {
    event.preventDefault();
    if (!subtask.trim()) return;
    try {
      const saved = await addTaskSubtask(
        task.id,
        { title: subtask.trim() },
        token,
      );
      setSubtasks((old) => [...old, saved]);
      setSubtask("");
    } catch (error) {
      notify(error.message);
    }
  };
  const toggleSubtask = async (item) => {
    try {
      const saved = await updateTaskSubtask(
        item.id,
        { title: item.title, completed: !item.completed },
        token,
      );
      setSubtasks((old) =>
        old.map((row) => (row.id === saved.id ? saved : row)),
      );
    } catch (error) {
      notify(error.message);
    }
  };
  const addDependency = async (event) => {
    event.preventDefault();
    if (!dependency) return;
    try {
      const saved = await addTaskDependency(task.id, dependency, token);
      setDependencies((old) => [...old, saved]);
      setDependency("");
    } catch (error) {
      notify(error.message);
    }
  };
  const upload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const saved = await uploadTaskFile(task.id, file, token);
      setFiles((old) => [saved, ...old]);
      notify("Attachment uploaded");
    } catch (error) {
      notify(error.message);
    }
  };
  return (
    <div className="drawer-backdrop" onMouseDown={onClose}>
      <aside
        className="task-drawer"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="drawer-head">
          <div>
            <span className="eyebrow">TASK DETAILS</span>
            <h2>{task.title}</h2>
            <span className="drawer-subtitle">
              {task.owner} · {task.status} · {task.due}
            </span>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={17} />
          </button>
        </div>
        <div className="drawer-actions">
          <button className="secondary-btn" onClick={onEdit}>
            <Edit3 size={14} /> Edit
          </button>
          <button className="danger-btn" onClick={onDelete}>
            <Trash2 size={14} /> Delete
          </button>
        </div>
        <section className="drawer-section">
          <div className="drawer-section-head">
            <h3>Subtasks</h3>
            <span>
              {subtasks.filter((item) => item.completed).length}/
              {subtasks.length}
            </span>
          </div>
          {subtasks.map((item) => (
            <label className="subtask-row" key={item.id}>
              <input
                type="checkbox"
                checked={item.completed}
                onChange={() => toggleSubtask(item)}
              />
              <span className={item.completed ? "completed" : ""}>
                {item.title}
              </span>
            </label>
          ))}
          <form className="inline-add" onSubmit={addSubtask}>
            <input
              value={subtask}
              onChange={(event) => setSubtask(event.target.value)}
              placeholder="Add a subtask"
            />
            <button>
              <Plus size={14} />
            </button>
          </form>
        </section>
        <section className="drawer-section">
          <div className="drawer-section-head">
            <h3>Dependencies</h3>
            <Link2 size={14} />
          </div>
          {dependencies.map((item) => (
            <div className="dependency-row" key={item.id}>
              <Link2 size={12} />{" "}
              {tasks.find((row) => row.id === item.depends_on_task_id)?.title ||
                `Task #${item.depends_on_task_id}`}
            </div>
          ))}
          <form className="inline-add" onSubmit={addDependency}>
            <select
              value={dependency}
              onChange={(event) => setDependency(event.target.value)}
            >
              <option value="">Select prerequisite task</option>
              {tasks
                .filter((row) => row.id !== task.id)
                .map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.title}
                  </option>
                ))}
            </select>
            <button>
              <Plus size={14} />
            </button>
          </form>
        </section>
        <section className="drawer-section">
          <div className="drawer-section-head">
            <h3>Attachments</h3>
            <label className="upload-btn">
              <FileUp size={14} /> Upload
              <input type="file" onChange={upload} />
            </label>
          </div>
          {files.length ? (
            files.map((file) => (
              <div className="file-row" key={file.id}>
                <Paperclip size={13} />
                <span>{file.name}</span>
                <small>{Math.ceil(file.size_bytes / 1024)} KB</small>
              </div>
            ))
          ) : (
            <div className="drawer-empty">No attachments yet.</div>
          )}
        </section>
        <section className="drawer-section">
          <div className="drawer-section-head">
            <h3>Comments</h3>
            <MessageCircle size={14} />
          </div>
          {comments.map((item) => (
            <div className="comment-row" key={item.id}>
              <span className="comment-avatar">You</span>
              <p>
                {item.body}
                <small>{new Date(item.created_at).toLocaleString()}</small>
              </p>
            </div>
          ))}
          <form className="comment-form" onSubmit={submitComment}>
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Write a comment for the team…"
            />
            <button className="primary-btn">Post comment</button>
          </form>
        </section>
      </aside>
    </div>
  );
}

function TaskEditor({ editor, saving, onClose, onSubmit }) {
  const editing = editor.mode === "edit" || Boolean(editor.id);
  const task = editing ? editor : {};
  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="task-modal task-editor"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <span className="eyebrow">
              {editing ? "EDIT WORK ITEM" : "NEW WORK ITEM"}
            </span>
            <h2>{editing ? "Update task" : "Create a task"}</h2>
          </div>
          <button className="close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <form onSubmit={onSubmit}>
          <label>
            Task name
            <input
              name="title"
              defaultValue={task.title || ""}
              placeholder="e.g. Finalize project architecture"
              autoFocus
            />
          </label>
          <div className="editor-grid">
            <label>
              Owner
              <input name="owner" defaultValue={task.owner || "AK"} />
            </label>
            <label>
              Due date
              <input
                name="due"
                defaultValue={task.due || "Dec 12"}
                placeholder="Today or Dec 12"
              />
            </label>
          </div>
          <div className="editor-grid">
            <label>
              Priority
              <select name="priority" defaultValue={task.priority || "Normal"}>
                <option>Urgent</option>
                <option>High</option>
                <option>Normal</option>
                <option>Low</option>
              </select>
            </label>
            <label>
              Status
              <select name="status" defaultValue={task.status || "Todo"}>
                <option>Todo</option>
                <option>In progress</option>
                <option>Review</option>
                <option>Done</option>
                <option>Completed</option>
              </select>
            </label>
          </div>
          <div className="modal-actions">
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancel
            </button>
            <button className="primary-btn" disabled={saving}>
              {saving
                ? "Saving…"
                : editing
                  ? "Save changes"
                  : "Create task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function toTask(row) {
  return Array.isArray(row)
    ? {
        id: row[0],
        title: row[1],
        owner: row[2],
        due: row[3],
        status: row[4],
        tone: row[5] || "blue",
        priority: row[6] || (row[4] === "Review" ? "High" : "Normal"),
      }
    : row;
}

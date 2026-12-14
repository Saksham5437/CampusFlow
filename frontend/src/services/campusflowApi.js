const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || "http://127.0.0.1:8001";
const API_BASE =
  import.meta.env.VITE_API_URL || `${API_ORIGIN}/api/campusflow`;

const authHeaders = (token) =>
  token ? { Authorization: `Bearer ${token}` } : {};

async function readApiResponse(response, fallback) {
  if (response.ok) return response.json();
  if (response.status === 401)
    window.dispatchEvent(new Event("campusflow-auth-expired"));
  const body = await response.json().catch(() => ({}));
  throw new Error(body.detail || fallback);
}

export async function loginCampusFlow(email, password) {
  const response = await fetch(`${API_ORIGIN}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error("Email or password is incorrect");
  return response.json();
}

export async function registerCampusFlow(
  name,
  email,
  password,
  role = "student",
) {
  const response = await fetch(`${API_ORIGIN}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password, role }),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || "Unable to create account");
  }
  return response.json();
}

export async function getCampusFlowData(token) {
  const headers = authHeaders(token);
  const [tasks, team, risks, activity, summary] = await Promise.all([
    fetch(`${API_BASE}/tasks`, { headers }).then((r) =>
      readApiResponse(r, "Unable to load tasks"),
    ),
    fetch(`${API_BASE}/team`, { headers }).then((r) =>
      readApiResponse(r, "Unable to load team"),
    ),
    fetch(`${API_BASE}/risks`, { headers }).then((r) =>
      readApiResponse(r, "Unable to load risks"),
    ),
    fetch(`${API_BASE}/activity`, { headers }).then((r) =>
      readApiResponse(r, "Unable to load activity"),
    ),
    fetch(`${API_BASE}/summary`, { headers }).then((r) =>
      readApiResponse(r, "Unable to load summary"),
    ),
  ]);
  return { tasks, team, risks, activity, summary };
}

export async function createCampusFlowTask(payload, token) {
  const response = await fetch(`${API_BASE}/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(payload),
  });
  return readApiResponse(response, "Unable to create task");
}

export async function updateCampusFlowTask(id, payload, token) {
  const response = await fetch(`${API_BASE}/tasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(payload),
  });
  return readApiResponse(response, "Unable to update task");
}

export async function deleteCampusFlowTask(id, token) {
  const response = await fetch(`${API_BASE}/tasks/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  if (!response.ok) {
    if (response.status === 401)
      window.dispatchEvent(new Event("campusflow-auth-expired"));
    throw new Error("Unable to delete task");
  }
}

export async function createCampusFlowProject(payload, token) {
  const response = await fetch(`${API_BASE}/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(payload),
  });
  return readApiResponse(response, "Unable to create project");
}

export async function updateCampusFlowProject(id, payload, token) {
  const response = await fetch(`${API_BASE}/projects/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(payload),
  });
  return readApiResponse(response, "Unable to update project");
}

export async function deleteCampusFlowProject(id, token) {
  const response = await fetch(`${API_BASE}/projects/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  if (!response.ok) {
    if (response.status === 401)
      window.dispatchEvent(new Event("campusflow-auth-expired"));
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || "Unable to delete project");
  }
}

export async function getCurrentUser(token) {
  const response = await fetch(`${API_ORIGIN}/api/auth/me`, {
    headers: authHeaders(token),
  });
  return readApiResponse(response, "Unable to load profile");
}

export async function getFacultyOptions(token) {
  const response = await fetch(`${API_BASE}/faculty-options`, {
    headers: authHeaders(token),
  });
  return readApiResponse(response, "Unable to load faculty list");
}

export async function getCampusFlowTeam(token) {
  const response = await fetch(`${API_BASE}/team`, {
    headers: authHeaders(token),
  });
  return readApiResponse(response, "Unable to load team");
}

export async function addTaskComment(taskId, body, token) {
  const response = await fetch(`${API_BASE}/tasks/${taskId}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify({ body }),
  });
  if (!response.ok) throw new Error("Unable to add comment");
  return response.json();
}

export async function getTaskComments(taskId, token) {
  const response = await fetch(`${API_BASE}/tasks/${taskId}/comments`, {
    headers: authHeaders(token),
  });
  if (!response.ok) throw new Error("Unable to load comments");
  return response.json();
}

export async function getTaskSubtasks(taskId, token) {
  const response = await fetch(`${API_BASE}/tasks/${taskId}/subtasks`, {
    headers: authHeaders(token),
  });
  if (!response.ok) throw new Error("Unable to load subtasks");
  return response.json();
}

export async function addTaskSubtask(taskId, payload, token) {
  const response = await fetch(`${API_BASE}/tasks/${taskId}/subtasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("Unable to add subtask");
  return response.json();
}

export async function updateTaskSubtask(id, payload, token) {
  const response = await fetch(`${API_BASE}/subtasks/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("Unable to update subtask");
  return response.json();
}

export async function getTaskDependencies(taskId, token) {
  const response = await fetch(`${API_BASE}/tasks/${taskId}/dependencies`, {
    headers: authHeaders(token),
  });
  if (!response.ok) throw new Error("Unable to load dependencies");
  return response.json();
}

export async function addTaskDependency(taskId, dependsOnTaskId, token) {
  const response = await fetch(`${API_BASE}/tasks/${taskId}/dependencies`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify({ depends_on_task_id: Number(dependsOnTaskId) }),
  });
  if (!response.ok) throw new Error("Unable to add dependency");
  return response.json();
}

export async function getTaskFiles(taskId, token) {
  const response = await fetch(`${API_BASE}/tasks/${taskId}/files`, {
    headers: authHeaders(token),
  });
  if (!response.ok) throw new Error("Unable to load attachments");
  return response.json();
}

export async function uploadTaskFile(taskId, file, token) {
  const body = new FormData();
  body.append("file", file);
  const response = await fetch(`${API_BASE}/tasks/${taskId}/files`, {
    method: "POST",
    headers: authHeaders(token),
    body,
  });
  return readApiResponse(response, "Unable to upload attachment");
}

export async function downloadTaskFile(fileId, filename, token) {
  const response = await fetch(`${API_BASE}/files/${fileId}/download`, {
    headers: authHeaders(token),
  });
  if (!response.ok) throw new Error("Unable to download file");
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename || "attachment";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function requestFacultyApproval(taskId, token) {
  const response = await fetch(`${API_BASE}/approvals`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify({ task_id: taskId }),
  });
  if (!response.ok) throw new Error("Unable to request approval");
  return response.json();
}

export async function getNotifications(token) {
  const response = await fetch(`${API_BASE}/notifications`, {
    headers: authHeaders(token),
  });
  return readApiResponse(response, "Unable to load notifications");
}

export async function markNotificationRead(id, token) {
  const response = await fetch(`${API_BASE}/notifications/${id}/read`, {
    method: "PATCH",
    headers: authHeaders(token),
  });
  return readApiResponse(response, "Unable to update notification");
}

export async function markAllNotificationsRead(token) {
  const response = await fetch(`${API_BASE}/notifications/read-all`, {
    method: "PATCH",
    headers: authHeaders(token),
  });
  return readApiResponse(response, "Unable to mark notifications read");
}

export function taskReportUrl() {
  return `${API_BASE}/reports/tasks.csv`;
}

export async function downloadCsvReport(endpoint, filename, token) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: authHeaders(token),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.detail || "Unable to export report");
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function getReportsSummary(token) {
  const response = await fetch(`${API_BASE}/reports/summary`, {
    headers: authHeaders(token),
  });
  return readApiResponse(response, "Unable to load report summary");
}

export async function createProjectMilestone(projectId, payload, token) {
  const response = await fetch(`${API_BASE}/projects/${projectId}/milestones`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(payload),
  });
  return readApiResponse(response, "Unable to create milestone");
}

export async function updateMilestone(milestoneId, payload, token) {
  const response = await fetch(`${API_BASE}/milestones/${milestoneId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(payload),
  });
  return readApiResponse(response, "Unable to update milestone");
}

export async function adminResetUserPassword(id, password, token) {
  const response = await fetch(`${API_BASE}/admin/users/${id}/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify({ password }),
  });
  return readApiResponse(response, "Unable to reset user password");
}

export async function getOperationsData(token) {
  const headers = authHeaders(token);
  const [projects, approvals, notifications, audit] = await Promise.all([
    fetch(`${API_BASE}/projects`, { headers }).then((r) => r.json()),
    fetch(`${API_BASE}/approvals`, { headers }).then((r) => r.json()),
    fetch(`${API_BASE}/notifications`, { headers }).then((r) => r.json()),
    fetch(`${API_BASE}/audit-logs`, { headers }).then((r) =>
      r.ok ? r.json() : [],
    ),
  ]);
  return { projects, approvals, notifications, audit };
}

export async function getProjectDetail(projectId, token) {
  const response = await fetch(`${API_BASE}/projects/${projectId}/detail`, {
    headers: authHeaders(token),
  });
  if (!response.ok) throw new Error("Unable to load project detail");
  return response.json();
}

export async function getFacultyOverview(token) {
  const response = await fetch(`${API_BASE}/faculty/overview`, {
    headers: authHeaders(token),
  });
  return readApiResponse(response, "Unable to load faculty portal");
}

export async function reviewFacultyApproval(id, payload, token) {
  const response = await fetch(`${API_BASE}/approvals/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(payload),
  });
  return readApiResponse(response, "Unable to save faculty review");
}

export async function createFacultyEvaluation(payload, token) {
  const response = await fetch(`${API_BASE}/faculty/evaluations`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(payload),
  });
  return readApiResponse(response, "Unable to save evaluation");
}

export async function getCollaboration(projectId, token) {
  const response = await fetch(
    `${API_BASE}/projects/${projectId}/collaboration`,
    { headers: authHeaders(token) },
  );
  return readApiResponse(response, "Unable to load collaboration workspace");
}

export async function createCollaborationItem(projectId, kind, payload, token) {
  const response = await fetch(
    `${API_BASE}/projects/${projectId}/collaboration/${kind}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders(token) },
      body: JSON.stringify(payload),
    },
  );
  return readApiResponse(response, `Unable to create ${kind}`);
}

export async function getAdminOverview(token) {
  const response = await fetch(`${API_BASE}/admin/overview`, {
    headers: authHeaders(token),
  });
  return readApiResponse(response, "Unable to load administration workspace");
}

export async function updateAdminUser(id, payload, token) {
  const response = await fetch(`${API_BASE}/admin/users/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders(token) },
    body: JSON.stringify(payload),
  });
  return readApiResponse(response, "Unable to update account");
}

export async function createDatabaseBackup(token) {
  const response = await fetch(`${API_BASE}/admin/backups`, {
    method: "POST",
    headers: authHeaders(token),
  });
  return readApiResponse(response, "Unable to create database backup");
}

export async function requestPasswordReset(email) {
  const response = await fetch(
    `${API_ORIGIN}/api/auth/password-reset/request`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: "" }),
    },
  );
  return readApiResponse(response, "Unable to prepare password reset");
}

export async function confirmPasswordReset(email, token, password) {
  const response = await fetch(
    `${API_ORIGIN}/api/auth/password-reset/confirm`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, token, password }),
    },
  );
  return readApiResponse(response, "Unable to reset password");
}

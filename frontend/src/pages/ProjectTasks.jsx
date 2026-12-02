import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

const initialForm = { title: "", description: "", priority: "MEDIUM", dueDate: "", assignedToId: "" };
export default function ProjectTasks() {
  const { workspaceId, projectId } = useParams();
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0, hasNextPage: false, hasPreviousPage: false });
  const [page, setPage] = useState(1);
  const [members, setMembers] = useState([]);
  const [canCreateTasks, setCanCreateTasks] = useState(false);
  const [canAssignTasks, setCanAssignTasks] = useState(false);
  const [canManageTasks, setCanManageTasks] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [filters, setFilters] = useState({ search: "", status: "", priority: "" });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = async () => {
    setError("");
    try {
      const params = { page, limit: 10, ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) };
      const [taskRes, memberRes, permissionRes, projectRes] = await Promise.all([
        api.get(`/workspaces/${workspaceId}/projects/${projectId}/tasks`, { params }),
        api.get(`/workspaces/${workspaceId}/members`),
        api.get(`/workspaces/${workspaceId}/projects/${projectId}/permissions`),
        api.get(`/workspaces/${workspaceId}/projects/${projectId}`),
      ]);
      setTasks(taskRes.data.data.tasks); setPagination(taskRes.data.data.pagination); setMembers(memberRes.data.data.members);
      const myMembership = memberRes.data.data.members.find((item) => item.userId === user?.id);
      const isOwner = myMembership?.role === "OWNER";
      const isManager = projectRes.data.data.project.managers?.some((item) => item.userId === user?.id);
      const myPermission = permissionRes.data.data.permissions.find((item) => item.userId === user?.id);
      setCanManageTasks(Boolean(isOwner || isManager));
      setCanCreateTasks(Boolean(isOwner || isManager || myPermission?.canCreateTasks));
      setCanAssignTasks(Boolean(isOwner || isManager || myPermission?.canAssignTasks));
    } catch (err) { setError(err.response?.data?.error?.message || "Could not load project tasks"); }
    finally { setLoading(false); }
  };

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const params = { page, limit: 10, ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value)) };
        const [taskRes, memberRes, permissionRes, projectRes] = await Promise.all([
          api.get(`/workspaces/${workspaceId}/projects/${projectId}/tasks`, { params }),
          api.get(`/workspaces/${workspaceId}/members`),
          api.get(`/workspaces/${workspaceId}/projects/${projectId}/permissions`),
          api.get(`/workspaces/${workspaceId}/projects/${projectId}`),
        ]);
        if (active) {
          setTasks(taskRes.data.data.tasks); setPagination(taskRes.data.data.pagination); setMembers(memberRes.data.data.members);
          const myMembership = memberRes.data.data.members.find((item) => item.userId === user?.id);
          const isOwner = myMembership?.role === "OWNER";
          const isManager = projectRes.data.data.project.managers?.some((item) => item.userId === user?.id);
          const myPermission = permissionRes.data.data.permissions.find((item) => item.userId === user?.id);
          setCanManageTasks(Boolean(isOwner || isManager));
          setCanCreateTasks(Boolean(isOwner || isManager || myPermission?.canCreateTasks));
          setCanAssignTasks(Boolean(isOwner || isManager || myPermission?.canAssignTasks));
        }
      } catch (err) { if (active) setError(err.response?.data?.error?.message || "Could not load project tasks"); }
      finally { if (active) setLoading(false); }
    };
    fetchData(); return () => { active = false; };
  }, [workspaceId, projectId, filters, page, user?.id]);

  const createTask = async (event) => {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      await api.post(`/workspaces/${workspaceId}/projects/${projectId}/tasks`, {
        title: form.title, description: form.description || null, priority: form.priority,
        dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : null,
        assignedToId: form.assignedToId || null,
      });
      setForm(initialForm); setMessage("Task created successfully."); await load();
    } catch (err) { setError(err.response?.data?.error?.message || "Could not create task"); }
    finally { setBusy(false); }
  };
  const updateTask = async (task) => {
    const title = window.prompt("Task title:", task.title);
    if (!title || title.trim().length < 2) return;
    const description = window.prompt("Task description:", task.description || "");
    if (description === null) return;
    setBusy(true); setError("");
    try { await api.patch(`/workspaces/${workspaceId}/projects/${projectId}/tasks/${task.id}`, { title: title.trim(), description: description || null }); setMessage("Task updated."); await load(); }
    catch (err) { setError(err.response?.data?.error?.message || "Could not update task"); }
    finally { setBusy(false); }
  };
  const assignTask = async (task, assignedToId) => {
    setBusy(true); setError("");
    try { await api.patch(`/workspaces/${workspaceId}/projects/${projectId}/tasks/${task.id}/assign`, { assignedToId: assignedToId || null }); setMessage("Task assignment updated."); await load(); }
    catch (err) { setError(err.response?.data?.error?.message || "Could not assign task"); }
    finally { setBusy(false); }
  };
  const updateStatus = async (task, status) => {
    setBusy(true); setError("");
    try { await api.patch(`/workspaces/${workspaceId}/projects/${projectId}/tasks/${task.id}/status`, { status }); setMessage("Task status updated."); await load(); }
    catch (err) { setError(err.response?.data?.error?.message || "Could not update task status"); }
    finally { setBusy(false); }
  };
  const archiveTask = async (task) => {
    if (!window.confirm(`Archive task "${task.title}"? It can be recovered within 30 days.`)) return;
    setBusy(true); setError("");
    try { await api.patch(`/workspaces/${workspaceId}/projects/${projectId}/tasks/${task.id}/archive`); setMessage("Task archived."); await load(); }
    catch (err) { setError(err.response?.data?.error?.message || "Could not archive task"); }
    finally { setBusy(false); }
  };

  return <><Navbar /><main className="container">
    <Link to={`/workspaces/${workspaceId}`}>← Back to project workspace</Link><h1>Project Tasks</h1><p className="muted">Create, assign and track project work.</p>
    {error && <p className="error" role="alert">{error}</p>}{message && <p className="success" role="status">{message}</p>}
    {canCreateTasks && <section className="panel"><h2>Create task</h2><form onSubmit={createTask} className="task-form">
      <label>Title<input required minLength={2} maxLength={160} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
      <label>Description<textarea maxLength={5000} rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
      <label>Priority<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>URGENT</option></select></label>
      {canAssignTasks && <label>Assignee<select value={form.assignedToId} onChange={(e) => setForm({ ...form, assignedToId: e.target.value })}><option value="">Unassigned</option>{members.map((m) => <option key={m.userId} value={m.userId}>{m.user.name} ({m.role})</option>)}</select></label>}
      <label>Due date<input type="datetime-local" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></label>
      <button disabled={busy}>Create task</button>
    </form></section>}
    <section className="panel"><div className="section-heading"><h2>Tasks</h2><span>{tasks.length} shown</span></div>
      <div className="filters"><input placeholder="Search tasks" value={filters.search} onChange={(e) => { setPage(1); setFilters({ ...filters, search: e.target.value }); }} /><select value={filters.status} onChange={(e) => { setPage(1); setFilters({ ...filters, status: e.target.value }); }}><option value="">All statuses</option><option>TODO</option><option>IN_PROGRESS</option><option>IN_REVIEW</option><option>DONE</option></select><select value={filters.priority} onChange={(e) => { setPage(1); setFilters({ ...filters, priority: e.target.value }); }}><option value="">All priorities</option><option>LOW</option><option>MEDIUM</option><option>HIGH</option><option>URGENT</option></select></div>
      {loading ? <p>Loading tasks...</p> : tasks.length === 0 ? <p className="empty-state">No tasks match these filters.</p> : <div className="task-grid">{tasks.map((task) => <article className="task-card" key={task.id}><div className="section-heading"><span className="status-pill">{task.status}</span><span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority}</span></div><h3>{task.title}</h3><p>{task.description || "No description"}</p><small>Assigned to: {task.assignedTo?.name || "Unassigned"}</small><small>Due: {task.dueDate ? new Date(task.dueDate).toLocaleString() : "Not set"}</small>{(canManageTasks || task.assignedToId === user?.id) && <label>Update status<select disabled={busy} value={task.status} onChange={(e) => updateStatus(task, e.target.value)}><option>TODO</option><option>IN_PROGRESS</option><option>IN_REVIEW</option><option>DONE</option></select></label>}
        {canAssignTasks && <label>Assignee<select disabled={busy} value={task.assignedToId || ""} onChange={(e) => assignTask(task, e.target.value)}><option value="">Unassigned</option>{members.map((member) => <option key={member.userId} value={member.userId}>{member.user.name}</option>)}</select></label>}
        {canManageTasks && <><button className="button-secondary" disabled={busy} onClick={() => updateTask(task)}>Edit task</button><button className="button-danger" disabled={busy} onClick={() => archiveTask(task)}>Archive task</button></>}</article>)}</div>}
      {!loading && pagination.totalPages > 1 && <div className="pagination-controls"><button className="button-secondary" disabled={!pagination.hasPreviousPage || busy} onClick={() => setPage((value) => value - 1)}>Previous</button><span>Page {pagination.page} of {pagination.totalPages} · {pagination.total} tasks</span><button className="button-secondary" disabled={!pagination.hasNextPage || busy} onClick={() => setPage((value) => value + 1)}>Next</button></div>}
    </section>
  </main></>;
}

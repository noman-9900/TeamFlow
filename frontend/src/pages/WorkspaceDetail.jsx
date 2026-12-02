
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

export default function WorkspaceDetail() {
  const { workspaceId } = useParams();
  const { user } = useAuth();

  const [workspace, setWorkspace] = useState(null);
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [managerUserId, setManagerUserId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [showArchived, setShowArchived] = useState(false);
  const currentMembership = workspace?.memberships?.find((item) => item.userId === user?.id);
  const isOwner = currentMembership?.role === "OWNER";

  const loadData = async () => {
    try {
      const [workspaceResponse, projectResponse] = await Promise.all([
        api.get(`/workspaces/${workspaceId}`),
        api.get(`/workspaces/${workspaceId}/projects`, { params: { isArchived: showArchived } }),
      ]);

      setWorkspace(workspaceResponse.data.data.workspace);
      setProjects(projectResponse.data.data.projects);
    } catch (err) {
      setError(
        err.response?.data?.error?.message || "Could not load workspace"
      );
    } finally {
      setLoading(false);
    }
  };

  
useEffect(() => {
  let active = true;

  const fetchWorkspaceData = async () => {
    try {
      const [workspaceResponse, projectResponse] = await Promise.all([
        api.get(`/workspaces/${workspaceId}`),
        api.get(`/workspaces/${workspaceId}/projects`, { params: { isArchived: showArchived } }),
      ]);

      if (active) {
        setWorkspace(workspaceResponse.data.data.workspace);
        setProjects(projectResponse.data.data.projects);
      }
    } catch (err) {
      if (active) {
        setError(
          err.response?.data?.error?.message ||
            "Could not load workspace"
        );
      }
    } finally {
      if (active) {
        setLoading(false);
      }
    }
  };

  fetchWorkspaceData();

  return () => {
    active = false;
  };
}, [workspaceId, showArchived]);


  const createProject = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      await api.post(`/workspaces/${workspaceId}/projects`, {
        name,
        description,
      });

      setName("");
      setDescription("");
      setMessage("Project created successfully!");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.error?.message || "Could not create project"
      );
    }
  };

  const updateProject = async (project) => {
    const nextName = window.prompt("Enter project name:", project.name);

    if (!nextName || nextName.trim().length < 2) return;

    try {
      await api.patch(
        `/workspaces/${workspaceId}/projects/${project.id}`,
        { name: nextName.trim() }
      );

      setMessage("Project updated successfully!");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.error?.message || "Could not update project"
      );
    }
  };

  const assignManager = async (projectId) => {
    if (!managerUserId.trim()) {
      setError("Please enter manager user ID");
      return;
    }

    setError("");
    setMessage("");

    try {
      await api.post(
        `/workspaces/${workspaceId}/projects/${projectId}/managers`,
        { userId: managerUserId.trim() }
      );

      setMessage("Manager assigned successfully!");
      setManagerUserId("");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.error?.message || "Could not assign manager"
      );
    }
  };

  const removeManager = async (projectId) => {
    if (!managerUserId.trim()) {
      setError("Please enter manager user ID");
      return;
    }

    setError("");
    setMessage("");

    try {
      await api.delete(
        `/workspaces/${workspaceId}/projects/${projectId}/managers/${managerUserId.trim()}`
      );

      setMessage("Manager removed successfully!");
      setManagerUserId("");
      await loadData();
    } catch (err) {
      setError(
        err.response?.data?.error?.message || "Could not remove manager"
      );
    }
  };

  const changeProjectLifecycle = async (project, action) => {
    setError(""); setMessage("");
    try {
      await api.patch(`/workspaces/${workspaceId}/projects/${project.id}/${action}`);
      setMessage(`Project ${action} operation completed successfully.`);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error?.message || `Could not ${action} project`);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <main className="container">Loading...</main>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="container">
        {error && <p className="error">{error}</p>}
        {message && <p>{message}</p>}

        {workspace && (
          <>
            <div className="workspace-title-row">
              <div>
                <p className="eyebrow">WORKSPACE</p>
                <h1>{workspace.name}</h1>
                <p className="muted">{workspace.description || "Collaborate with your team in one place."}</p>
              </div>
              <span className={`role-badge ${isOwner ? "role-owner" : "role-member"}`}>{isOwner ? "Workspace Owner" : "Workspace Member"}</span>
            </div>

            <p><Link to={`/workspaces/${workspaceId}/members`}>Manage workspace members and invitations</Link></p>

            <div className="section-heading"><h2>Projects</h2><button className="button-secondary" onClick={() => setShowArchived((value) => !value)}>{showArchived ? "Show active projects" : "Show archived projects"}</button></div>

            {isOwner && !showArchived && <form className="inline-form" onSubmit={createProject}>
              <input
                placeholder="Project name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                required
              />

              <input
                placeholder="Description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              <button type="submit">Create Project</button>
            </form>}

            {isOwner && !showArchived && <><h2>Manager Assignment</h2>

            <p>
              Select a workspace member to assign or remove as a project manager.
            </p>

            <select value={managerUserId} onChange={(e) => setManagerUserId(e.target.value)}>
              <option value="">Select workspace member</option>
              {workspace.memberships?.filter((item) => item.role !== "OWNER").map((item) => (
                <option key={item.userId} value={item.userId}>{item.user?.name} — {item.user?.email}</option>
              ))}
            </select>
            {workspace.memberships?.filter((item) => item.role !== "OWNER").length === 0 && <p className="muted">Invite a workspace member before assigning a Project Manager.</p>}
            </>}

            <div className="grid">
              {projects.map((project) => (
                <article className="workspace-card" key={project.id}>
                  <h3>{project.name}</h3>
                  {!project.isArchived && <p><Link to={`/workspaces/${workspaceId}/projects/${project.id}/tasks`}>Open project tasks</Link></p>}
                  {isOwner && !project.isArchived && <p><Link to={`/workspaces/${workspaceId}/projects/${project.id}/permissions`}>Manage member permissions</Link></p>}
                  <p>{project.description || "No description"}</p>
                  <p>Status: {project.status}</p>

                  {(isOwner || project.managers?.some((manager) => manager.userId === user?.id)) && !project.isArchived && <button onClick={() => updateProject(project)}>Edit name</button>}
                  <div className="project-role-row">
                    <span className="role-badge role-project">Project</span>
                    {project.managers?.length > 0 ? project.managers.map((manager) => (
                      <span className="manager-chip" key={manager.id}>Manager: {manager.user?.name || "Member"}</span>
                    )) : <span className="muted">No Project Manager assigned</span>}
                  </div>
                  {isOwner && !project.isArchived && <>
                    <button onClick={() => assignManager(project.id)} disabled={!managerUserId}>Assign Manager</button>
                    <button className="button-secondary" onClick={() => removeManager(project.id)} disabled={!managerUserId}>Remove Manager</button>
                  </>}
                  {(isOwner || project.managers?.some((manager) => manager.userId === user?.id)) && <div className="action-row">
                    {!project.isArchived && project.status === "ACTIVE" && <button className="button-secondary" onClick={() => changeProjectLifecycle(project, "complete")}>Complete</button>}
                    {!project.isArchived && <button className="button-danger" onClick={() => changeProjectLifecycle(project, "archive")}>Archive</button>}
                    {project.isArchived && <button onClick={() => changeProjectLifecycle(project, "restore")}>Restore project</button>}
                  </div>}
                </article>
              ))}
            </div>

            {projects.length === 0 && <p>No projects yet.</p>}
          </>
        )}
      </main>
    </>
  );
}

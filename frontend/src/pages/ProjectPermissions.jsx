import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

export default function ProjectPermissions() {
  const { workspaceId, projectId } = useParams();
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [targetUserId, setTargetUserId] = useState("");
  const [canCreateTasks, setCanCreateTasks] = useState(false);
  const [canAssignTasks, setCanAssignTasks] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const [memberRes, permissionRes] = await Promise.all([
      api.get(`/workspaces/${workspaceId}/members`),
      api.get(`/workspaces/${workspaceId}/projects/${projectId}/permissions`),
    ]);
    const list = memberRes.data.data.members || [];
    setMembers(list);
    setIsOwner(list.some((item) => item.userId === user?.id && item.role === "OWNER"));
    setPermissions(permissionRes.data.data.permissions || []);
  }, [workspaceId, projectId, user?.id]);

  useEffect(() => {
    let active = true;
    const fetchData = async () => {
      try {
        const [memberRes, permissionRes] = await Promise.all([
          api.get(`/workspaces/${workspaceId}/members`),
          api.get(`/workspaces/${workspaceId}/projects/${projectId}/permissions`),
        ]);
        if (active) {
          const list = memberRes.data.data.members || [];
          setMembers(list);
          setIsOwner(list.some((item) => item.userId === user?.id && item.role === "OWNER"));
          setPermissions(permissionRes.data.data.permissions || []);
        }
      } catch (err) {
        if (active) setError(err.response?.data?.error?.message || "Could not load project permissions.");
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchData();
    return () => { active = false; };
  }, [workspaceId, projectId, user?.id]);

  const eligibleMembers = useMemo(
    () => members.filter((member) => member.role !== "OWNER"),
    [members]
  );

  const savePermission = async (event) => {
    event.preventDefault();
    if (!targetUserId) {
      setError("Select a workspace member before saving permissions.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api.post(`/workspaces/${workspaceId}/projects/${projectId}/permissions`, {
        userId: targetUserId, canCreateTasks, canAssignTasks,
      });
      setMessage("Permissions saved successfully.");
      setTargetUserId("");
      setCanCreateTasks(false);
      setCanAssignTasks(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.error?.message || "Could not save permissions.");
    } finally {
      setBusy(false);
    }
  };

  const updatePermission = async (item, field, value) => {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api.patch(`/workspaces/${workspaceId}/projects/${projectId}/permissions/${item.userId}`, { [field]: value });
      setMessage(`Updated ${item.user.name}'s permission.`);
      await load();
    } catch (err) {
      setError(err.response?.data?.error?.message || "Could not update permission.");
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (item) => {
    if (!window.confirm(`Revoke project permissions for ${item.user.name}?`)) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await api.delete(`/workspaces/${workspaceId}/projects/${projectId}/permissions/${item.userId}`);
      setMessage("Project permissions revoked.");
      await load();
    } catch (err) {
      setError(err.response?.data?.error?.message || "Could not revoke permissions.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <><Navbar /><main className="container"><p className="loading">Loading project access settings...</p></main></>;
  return (
    <>
      <Navbar />
      <main className="container">
        <div className="page-heading">
          <div>
            <Link to={`/workspaces/${workspaceId}`}>← Back to workspace</Link>
            <p className="eyebrow">WORKSPACE SETTINGS</p>
            <h1>Project permissions</h1>
            <p className="muted">Choose which workspace members can create and assign tasks in this project.</p>
          </div>
        </div>

        {error && <p className="error" role="alert">{error}</p>}
        {message && <p className="success" role="status">{message}</p>}

        {!isOwner ? (
          <section className="panel">
            <h2>Owner access required</h2>
            <p>Only the workspace Owner can change project-specific permissions. You can still view the current access list.</p>
          </section>
        ) : (
          <section className="panel permissions-panel">
            <div className="section-heading">
              <div><h2>Grant or update access</h2><p className="muted">The Owner already has full control and does not need a permission entry.</p></div>
            </div>

            {eligibleMembers.length === 0 ? (
              <div className="empty-state permission-empty">
                <h3>No eligible members yet</h3>
                <p>Only workspace Owners are currently in this workspace. Invite a Member first, then return here to configure project permissions.</p>
                <Link className="primary-link" to={`/workspaces/${workspaceId}/members`}>Go to workspace members</Link>
              </div>
            ) : (
              <form onSubmit={savePermission} className="permission-form">
                <label htmlFor="permission-member">Workspace member</label>
                <select id="permission-member" required value={targetUserId} onChange={(event) => setTargetUserId(event.target.value)} disabled={busy}>
                  <option value="">Choose a member…</option>
                  {eligibleMembers.map((member) => (
                    <option key={member.userId} value={member.userId}>
                      {member.user.name} ({member.user.email})
                    </option>
                  ))}
                </select>
                <div className="permission-options">
                  <label className="permission-option">
                    <input type="checkbox" checked={canCreateTasks} onChange={(event) => setCanCreateTasks(event.target.checked)} disabled={busy} />
                    <span><strong>Can create tasks</strong><small>Allow this member to add tasks to the project.</small></span>
                  </label>
                  <label className="permission-option">
                    <input type="checkbox" checked={canAssignTasks} onChange={(event) => setCanAssignTasks(event.target.checked)} disabled={busy} />
                    <span><strong>Can assign tasks</strong><small>Allow this member to assign project tasks to workspace members.</small></span>
                  </label>
                </div>
                <button type="submit" disabled={busy || !targetUserId}>
                  {busy ? "Saving…" : "Save permissions"}
                </button>
              </form>
            )}
          </section>
        )}

        <section className="panel">
          <div className="section-heading"><div><h2>Current project access</h2><p className="muted">Permission settings currently stored for this project.</p></div><span className="status-pill">{permissions.length} configured</span></div>
          {permissions.length === 0 ? (
            <div className="empty-state">No custom permissions have been configured. The Owner retains full control.</div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Member</th><th>Create tasks</th><th>Assign tasks</th><th>Actions</th></tr></thead>
                <tbody>
                  {permissions.map((item) => (
                    <tr key={item.id}>
                      <td><strong>{item.user.name}</strong><small className="table-subtext">{item.user.email}</small></td>
                      <td><input aria-label={`Allow ${item.user.name} to create tasks`} type="checkbox" checked={item.canCreateTasks} disabled={busy || !isOwner} onChange={(event) => updatePermission(item, "canCreateTasks", event.target.checked)} /></td>
                      <td><input aria-label={`Allow ${item.user.name} to assign tasks`} type="checkbox" checked={item.canAssignTasks} disabled={busy || !isOwner} onChange={(event) => updatePermission(item, "canAssignTasks", event.target.checked)} /></td>
                      <td>{isOwner && <button type="button" className="button-danger" disabled={busy} onClick={() => revoke(item)}>Revoke</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  );
}

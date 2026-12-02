
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import Navbar from "../components/Navbar";

export default function Workspaces() {
  const [workspaces, setWorkspaces] = useState([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const fetchWorkspaces = async () => {
      try {
        const response = await api.get("/workspaces");

        if (active) {
          setWorkspaces(response.data.data.workspaces);
        }
      } catch (err) {
        if (active) {
          setError(
            err.response?.data?.error?.message ||
              "Could not load workspaces"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchWorkspaces();

    return () => {
      active = false;
    };
  }, []);

  const createWorkspace = async (e) => {
    e.preventDefault();
    setError("");

    try {
      await api.post("/workspaces", { name, description });

      setName("");
      setDescription("");

      const response = await api.get("/workspaces");
      setWorkspaces(response.data.data.workspaces);
    } catch (err) {
      setError(
        err.response?.data?.error?.message ||
          "Could not create workspace"
      );
    }
  };

  return (
    <>
      <Navbar />

      <main className="container">
        <h1>Workspaces</h1>

        <form className="inline-form" onSubmit={createWorkspace}>
          <input
            placeholder="Workspace name"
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

          <button type="submit">Create Workspace</button>
        </form>

        {error && <p className="error">{error}</p>}

        {loading ? (
          <p>Loading workspaces...</p>
        ) : (
          <div className="grid">
            {workspaces.map((workspace) => (
              <Link
                className="workspace-card"
                to={`/workspaces/${workspace.id}`}
                key={workspace.id}
              >
                <h3>{workspace.name}</h3>
                <p>{workspace.description || "No description"}</p>
              </Link>
            ))}
          </div>
        )}

        {!loading && workspaces.length === 0 && (
          <p>No workspaces yet.</p>
        )}
      </main>
    </>
  );
}

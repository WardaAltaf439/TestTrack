
import { useEffect, useMemo, useState, useCallback } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Bug,
  AlertTriangle,
  Clock3,
  CheckCircle2,
  Eye,
  LoaderCircle,
} from "lucide-react";

import API from "../api/axios";

const emptyForm = {
  title: "",
  project: "",
  severity: "Medium",
  priority: "Medium",
  status: "Open",
  environment: "",
  steps: "",
  expected: "",
  actual: "",
  description: "",
};

const getArray = (data, key) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  return [];
};

const toId = (value) => {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value._id || value.id || "");
  }

  return String(value);
};

const getEnvironment = (description = "") => {
  const match = description.match(/^Environment:\s*(.*)$/m);
  return match ? match[1].trim() : "";
};

const getDescription = (description = "") => {
  return description.replace(/^Environment:.*\n?/m, "").trim();
};

const formatDate = (date) => {
  if (!date) return "—";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleDateString();
};

const formatSteps = (steps) => {
  if (Array.isArray(steps)) {
    return steps.join("\n");
  }

  return steps || "";
};

export default function Bugs() {
  const [bugs, setBugs] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [severityFilter, setSeverityFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [viewingBug, setViewingBug] = useState(null);

  const [form, setForm] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  // Fetch Projects and Bugs
  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");

    let projectError = "";
    let bugError = "";

    try {
      const projectResponse = await API.get("/projects");

      const projectData = getArray(
        projectResponse.data,
        "projects"
      );

      setProjects(projectData);
    } catch (err) {
      console.error("Projects API Error:", err);

      projectError =
        err.response?.data?.message ||
        "Unable to load projects.";

      setProjects([]);
    }

    try {
      const bugResponse = await API.get("/bugs");

      const bugData = getArray(
        bugResponse.data,
        "bugs"
      );

      setBugs(bugData);
    } catch (err) {
      console.error("Bugs API Error:", err);

      bugError =
        err.response?.data?.message ||
        "Unable to load bug reports.";

      setBugs([]);
    }

    setError(projectError || bugError);
    setLoading(false);
  }, []);

  // Load data when page opens
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Search and Filters
  const filteredBugs = useMemo(() => {
    return bugs.filter((bug) => {
      const term = search.toLowerCase().trim();

      const projectName =
        typeof bug.project === "object"
          ? bug.project?.name || ""
          : projects.find(
              (project) => project._id === bug.project
            )?.name || "";

      const matchesSearch =
        (bug.title || "").toLowerCase().includes(term) ||
        toId(bug._id).toLowerCase().includes(term) ||
        projectName.toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "All" ||
        bug.status === statusFilter;

      const matchesSeverity =
        severityFilter === "All" ||
        bug.severity === severityFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesSeverity
      );
    });
  }, [bugs, projects, search, statusFilter, severityFilter]);

  // Statistics
  const stats = {
    total: bugs.length,

    open: bugs.filter(
      (bug) => bug.status === "Open"
    ).length,

    progress: bugs.filter(
      (bug) => bug.status === "In Progress"
    ).length,

    resolved: bugs.filter((bug) =>
      ["Resolved", "Closed"].includes(bug.status)
    ).length,

    critical: bugs.filter(
      (bug) => bug.severity === "Critical"
    ).length,
  };

  const getBugId = (id) =>
    `BUG-${String(id || "").slice(-6).toUpperCase()}`;

  const getProjectName = (bug) => {
    if (bug.project && typeof bug.project === "object") {
      return bug.project.name || "Unknown Project";
    }

    return (
      projects.find(
        (project) => project._id === bug.project
      )?.name || "Unknown Project"
    );
  };

  // Open Add Modal
  const openAddModal = () => {
    setEditingId(null);

    setForm({
      ...emptyForm,
      project: projects[0]?._id || "",
    });

    setError("");
    setModalOpen(true);
  };

  // Open Edit Modal
  const openEditModal = (bug) => {
    setEditingId(bug._id);

    setForm({
      title: bug.title || "",
      project: toId(bug.project),
      severity: bug.severity || "Medium",
      priority: bug.priority || "Medium",
      status: bug.status || "Open",
      environment: getEnvironment(bug.description || ""),
      steps: formatSteps(bug.stepsToReproduce),
      expected: bug.expectedResult || "",
      actual: bug.actualResult || "",
      description: getDescription(bug.description || ""),
    });

    setError("");
    setModalOpen(true);
  };

  // Form Changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Create or Update Bug
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (projects.length === 0) {
      setError(
        "Please create a project before reporting a bug."
      );
      return;
    }

    if (
      !form.title.trim() ||
      !form.project ||
      !form.environment.trim() ||
      !form.steps.trim() ||
      !form.expected.trim() ||
      !form.actual.trim()
    ) {
      setError("Please complete all required fields.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const description = [
        `Environment: ${form.environment.trim()}`,
        form.description.trim(),
      ]
        .filter(Boolean)
        .join("\n\n");

      // Convert textarea lines into an array
      const stepsArray = form.steps
        .split("\n")
        .map((step) => step.trim())
        .filter(Boolean);

      const payload = {
        title: form.title.trim(),
        description,
        project: form.project,
        severity: form.severity,
        priority: form.priority,
        status: form.status,
        stepsToReproduce: stepsArray,
        expectedResult: form.expected.trim(),
        actualResult: form.actual.trim(),
      };

      if (editingId) {
        await API.put(`/bugs/${editingId}`, payload);
      } else {
        await API.post("/bugs", payload);
      }

      setModalOpen(false);
      setEditingId(null);
      setForm(emptyForm);

      await fetchData();
    } catch (err) {
      console.error("Save Bug Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to save bug report. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete Bug
  const deleteBug = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this bug report?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);
      setError("");

      await API.delete(`/bugs/${id}`);

      setBugs((previous) =>
        previous.filter((bug) => bug._id !== id)
      );

      if (viewingBug?._id === id) {
        setViewingBug(null);
      }
    } catch (err) {
      console.error("Delete Bug Error:", err);

      setError(
        err.response?.data?.message ||
        "Unable to delete bug report."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Close Modal
  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  return (
    <div className="page-content">

      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">
            QUALITY ASSURANCE
          </span>

          <h1>Bug Reports</h1>

          <p>
            Report, track and manage software defects.
          </p>
        </div>

        <button
          type="button"
          className="primary-btn"
          onClick={openAddModal}
        >
          <Plus size={18} />
          Report a Bug
        </button>
      </div>

      {/* Statistics */}
      <div className="project-stats-grid bug-stats-grid">

        <div className="project-stat-card">
          <div className="project-stat-icon mauve">
            <Bug size={20} />
          </div>

          <div>
            <span>Total Bugs</span>
            <h2>{stats.total}</h2>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="project-stat-icon red">
            <AlertTriangle size={20} />
          </div>

          <div>
            <span>Open</span>
            <h2>{stats.open}</h2>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="project-stat-icon orange">
            <Clock3 size={20} />
          </div>

          <div>
            <span>In Progress</span>
            <h2>{stats.progress}</h2>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="project-stat-icon green">
            <CheckCircle2 size={20} />
          </div>

          <div>
            <span>Resolved / Closed</span>
            <h2>{stats.resolved}</h2>
          </div>
        </div>

      </div>

      {/* Critical Note */}
      <div className="bug-critical-note">
        <AlertTriangle size={18} />

        <span>
          <strong>{stats.critical} Critical</strong>
          {" "}severity bug(s) need special attention.
        </span>
      </div>

      {/* Error */}
      {error && !modalOpen && (
        <div className="form-error">
          {error}

          <button
            type="button"
            onClick={fetchData}
          >
            Retry
          </button>
        </div>
      )}

      {/* Search and Filters */}
      <div className="project-toolbar">

        <div className="project-search">
          <Search size={18} />

          <input
            placeholder="Search bug ID, title or project..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
          <option value="Closed">Closed</option>
          <option value="Reopened">Reopened</option>
        </select>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
        >
          <option value="All">All Severities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

      </div>

      {/* Bug Table */}
      <div className="table-card">

        <div className="table-card-heading">
          <div>
            <h3>All Bug Reports</h3>
            <p>{filteredBugs.length} bug reports found</p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <LoaderCircle size={28} />
            <p>Loading bug reports...</p>
          </div>
        ) : (
          <div className="table-responsive">

            <table className="data-table">
              <thead>
                <tr>
                  <th>Bug ID</th>
                  <th>Bug Title</th>
                  <th>Project</th>
                  <th>Severity</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredBugs.map((bug) => (
                  <tr key={bug._id}>

                    <td>
                      <span className="case-id bug-id">
                        {getBugId(bug._id)}
                      </span>
                    </td>

                    <td className="case-title-cell">
                      {bug.title}
                    </td>

                    <td>{getProjectName(bug)}</td>

                    <td>
                      <span
                        className={`severity-badge ${(bug.severity || "low").toLowerCase()}`}
                      >
                        {bug.severity}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`priority-badge ${(bug.priority || "low").toLowerCase()}`}
                      >
                        {bug.priority}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`bug-status ${(bug.status || "open").toLowerCase().replace(" ", "-")}`}
                      >
                        {bug.status}
                      </span>
                    </td>

                    <td>
                      <div className="table-actions">

                        <button
                          type="button"
                          title="View"
                          onClick={() => setViewingBug(bug)}
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          type="button"
                          title="Edit"
                          onClick={() => openEditModal(bug)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          type="button"
                          title="Delete"
                          className="delete-action"
                          disabled={deletingId === bug._id}
                          onClick={() => deleteBug(bug._id)}
                        >
                          {deletingId === bug._id ? (
                            <LoaderCircle size={16} />
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>

                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>

            {filteredBugs.length === 0 && (
              <div className="empty-state">
                <Bug size={34} />

                <h3>No bug reports found</h3>

                <p>
                  {bugs.length === 0
                    ? "Report your first bug to get started."
                    : "Try changing your filters or search."}
                </p>
              </div>
            )}

          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="modal-overlay"
          onClick={closeModal}
        >
          <div
            className="project-modal bug-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Bug Report" : "Report a Bug"}
                </h2>

                <p>
                  Provide clear information so the issue can be reproduced.
                </p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={closeModal}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              {projects.length === 0 && (
                <div className="form-error">
                  No projects available. Please create a project first.
                </div>
              )}

              <div className="form-group">
                <label>Bug Title *</label>

                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Login button does not respond"
                  required
                />
              </div>

              <div className="form-group">
                <label>Project *</label>

                <select
                  name="project"
                  value={form.project}
                  onChange={handleChange}
                  required
                >
                  <option value="">
                    {projects.length === 0
                      ? "No projects available"
                      : "Select Project"}
                  </option>

                  {projects.map((project) => (
                    <option
                      key={project._id}
                      value={project._id}
                    >
                      {project.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row">

                <div className="form-group">
                  <label>Severity</label>

                  <select
                    name="severity"
                    value={form.severity}
                    onChange={handleChange}
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Priority</label>

                  <select
                    name="priority"
                    value={form.priority}
                    onChange={handleChange}
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>

              </div>

              <div className="form-group">
                <label>Status</label>

                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                  <option value="Reopened">Reopened</option>
                </select>
              </div>

              <div className="form-group">
                <label>Environment *</label>

                <input
                  name="environment"
                  value={form.environment}
                  onChange={handleChange}
                  placeholder="e.g. Chrome / Windows 11"
                  required
                />
              </div>

              <div className="form-group">
                <label>Additional Description</label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  rows="2"
                  placeholder="Additional details (optional)"
                />
              </div>

              <div className="form-group">
                <label>Steps to Reproduce *</label>

                <textarea
                  name="steps"
                  value={form.steps}
                  onChange={handleChange}
                  rows="3"
                  placeholder={"1. Open login page\n2. Enter credentials\n3. Click Login"}
                  required
                />
              </div>

              <div className="form-group">
                <label>Expected Result *</label>

                <textarea
                  name="expected"
                  value={form.expected}
                  onChange={handleChange}
                  rows="2"
                  placeholder="What should happen?"
                  required
                />
              </div>

              <div className="form-group">
                <label>Actual Result *</label>

                <textarea
                  name="actual"
                  value={form.actual}
                  onChange={handleChange}
                  rows="3"
                  placeholder="What actually happened?"
                  required
                />
              </div>

              {error && (
                <div className="form-error">
                  {error}
                </div>
              )}

              <div className="modal-actions">

                <button
                  type="button"
                  className="secondary-btn"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={saving || projects.length === 0}
                >
                  {saving ? (
                    <>
                      <LoaderCircle size={17} />
                      Saving...
                    </>
                  ) : (
                    editingId
                      ? "Save Changes"
                      : "Submit Bug Report"
                  )}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

      {/* View Bug Details */}
      {viewingBug && (
        <div
          className="modal-overlay"
          onClick={() => setViewingBug(null)}
        >
          <div
            className="project-modal bug-detail-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="modal-header">
              <div>
                <span className="case-id bug-id">
                  {getBugId(viewingBug._id)}
                </span>

                <h2>{viewingBug.title}</h2>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setViewingBug(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="case-detail-content">

              <p>
                <strong>Project:</strong>{" "}
                {getProjectName(viewingBug)}
              </p>

              <p>
                <strong>Severity:</strong>{" "}
                {viewingBug.severity}
              </p>

              <p>
                <strong>Priority:</strong>{" "}
                {viewingBug.priority}
              </p>

              <p>
                <strong>Status:</strong>{" "}
                {viewingBug.status}
              </p>

              <p>
                <strong>Environment:</strong>{" "}
                {getEnvironment(viewingBug.description || "") || "—"}
              </p>

              <p>
                <strong>Reported:</strong>{" "}
                {formatDate(viewingBug.createdAt)}
              </p>

              <div>
                <strong>Additional Description</strong>

                <p>
                  {getDescription(viewingBug.description || "") || "—"}
                </p>
              </div>

              <div>
                <strong>Steps to Reproduce</strong>

                <pre>
                  {formatSteps(viewingBug.stepsToReproduce) || "—"}
                </pre>
              </div>

              <div>
                <strong>Expected Result</strong>

                <p>
                  {viewingBug.expectedResult || "—"}
                </p>
              </div>

              <div>
                <strong>Actual Result</strong>

                <p>
                  {viewingBug.actualResult || "—"}
                </p>
              </div>

            </div>

            <div className="modal-actions">

              <button
                type="button"
                className="secondary-btn"
                onClick={() => setViewingBug(null)}
              >
                Close
              </button>

              <button
                type="button"
                className="primary-btn"
                onClick={() => {
                  openEditModal(viewingBug);
                  setViewingBug(null);
                }}
              >
                Edit Bug
              </button>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}

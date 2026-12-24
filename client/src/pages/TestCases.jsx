
import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  ClipboardList,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Eye,
  LoaderCircle
} from "lucide-react";

import API from "../api/axios";

const emptyForm = {
  title: "",
  project: "",
  type: "Functional",
  priority: "Medium",
  status: "Draft",
  preconditions: "",
  steps: "",
  expectedResult: ""
};

const typeOptions = [
  "Functional",
  "UI",
  "Regression",
  "Smoke",
  "API",
  "Performance"
];

const statusOptions = [
  "Draft",
  "Ready",
  "Passed",
  "Failed",
  "Blocked"
];

export default function TestCases() {
  const [cases, setCases] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [viewingCase, setViewingCase] = useState(null);

  const [form, setForm] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  // Get project name from populated object or ID
  const getProjectName = (project) => {
    if (!project) return "Unknown Project";

    if (typeof project === "object") {
      return project.name || "Unknown Project";
    }

    return projects.find((p) => p._id === project)?.name ||
      "Unknown Project";
  };

  // Load projects and test cases
  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [projectResponse, caseResponse] = await Promise.all([
        API.get("/projects"),
        API.get("/test-cases")
      ]);

      setProjects(projectResponse.data.projects || []);
      setCases(caseResponse.data.testCases || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load test cases. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Search and filters
  const filteredCases = useMemo(() => {
    return cases.filter((item) => {
      const projectName = getProjectName(item.project);

      const matchesSearch =
        item.title?.toLowerCase().includes(search.toLowerCase()) ||
        item._id?.toLowerCase().includes(search.toLowerCase()) ||
        projectName.toLowerCase().includes(search.toLowerCase());

      const matchesType =
        typeFilter === "All" || item.type === typeFilter;

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      return matchesSearch && matchesType && matchesStatus;
    });
  }, [cases, projects, search, typeFilter, statusFilter]);

  // Statistics
  const stats = {
    total: cases.length,
    ready: cases.filter((item) => item.status === "Ready").length,
    draft: cases.filter((item) => item.status === "Draft").length,
    high: cases.filter(
      (item) => ["High", "Critical"].includes(item.priority)
    ).length
  };

  // Display ID
  const getCaseId = (item) => {
    return `TC-${item._id?.slice(-6).toUpperCase() || "NEW"}`;
  };

  // Open create modal
  const openAddModal = () => {
    if (projects.length === 0) {
      alert("Please create a project before adding test cases.");
      return;
    }

    setEditingId(null);
    setForm({
      ...emptyForm,
      project: projects[0]._id
    });
    setError("");
    setModalOpen(true);
  };

  // Open edit modal
  const openEditModal = (item) => {
    const projectId =
      typeof item.project === "object"
        ? item.project?._id
        : item.project;

    setEditingId(item._id);

    setForm({
      title: item.title || "",
      project: projectId || "",
      type: item.type || "Functional",
      priority: item.priority || "Medium",
      status: item.status || "Draft",
      preconditions: item.description || "",
      steps: Array.isArray(item.testSteps)
        ? item.testSteps.join("\n")
        : "",
      expectedResult: item.expectedResult || ""
    });

    setError("");
    setModalOpen(true);
  };

  // Form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Close modal
  const closeModal = () => {
    if (saving) return;

    setModalOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  // Create / Update
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !form.title.trim() ||
      !form.project ||
      !form.preconditions.trim() ||
      !form.steps.trim() ||
      !form.expectedResult.trim()
    ) {
      setError("Please fill in all required fields.");
      return;
    }

    const testSteps = form.steps
      .split("\n")
      .map((step) => step.trim())
      .filter(Boolean);

    if (testSteps.length === 0) {
      setError("Please enter at least one test step.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const caseData = {
        title: form.title.trim(),
        description: form.preconditions.trim(),
        project: form.project,
        type: form.type,
        priority: form.priority,
        status: form.status,
        testSteps,
        expectedResult: form.expectedResult.trim()
      };

      if (editingId) {
        await API.put(`/test-cases/${editingId}`, caseData);
      } else {
        await API.post("/test-cases", caseData);
      }

      await fetchData();

      setModalOpen(false);
      setEditingId(null);
      setForm(emptyForm);

      alert(
        editingId
          ? "Test case updated successfully!"
          : "Test case created successfully!"
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to save test case. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete
  const deleteCase = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this test case?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);

      await API.delete(`/test-cases/${id}`);

      setCases((previous) =>
        previous.filter((item) => item._id !== id)
      );

      if (viewingCase?._id === id) {
        setViewingCase(null);
      }

      alert("Test case deleted successfully!");
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to delete test case."
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="page-content">

      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">QUALITY ASSURANCE</span>
          <h1>Test Cases</h1>
          <p>Create and organize test cases for your projects.</p>
        </div>

        <button
          className="primary-btn"
          onClick={openAddModal}
          disabled={loading}
        >
          <Plus size={18} />
          New Test Case
        </button>
      </div>

      {/* Statistics */}
      <div className="project-stats-grid">

        <div className="project-stat-card">
          <div className="project-stat-icon mauve">
            <ClipboardList size={20} />
          </div>
          <div>
            <span>Total Test Cases</span>
            <h2>{stats.total}</h2>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="project-stat-icon green">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span>Ready</span>
            <h2>{stats.ready}</h2>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="project-stat-icon orange">
            <Clock3 size={20} />
          </div>
          <div>
            <span>Draft</span>
            <h2>{stats.draft}</h2>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="project-stat-icon red">
            <AlertCircle size={20} />
          </div>
          <div>
            <span>High / Critical Priority</span>
            <h2>{stats.high}</h2>
          </div>
        </div>

      </div>

      {/* Search and Filters */}
      <div className="project-toolbar">

        <div className="project-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search by test case, ID or project..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="All">All Types</option>

          {typeOptions.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="All">All Statuses</option>

          {statusOptions.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>

      </div>

      {/* Error */}
      {!loading && error && !modalOpen && (
        <div className="empty-state">
          <AlertCircle size={34} />
          <h3>Unable to load test cases</h3>
          <p>{error}</p>

          <button className="primary-btn" onClick={fetchData}>
            Try Again
          </button>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="empty-state">
          <LoaderCircle size={35} className="spin" />
          <h3>Loading test cases...</h3>
        </div>
      )}

      {/* Table */}
      {!loading && !error && (
        <div className="table-card">

          <div className="table-card-heading">
            <div>
              <h3>All Test Cases</h3>
              <p>{filteredCases.length} test cases found</p>
            </div>
          </div>

          <div className="table-responsive">

            <table className="data-table">

              <thead>
                <tr>
                  <th>Test Case ID</th>
                  <th>Test Case</th>
                  <th>Project</th>
                  <th>Type</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>

                {filteredCases.map((item) => (
                  <tr key={item._id}>

                    <td>
                      <span className="case-id">
                        {getCaseId(item)}
                      </span>
                    </td>

                    <td className="case-title-cell">
                      {item.title}
                    </td>

                    <td>{getProjectName(item.project)}</td>

                    <td>
                      <span className="type-badge">
                        {item.type}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`priority-badge ${item.priority?.toLowerCase()}`}
                      >
                        {item.priority}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`status-badge ${item.status?.toLowerCase().replace(/\s+/g, "-")}`}
                      >
                        {item.status}
                      </span>
                    </td>

                    <td>
                      <div className="table-actions">

                        <button
                          title="View"
                          onClick={() => setViewingCase(item)}
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          title="Edit"
                          onClick={() => openEditModal(item)}
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          title="Delete"
                          className="delete-action"
                          disabled={deletingId === item._id}
                          onClick={() => deleteCase(item._id)}
                        >
                          {deletingId === item._id ? (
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

            {filteredCases.length === 0 && (
              <div className="empty-state">
                <ClipboardList size={34} />
                <h3>No test cases found</h3>
                <p>
                  Try changing your search or create a new test case.
                </p>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (

        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >

          <div className="project-modal test-case-modal">

            <div className="modal-header">

              <div>
                <h2>
                  {editingId ? "Edit Test Case" : "Create Test Case"}
                </h2>
                <p>Enter the test case details below.</p>
              </div>

              <button
                className="modal-close"
                onClick={closeModal}
                disabled={saving}
              >
                <X size={20} />
              </button>

            </div>

            <form onSubmit={handleSubmit}>

              {error && (
                <div className="form-error">
                  <AlertCircle size={17} />
                  {error}
                </div>
              )}

              <div className="form-group">
                <label>Test Case Title *</label>

                <input
                  name="title"
                  value={form.title}
                  onChange={handleChange}
                  placeholder="e.g. Verify user login"
                  required
                  maxLength={150}
                />
              </div>

              <div className="form-row">

                <div className="form-group">
                  <label>Project *</label>

                  <select
                    name="project"
                    value={form.project}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select Project</option>

                    {projects.map((project) => (
                      <option key={project._id} value={project._id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Test Type</label>

                  <select
                    name="type"
                    value={form.type}
                    onChange={handleChange}
                  >
                    {typeOptions.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              <div className="form-row">

                <div className="form-group">
                  <label>Priority</label>

                  <select
                    name="priority"
                    value={form.priority}
                    onChange={handleChange}
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                    <option>Critical</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Status</label>

                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              <div className="form-group">
                <label>Preconditions *</label>

                <textarea
                  name="preconditions"
                  value={form.preconditions}
                  onChange={handleChange}
                  rows="2"
                  placeholder="What must be true before testing?"
                  required
                />
              </div>

              <div className="form-group">
                <label>Test Steps *</label>

                <textarea
                  name="steps"
                  value={form.steps}
                  onChange={handleChange}
                  rows="4"
                  placeholder={"1. Open login page\n2. Enter email\n3. Enter password\n4. Click Login"}
                  required
                />
              </div>

              <div className="form-group">
                <label>Expected Result *</label>

                <textarea
                  name="expectedResult"
                  value={form.expectedResult}
                  onChange={handleChange}
                  rows="3"
                  placeholder="What should happen?"
                  required
                />
              </div>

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
                  disabled={saving}
                >
                  {saving ? (
                    <>
                      <LoaderCircle size={17} />
                      Saving...
                    </>
                  ) : (
                    editingId ? "Save Changes" : "Create Test Case"
                  )}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

      {/* View Test Case */}
      {viewingCase && (

        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setViewingCase(null);
          }}
        >

          <div className="project-modal case-detail-modal">

            <div className="modal-header">

              <div>
                <span className="case-id">
                  {getCaseId(viewingCase)}
                </span>

                <h2>{viewingCase.title}</h2>
              </div>

              <button
                className="modal-close"
                onClick={() => setViewingCase(null)}
              >
                <X size={20} />
              </button>

            </div>

            <div className="case-detail-content">

              <p>
                <strong>Project:</strong>{" "}
                {getProjectName(viewingCase.project)}
              </p>

              <p>
                <strong>Type:</strong> {viewingCase.type}
              </p>

              <p>
                <strong>Priority:</strong> {viewingCase.priority}
              </p>

              <p>
                <strong>Status:</strong> {viewingCase.status}
              </p>

              <div>
                <strong>Preconditions</strong>
                <p>{viewingCase.description || "Not provided."}</p>
              </div>

              <div>
                <strong>Test Steps</strong>

                <pre>
                  {Array.isArray(viewingCase.testSteps)
                    ? viewingCase.testSteps
                        .map((step, index) => `${index + 1}. ${step}`)
                        .join("\n")
                    : "No steps provided."}
                </pre>
              </div>

              <div>
                <strong>Expected Result</strong>
                <p>{viewingCase.expectedResult}</p>
              </div>

            </div>

            <div className="modal-actions">

              <button
                className="secondary-btn"
                onClick={() => setViewingCase(null)}
              >
                Close
              </button>

              <button
                className="primary-btn"
                onClick={() => {
                  openEditModal(viewingCase);
                  setViewingCase(null);
                }}
              >
                Edit Test Case
              </button>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}

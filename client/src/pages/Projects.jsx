
import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  FolderKanban,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  Layers,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  AlertCircle
} from "lucide-react";

import API from "../api/axios";

const emptyForm = {
  name: "",
  description: "",
  status: "Active",
  priority: "Medium",
  startDate: "",
  dueDate: ""
};

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(emptyForm);

  const [editingId, setEditingId] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  // Fetch projects from backend
  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/projects");

      setProjects(response.data.projects || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load projects. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  // Search and filter
  const filteredProjects = projects.filter((project) => {
    const matchesSearch =
      project.name?.toLowerCase().includes(search.toLowerCase()) ||
      project.description?.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || project.status === filter;

    return matchesSearch && matchesFilter;
  });

  // Open add modal
  const openAddModal = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
    setShowModal(true);
  };

  // Open edit modal
  const openEditModal = (project) => {
    setForm({
      name: project.name || "",
      description: project.description || "",
      status: project.status || "Active",
      priority: project.priority || "Medium",
      startDate: project.startDate
        ? project.startDate.substring(0, 10)
        : "",
      dueDate: project.dueDate
        ? project.dueDate.substring(0, 10)
        : ""
    });

    setEditingId(project._id);
    setError("");
    setShowModal(true);
  };

  // Close modal
  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setForm(emptyForm);
    setEditingId(null);
    setError("");
  };

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  // Create or update project
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      form.startDate &&
      form.dueDate &&
      form.dueDate < form.startDate
    ) {
      setError("Due date cannot be earlier than start date.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const projectData = {
        name: form.name.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        startDate: form.startDate || null,
        dueDate: form.dueDate || null
      };

      if (editingId) {
        await API.put(`/projects/${editingId}`, projectData);
      } else {
        await API.post("/projects", projectData);
      }

      await fetchProjects();

      setShowModal(false);
      setForm(emptyForm);
      setEditingId(null);

      alert(
        editingId
          ? "Project updated successfully!"
          : "Project created successfully!"
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Something went wrong. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  // Delete project
  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this project?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(id);

      await API.delete(`/projects/${id}`);

      setProjects((previous) =>
        previous.filter((project) => project._id !== id)
      );

      alert("Project deleted successfully!");
    } catch (err) {
      alert(
        err.response?.data?.message ||
        "Unable to delete project. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Statistics
  const totalProjects = projects.length;

  const completedProjects = projects.filter(
    (project) => project.status === "Completed"
  ).length;

  const activeProjects = projects.filter(
    (project) => project.status === "Active"
  ).length;

  // Date formatting
  const formatDate = (date) => {
    if (!date) return "Not set";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  return (
    <div className="projects-page">

      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <h1>Projects</h1>
          <p>Create, organize and manage your testing projects.</p>
        </div>

        <button className="primary-btn" onClick={openAddModal}>
          <Plus size={18} />
          New Project
        </button>
      </div>

      {/* Statistics */}
      <div className="project-stats">

        <div className="project-stat-card">
          <div className="project-stat-icon purple">
            <Layers size={21} />
          </div>
          <div>
            <span>Total Projects</span>
            <h2>{totalProjects}</h2>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="project-stat-icon blue">
            <Clock3 size={21} />
          </div>
          <div>
            <span>Active Projects</span>
            <h2>{activeProjects}</h2>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="project-stat-icon green">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <span>Completed</span>
            <h2>{completedProjects}</h2>
          </div>
        </div>

      </div>

      {/* Search and Filter */}
      <div className="projects-toolbar">

        <div className="projects-search">
          <Search size={18} />

          <input
            type="text"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="project-filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="All">All Status</option>
          <option value="Active">Active</option>
          <option value="Completed">Completed</option>
          <option value="On Hold">On Hold</option>
        </select>

      </div>

      {/* Loading */}
      {loading && (
        <div className="projects-empty">
          <LoaderCircle className="spin" size={35} />
          <h3>Loading projects...</h3>
        </div>
      )}

      {/* Error */}
      {!loading && error && !showModal && (
        <div className="projects-empty">
          <AlertCircle size={35} />
          <h3>Something went wrong</h3>
          <p>{error}</p>

          <button className="primary-btn" onClick={fetchProjects}>
            Try Again
          </button>
        </div>
      )}

      {/* Project Cards */}
      {!loading && !error && (
        <div className="projects-grid">

          {filteredProjects.length > 0 ? (
            filteredProjects.map((project) => (

              <div className="project-card" key={project._id}>

                <div className="project-card-top">

                  <div className="project-card-icon">
                    <FolderKanban size={23} />
                  </div>

                  <div className="project-actions">

                    <button
                      onClick={() => openEditModal(project)}
                      aria-label="Edit project"
                      title="Edit project"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      className="delete-action"
                      onClick={() => handleDelete(project._id)}
                      disabled={deletingId === project._id}
                      aria-label="Delete project"
                      title="Delete project"
                    >
                      {deletingId === project._id ? (
                        <LoaderCircle size={17} />
                      ) : (
                        <Trash2 size={17} />
                      )}
                    </button>

                  </div>
                </div>

                <h3>{project.name}</h3>

                <p className="project-description">
                  {project.description || "No description provided."}
                </p>

                <div className="project-card-badges">

                  <span
                    className={`project-status ${project.status
                      ?.toLowerCase()
                      .replace(/\s+/g, "-")}`}
                  >
                    {project.status}
                  </span>

                  <span
                    className={`project-priority ${project.priority?.toLowerCase()}`}
                  >
                    {project.priority} Priority
                  </span>

                </div>

                <div className="project-dates">

                  <div>
                    <CalendarDays size={15} />
                    <span>
                      Start: {formatDate(project.startDate)}
                    </span>
                  </div>

                  <div>
                    <CalendarDays size={15} />
                    <span>
                      Due: {formatDate(project.dueDate)}
                    </span>
                  </div>

                </div>

              </div>

            ))
          ) : (

            <div className="projects-empty">
              <FolderKanban size={40} />

              <h3>No projects found</h3>

              <p>
                {projects.length === 0
                  ? "Create your first testing project."
                  : "Try changing your search or status filter."}
              </p>

              {projects.length === 0 && (
                <button className="primary-btn" onClick={openAddModal}>
                  <Plus size={17} />
                  Create Project
                </button>
              )}
            </div>

          )}

        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (

        <div
          className="modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >

          <div className="project-modal">

            <div className="modal-header">

              <div>
                <h2>
                  {editingId ? "Edit Project" : "Create New Project"}
                </h2>

                <p>
                  {editingId
                    ? "Update your project details."
                    : "Add a new testing project to your workspace."}
                </p>
              </div>

              <button
                className="modal-close"
                onClick={closeModal}
                disabled={saving}
              >
                <X size={21} />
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
                <label>Project Name *</label>

                <input
                  type="text"
                  name="name"
                  placeholder="Enter project name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  maxLength={80}
                />
              </div>

              <div className="form-group">
                <label>Description</label>

                <textarea
                  name="description"
                  placeholder="Describe your project..."
                  value={form.description}
                  onChange={handleChange}
                  rows="3"
                  maxLength={500}
                />
              </div>

              <div className="form-row">

                <div className="form-group">
                  <label>Status</label>

                  <select
                    name="status"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="Active">Active</option>
                    <option value="Completed">Completed</option>
                    <option value="On Hold">On Hold</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Priority</label>

                  <select
                    name="priority"
                    value={form.priority}
                    onChange={handleChange}
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

              </div>

              <div className="form-row">

                <div className="form-group">
                  <label>Start Date</label>

                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-group">
                  <label>Due Date</label>

                  <input
                    type="date"
                    name="dueDate"
                    value={form.dueDate}
                    min={form.startDate || undefined}
                    onChange={handleChange}
                  />
                </div>

              </div>

              <div className="modal-buttons">

                <button
                  type="button"
                  className="cancel-btn"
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
                    editingId ? "Save Changes" : "Create Project"
                  )}
                </button>

              </div>

            </form>

          </div>
        </div>

      )}

    </div>
  );
};

export default Projects;

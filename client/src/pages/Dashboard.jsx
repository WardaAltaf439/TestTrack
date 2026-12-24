
import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
  FolderKanban,
  ClipboardCheck,
  CheckCircle2,
  Bug,
  Plus,
  ArrowUpRight,
  MoreHorizontal,
  CalendarDays,
  LoaderCircle,
  AlertTriangle,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import StatCard from "../components/StatCard";
import API from "../api/axios";

const COLORS = {
  Passed: "#9b85b5",
  Failed: "#e58c9a",
  Blocked: "#e7b96e",
  "Not Run": "#a9a1b2",
};

const getArray = (data, key) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  return [];
};

const getId = (value) => {
  if (!value) return "";
  return typeof value === "object" ? value._id || "" : value;
};

const getDate = (value) => {
  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value) => {
  const date = getDate(value);

  if (!date) return "—";

  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const Dashboard = () => {
  const navigate = useNavigate();

  const [projects, setProjects] = useState([]);
  const [testCases, setTestCases] = useState([]);
  const [executions, setExecutions] = useState([]);
  const [bugs, setBugs] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError("");

      const [
        projectsResponse,
        testCasesResponse,
        executionsResponse,
        bugsResponse,
      ] = await Promise.all([
        API.get("/projects"),
        API.get("/test-cases"),
        API.get("/test-executions"),
        API.get("/bugs"),
      ]);

      setProjects(getArray(projectsResponse.data, "projects"));
      setTestCases(getArray(testCasesResponse.data, "testCases"));
      setExecutions(getArray(executionsResponse.data, "executions"));
      setBugs(getArray(bugsResponse.data, "bugs"));
    } catch (err) {
      console.error("Dashboard fetch error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load dashboard data. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Statistics
  const totalProjects = projects.length;
  const totalTestCases = testCases.length;
  const totalExecutions = executions.length;

  const passedTests = executions.filter(
    (item) => item.status === "Passed"
  ).length;

  const failedTests = executions.filter(
    (item) => item.status === "Failed"
  ).length;

  const openBugs = bugs.filter(
    (item) => !["Resolved", "Closed"].includes(item.status)
  ).length;

  // Latest execution for each test case
  const latestExecutionMap = useMemo(() => {
    const map = new Map();

    executions.forEach((execution) => {
      const testCaseId = getId(execution.testCase);

      if (!testCaseId) return;

      const currentDate =
        getDate(execution.executedAt) ||
        getDate(execution.createdAt) ||
        new Date(0);

      const existing = map.get(testCaseId);

      const existingDate = existing
        ? getDate(existing.executedAt) ||
          getDate(existing.createdAt) ||
          new Date(0)
        : null;

      if (!existing || currentDate >= existingDate) {
        map.set(testCaseId, execution);
      }
    });

    return map;
  }, [executions]);

  // Last 7 days execution data
  const executionData = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));

      const dayExecutions = executions.filter((execution) => {
        const executionDate =
          getDate(execution.executedAt) ||
          getDate(execution.createdAt);

        if (!executionDate) return false;

        return (
          executionDate.getFullYear() === date.getFullYear() &&
          executionDate.getMonth() === date.getMonth() &&
          executionDate.getDate() === date.getDate()
        );
      });

      return {
        day: date.toLocaleDateString("en-US", {
          weekday: "short",
        }),
        passed: dayExecutions.filter(
          (item) => item.status === "Passed"
        ).length,
        failed: dayExecutions.filter(
          (item) => item.status === "Failed"
        ).length,
      };
    });
  }, [executions]);

  // Test distribution
  const distributionNames = ["Passed", "Failed", "Blocked", "Not Run"];

  const testDistribution = distributionNames.map((name) => {
    const value = executions.filter(
      (item) => item.status === name
    ).length;

    return {
      name,
      value,
      color: COLORS[name],
      percentage: totalExecutions
        ? Math.round((value / totalExecutions) * 100)
        : 0,
    };
  });

  // Recent projects
  const recentProjects = [...projects]
    .sort(
      (a, b) =>
        (getDate(b.createdAt)?.getTime() || 0) -
        (getDate(a.createdAt)?.getTime() || 0)
    )
    .slice(0, 3);

  // Recent bugs
  const recentBugs = [...bugs]
    .sort(
      (a, b) =>
        (getDate(b.createdAt)?.getTime() || 0) -
        (getDate(a.createdAt)?.getTime() || 0)
    )
    .slice(0, 3);

  // Project test case progress
  const getProjectProgress = (projectId) => {
    const projectTestCases = testCases.filter(
      (testCase) => getId(testCase.project) === projectId
    );

    const testCount = projectTestCases.length;

    const executedCount = projectTestCases.filter((testCase) => {
      const latestExecution = latestExecutionMap.get(testCase._id);

      return (
        latestExecution &&
        latestExecution.status !== "Not Run"
      );
    }).length;

    const progress = testCount
      ? Math.round((executedCount / testCount) * 100)
      : 0;

    return {
      testCount,
      executedCount,
      progress,
    };
  };

  if (loading) {
    return (
      <div className="dashboard loading-state">
        <LoaderCircle size={28} className="spin" />
        <h2>Loading dashboard...</h2>
        <p>Fetching your latest QA data.</p>
      </div>
    );
  }

  return (
    <div className="dashboard">

      {/* Page Heading */}
      <div className="page-heading">
        <div>
          <h1>Dashboard Overview</h1>
          <p>Monitor your projects, tests and quality metrics.</p>
        </div>

        <button
          className="primary-btn"
          onClick={() => navigate("/projects")}
        >
          <Plus size={18} />
          New Project
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="dashboard-card" style={{ padding: 16 }}>
          <p style={{ color: "#d9534f" }}>
            <AlertTriangle size={17} />
            {" "}{error}
          </p>

          <button
            className="primary-btn"
            onClick={fetchDashboardData}
          >
            Retry
          </button>
        </div>
      )}

      {/* Statistics */}
      <div className="stats-grid">
        <StatCard
          title="Total Projects"
          value={totalProjects}
          change="Live"
          subtitle="Projects created"
          icon={FolderKanban}
          color="purple"
        />

        <StatCard
          title="Total Test Cases"
          value={totalTestCases}
          change="Live"
          subtitle="Test cases created"
          icon={ClipboardCheck}
          color="blue"
        />

        <StatCard
          title="Tests Passed"
          value={passedTests}
          change="Live"
          subtitle={`${failedTests} failed executions`}
          icon={CheckCircle2}
          color="green"
        />

        <StatCard
          title="Open Bugs"
          value={openBugs}
          change="Live"
          subtitle="Unresolved bug reports"
          icon={Bug}
          color="orange"
        />
      </div>

      {/* Additional Execution Summary */}
      <div className="dashboard-card execution-summary">
        <div>
          <span>Total Test Executions</span>
          <h2>{totalExecutions}</h2>
        </div>

        <div>
          <span>Passed</span>
          <h2>{passedTests}</h2>
        </div>

        <div>
          <span>Failed</span>
          <h2>{failedTests}</h2>
        </div>

        <div>
          <span>Blocked</span>
          <h2>
            {executions.filter(
              (item) => item.status === "Blocked"
            ).length}
          </h2>
        </div>
      </div>

      {/* Charts */}
      <div className="charts-grid">

        <div className="dashboard-card execution-card">
          <div className="card-heading">
            <div>
              <h3>Test Execution Overview</h3>
              <p>Passed and failed executions - last 7 days</p>
            </div>

            <MoreHorizontal size={21} color="#999" />
          </div>

          <div className="chart-legend">
            <span>
              <i className="legend-dot passed-dot"></i>
              Passed
            </span>

            <span>
              <i className="legend-dot failed-dot"></i>
              Failed
            </span>
          </div>

          <div className="execution-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={executionData}>
                <defs>
                  <linearGradient
                    id="passedGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="#9b85b5"
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor="#9b85b5"
                      stopOpacity={0}
                    />
                  </linearGradient>

                  <linearGradient
                    id="failedGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="#e58c9a"
                      stopOpacity={0.25}
                    />
                    <stop
                      offset="95%"
                      stopColor="#e58c9a"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#eee9f1"
                />

                <XAxis
                  dataKey="day"
                  tick={{ fill: "#898393", fontSize: 12 }}
                />

                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "#898393", fontSize: 12 }}
                />

                <Tooltip />

                <Area
                  type="monotone"
                  dataKey="passed"
                  name="Passed"
                  stroke="#9b85b5"
                  fill="url(#passedGradient)"
                  strokeWidth={2.5}
                />

                <Area
                  type="monotone"
                  dataKey="failed"
                  name="Failed"
                  stroke="#e58c9a"
                  fill="url(#failedGradient)"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="dashboard-card distribution-card">
          <div className="card-heading">
            <div>
              <h3>Test Distribution</h3>
              <p>Execution results breakdown</p>
            </div>

            <MoreHorizontal size={21} color="#999" />
          </div>

          <div className="pie-chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={testDistribution.filter(
                    (item) => item.value > 0
                  )}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={90}
                  paddingAngle={4}
                >
                  {testDistribution
                    .filter((item) => item.value > 0)
                    .map((item) => (
                      <Cell
                        key={item.name}
                        fill={item.color}
                      />
                    ))}
                </Pie>

                <Tooltip />
              </PieChart>
            </ResponsiveContainer>

            <div className="pie-center">
              <strong>{totalExecutions}</strong>
              <span>Total Runs</span>
            </div>
          </div>

          <div className="distribution-legend">
            {testDistribution.map((item) => (
              <div
                className="distribution-item"
                key={item.name}
              >
                <span>
                  <i style={{ background: item.color }}></i>
                  {item.name}
                </span>

                <strong>{item.percentage}%</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Projects and Bugs */}
      <div className="bottom-grid">

        <div className="dashboard-card projects-card">
          <div className="card-heading">
            <div>
              <h3>Recent Projects</h3>
              <p>Your latest projects</p>
            </div>

            <Link to="/projects" className="view-all">
              View All <ArrowUpRight size={16} />
            </Link>
          </div>

          <div className="project-list">
            {recentProjects.length === 0 ? (
              <p>No projects found. Create your first project.</p>
            ) : (
              recentProjects.map((project) => {
                const {
                  testCount,
                  executedCount,
                  progress,
                } = getProjectProgress(project._id);

                const color =
                  project.status === "Completed"
                    ? "green"
                    : project.status === "On Hold"
                      ? "blue"
                      : "purple";

                return (
                  <div
                    className="project-row"
                    key={project._id}
                  >
                    <div className={`project-symbol ${color}`}>
                      <FolderKanban size={20} />
                    </div>

                    <div className="project-details">
                      <div className="project-name-line">
                        <div>
                          <h4>{project.name}</h4>
                          <span>
                            {project.priority || "Medium"} Priority
                          </span>
                        </div>

                        <span
                          className={`status-badge ${
                            project.status === "Completed"
                              ? "completed"
                              : "in-progress"
                          }`}
                        >
                          {project.status}
                        </span>
                      </div>

                      <div className="progress-info">
                        <span>Execution progress</span>
                        <strong>{progress}%</strong>
                      </div>

                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${progress}%` }}
                        ></div>
                      </div>

                      <span className="test-count">
                        {executedCount} / {testCount} test cases executed
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="dashboard-card bugs-card">
          <div className="card-heading">
            <div>
              <h3>Recent Bug Reports</h3>
              <p>Latest reported issues</p>
            </div>

            <Link to="/bugs" className="view-all">
              View All <ArrowUpRight size={16} />
            </Link>
          </div>

          <div className="bug-list">
            {recentBugs.length === 0 ? (
              <p>No bug reports found.</p>
            ) : (
              recentBugs.map((bug) => (
                <div className="bug-row" key={bug._id}>
                  <div className="bug-icon">
                    <Bug size={18} />
                  </div>

                  <div className="bug-details">
                    <h4>{bug.title}</h4>

                    <span>
                      {bug.project?.name || "Project"}
                    </span>

                    <div className="bug-meta">
                      <span
                        className={`priority ${
                          (bug.priority || "Medium").toLowerCase()
                        }`}
                      >
                        {bug.priority}
                      </span>

                      <span
                        className={`bug-status ${
                          (bug.status || "Open")
                            .toLowerCase()
                            .replace(/\s+/g, "-")
                        }`}
                      >
                        {bug.status}
                      </span>
                    </div>

                    <small>{formatDate(bug.createdAt)}</small>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* Footer */}
      <div className="dashboard-footer">
        <span>© 2026 TestTrack. All rights reserved.</span>

        <span>
          <CalendarDays size={15} />
          Your QA workspace
        </span>
      </div>

    </div>
  );
};

export default Dashboard;

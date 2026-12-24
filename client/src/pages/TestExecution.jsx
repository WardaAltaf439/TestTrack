
import { useEffect, useMemo, useState } from "react";
import {
  Play,
  Search,
  CheckCircle2,
  XCircle,
  Clock3,
  ClipboardCheck,
} from "lucide-react";
import API from "../api/axios";

const toId = (value) => {
  if (!value) return "";
  const id = typeof value === "object"
    ? value._id || value.id
    : value;

  return id ? String(id) : "";
};

const getArray = (data, keys) => {
  if (Array.isArray(data)) return data;

  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }

  if (Array.isArray(data?.data)) return data.data;

  return [];
};

const displayResult = (status) => {
  const values = {
    Passed: "Pass",
    Failed: "Fail",
    Pass: "Pass",
    Fail: "Fail",
    Blocked: "Blocked",
    "Not Run": "Not Run",
  };

  return values[status] || "Not Run";
};

const backendStatus = (result) => {
  const values = {
    Pass: "Passed",
    Fail: "Failed",
    Blocked: "Blocked",
    "Not Run": "Not Run",
  };

  return values[result] || "Not Run";
};

const formatDate = (value) => {
  if (!value) return "Not executed";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not executed";

  return date.toLocaleDateString();
};

export default function TestExecution() {
  const [testCases, setTestCases] = useState([]);
  const [executions, setExecutions] = useState([]);
  const [projects, setProjects] = useState([]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState("Pass");
  const [actual, setActual] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Fetch all required data
  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [testCaseResponse, executionResponse, projectResponse] =
        await Promise.all([
          API.get("/test-cases"),
          API.get("/test-executions"),
          API.get("/projects"),
        ]);

      const testCaseData = getArray(
        testCaseResponse.data,
        ["testCases", "testcases"]
      );

      const executionData = getArray(
        executionResponse.data,
        ["executions", "testExecutions"]
      );

      const projectData = getArray(
        projectResponse.data,
        ["projects"]
      );

      setTestCases(testCaseData);
      setExecutions(executionData);
      setProjects(projectData);

      console.log("Loaded Test Cases:", testCaseData.length);
      console.log("Loaded Executions:", executionData.length);
      console.log("Loaded Projects:", projectData.length);
    } catch (err) {
      console.error("Test Execution loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load test execution data. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Match every test case with its latest execution
  const executionList = useMemo(() => {
    return testCases.map((testCase) => {
      const testCaseId = toId(testCase._id || testCase.id);

      const matchingExecutions = executions
        .filter((execution) => {
          return toId(execution.testCase) === testCaseId;
        })
        .sort((a, b) => {
          const dateA = new Date(
            a.updatedAt || a.executedAt || a.createdAt || 0
          );

          const dateB = new Date(
            b.updatedAt || b.executedAt || b.createdAt || 0
          );

          return dateB - dateA;
        });

      const latestExecution = matchingExecutions[0] || null;

      const projectId = toId(testCase.project);

      const project = projects.find(
        (item) => toId(item._id || item.id) === projectId
      );

      return {
        id: testCaseId,
        caseId: `TC-${testCaseId.slice(-6).toUpperCase()}`,
        title: testCase.title || "Untitled Test Case",
        project:
          project?.name ||
          (typeof testCase.project === "object"
            ? testCase.project?.name
            : "") ||
          "Unknown Project",
        projectId,
        expected:
          testCase.expectedResult || "No expected result provided.",
        actual: latestExecution?.actualResult || "",
        result: displayResult(latestExecution?.status),
        notes: latestExecution?.comments || "",
        date: latestExecution
          ? formatDate(
              latestExecution.updatedAt ||
                latestExecution.executedAt ||
                latestExecution.createdAt
            )
          : "Not executed",
        executionId: latestExecution?._id || null,
      };
    });
  }, [testCases, executions, projects]);

  // Search and filter
  const filtered = useMemo(() => {
    return executionList.filter((item) => {
      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        item.title.toLowerCase().includes(searchText) ||
        item.caseId.toLowerCase().includes(searchText) ||
        item.project.toLowerCase().includes(searchText);

      const matchesFilter =
        filter === "All" || item.result === filter;

      return matchesSearch && matchesFilter;
    });
  }, [executionList, search, filter]);

  // Statistics
  const stats = {
    total: executionList.length,
    passed: executionList.filter((item) => item.result === "Pass").length,
    failed: executionList.filter((item) => item.result === "Fail").length,
    blocked: executionList.filter((item) => item.result === "Blocked").length,
    notRun: executionList.filter((item) => item.result === "Not Run").length,
  };

  const completed = stats.passed + stats.failed + stats.blocked;

  const progress = stats.total
    ? Math.round((completed / stats.total) * 100)
    : 0;

  const resultClass = (value) =>
    value.toLowerCase().replace(" ", "-");

  // Open execution modal
  const openExecution = (item) => {
    setSelected(item);
    setResult(item.result === "Not Run" ? "Pass" : item.result);
    setActual(item.actual);
    setNotes(item.notes);
    setError("");
  };

  // Save execution
  const saveExecution = async (e) => {
    e.preventDefault();

    if (!actual.trim() && result !== "Not Run") {
      setError("Please enter the actual result before saving.");
      return;
    }

    if (!selected?.projectId) {
      setError("Project information is missing for this test case.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        testCase: selected.id,
        project: selected.projectId,
        status: backendStatus(result),
        actualResult: actual.trim(),
        comments: notes.trim(),
      };

      if (selected.executionId) {
        await API.put(
          `/test-executions/${selected.executionId}`,
          payload
        );
      } else {
        await API.post("/test-executions", payload);
      }

      setSelected(null);
      await fetchData();
    } catch (err) {
      console.error("Save execution error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save execution. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const closeModal = () => {
    if (saving) return;

    setSelected(null);
    setError("");
  };

  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">QUALITY ASSURANCE</span>
          <h1>Test Execution</h1>
          <p>Run test cases, record actual results and track outcomes.</p>
        </div>
      </div>

      {/* Statistics */}
      <div className="project-stats-grid">
        <div className="project-stat-card">
          <div className="project-stat-icon mauve">
            <ClipboardCheck size={20} />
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
            <span>Passed</span>
            <h2>{stats.passed}</h2>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="project-stat-icon red">
            <XCircle size={20} />
          </div>
          <div>
            <span>Failed</span>
            <h2>{stats.failed}</h2>
          </div>
        </div>

        <div className="project-stat-card">
          <div className="project-stat-icon orange">
            <Clock3 size={20} />
          </div>
          <div>
            <span>Blocked</span>
            <h2>{stats.blocked}</h2>
          </div>
        </div>
      </div>

      {/* Progress */}
      <div className="execution-progress-card">
        <div className="execution-progress-heading">
          <div>
            <h3>Execution Progress</h3>
            <p>Overview of current test execution results.</p>
          </div>
          <strong>{progress}%</strong>
        </div>

        <div className="execution-progress-track">
          <div
            className="progress-pass"
            style={{
              width: `${stats.total ? (stats.passed / stats.total) * 100 : 0}%`,
            }}
          />

          <div
            className="progress-fail"
            style={{
              width: `${stats.total ? (stats.failed / stats.total) * 100 : 0}%`,
            }}
          />

          <div
            className="progress-blocked"
            style={{
              width: `${stats.total ? (stats.blocked / stats.total) * 100 : 0}%`,
            }}
          />
        </div>

        <div className="execution-legend">
          <span><i className="legend-dot pass-dot" />Passed ({stats.passed})</span>
          <span><i className="legend-dot fail-dot" />Failed ({stats.failed})</span>
          <span><i className="legend-dot blocked-dot" />Blocked ({stats.blocked})</span>
          <span><i className="legend-dot notrun-dot" />Not Run ({stats.notRun})</span>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="project-toolbar">
        <div className="project-search">
          <Search size={18} />
          <input
            placeholder="Search test cases..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="All">All Results</option>
          <option value="Pass">Passed</option>
          <option value="Fail">Failed</option>
          <option value="Blocked">Blocked</option>
          <option value="Not Run">Not Run</option>
        </select>
      </div>

      {/* Execution List */}
      <div className="table-card">
        <div className="table-card-heading">
          <div>
            <h3>Test Execution List</h3>
            <p>Select a test case to record its execution result.</p>
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <p>Loading test execution data...</p>
          </div>
        ) : error && !selected ? (
          <div className="empty-state">
            <p>{error}</p>
            <button className="primary-btn" onClick={fetchData}>
              Retry
            </button>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Test Case</th>
                  <th>Project</th>
                  <th>Last Execution</th>
                  <th>Result</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="case-id">{item.caseId}</span>
                      <div className="execution-case-title">
                        {item.title}
                      </div>
                    </td>

                    <td>{item.project}</td>
                    <td>{item.date}</td>

                    <td>
                      <span className={`execution-result ${resultClass(item.result)}`}>
                        {item.result}
                      </span>
                    </td>

                    <td>
                      <button
                        className="execute-btn"
                        onClick={() => openExecution(item)}
                      >
                        <Play size={15} />
                        Execute
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filtered.length === 0 && (
              <div className="empty-state">
                <ClipboardCheck size={34} />
                <h3>No test cases found</h3>
                <p>
                  {testCases.length === 0
                    ? "Create a test case first to start execution."
                    : "Try another search or result filter."}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Execution History */}
      {executions.length > 0 && (
        <div className="table-card execution-history-card">
          <div className="table-card-heading">
            <div>
              <h3>Recent Execution History</h3>
              <p>Saved execution records from the database.</p>
            </div>
          </div>

          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Test Case ID</th>
                  <th>Test Case</th>
                  <th>Result</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                {[...executions]
                  .sort(
                    (a, b) =>
                      new Date(b.updatedAt || b.executedAt || b.createdAt || 0) -
                      new Date(a.updatedAt || a.executedAt || a.createdAt || 0)
                  )
                  .map((item) => {
                    const caseId = toId(item.testCase);

                    const testCase = testCases.find(
                      (tc) => toId(tc._id || tc.id) === caseId
                    );

                    return (
                      <tr key={item._id}>
                        <td>
                          <span className="case-id">
                            TC-{caseId.slice(-6).toUpperCase()}
                          </span>
                        </td>

                        <td>{testCase?.title || "Test case"}</td>

                        <td>
                          <span
                            className={`execution-result ${resultClass(displayResult(item.status))}`}
                          >
                            {displayResult(item.status)}
                          </span>
                        </td>

                        <td>
                          {formatDate(
                            item.updatedAt || item.executedAt || item.createdAt
                          )}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Execute Modal */}
      {selected && (
        <div className="modal-overlay" onClick={closeModal}>
          <div
            className="project-modal execution-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="case-id">{selected.caseId}</span>
                <h2>Execute Test Case</h2>
                <p>{selected.title}</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={closeModal}
              >
                ×
              </button>
            </div>

            <form onSubmit={saveExecution}>
              <div className="execution-info-box">
                <strong>Project</strong>
                <p>{selected.project}</p>

                <strong>Expected Result</strong>
                <p>{selected.expected}</p>
              </div>

              <div className="form-group">
                <label>Execution Result *</label>
                <select
                  value={result}
                  onChange={(e) => setResult(e.target.value)}
                >
                  <option value="Pass">Pass</option>
                  <option value="Fail">Fail</option>
                  <option value="Blocked">Blocked</option>
                  <option value="Not Run">Not Run</option>
                </select>
              </div>

              <div className="form-group">
                <label>Actual Result {result !== "Not Run" && "*"}</label>
                <textarea
                  rows="4"
                  value={actual}
                  onChange={(e) => setActual(e.target.value)}
                  placeholder="Describe what actually happened during testing..."
                />
              </div>

              <div className="form-group">
                <label>Execution Notes</label>
                <textarea
                  rows="2"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Additional observations (optional)"
                />
              </div>

              {error && <div className="form-error">{error}</div>}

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
                  <CheckCircle2 size={17} />
                  {saving ? "Saving..." : "Save Execution"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

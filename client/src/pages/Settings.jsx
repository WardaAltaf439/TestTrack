
import { useEffect, useState } from "react";
import {
  UserRound,
  LockKeyhole,
  Palette,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import API from "../api/axios";

const Settings = () => {
  const [activeTab, setActiveTab] = useState("profile");

  const [profile, setProfile] = useState({
    name: "",
    email: "",
  });

  const [password, setPassword] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [theme, setTheme] = useState(
    localStorage.getItem("testtrack-theme") || "light"
  );

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);

  const [message, setMessage] = useState({
    type: "",
    text: "",
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await API.get("/auth/me");

        setProfile({
          name: response.data.user.name || "",
          email: response.data.user.email || "",
        });
      } catch (error) {
        setMessage({
          type: "error",
          text:
            error.response?.data?.message ||
            "Unable to load profile.",
        });
      } finally {
        setProfileLoading(false);
      }
    };

    fetchProfile();
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("testtrack-theme", theme);
  }, [theme]);

  const handleProfileChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
  };

  const handlePasswordChange = (e) => {
    setPassword({
      ...password,
      [e.target.name]: e.target.value,
    });
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", text: "" });

    try {
      const response = await API.put("/auth/profile", profile);

      setProfile({
        name: response.data.user.name,
        email: response.data.user.email,
      });

      setMessage({
        type: "success",
        text: response.data.message || "Profile updated successfully.",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          "Unable to update profile.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: "", text: "" });

    try {
      const response = await API.put(
        "/auth/change-password",
        password
      );

      setPassword({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      setMessage({
        type: "success",
        text: response.data.message || "Password changed successfully.",
      });
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          "Unable to change password.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleThemeChange = (selectedTheme) => {
    setTheme(selectedTheme);
    setMessage({
      type: "success",
      text: `${selectedTheme === "dark" ? "Dark" : "Light"} mode selected.`,
    });
  };

  const togglePasswordVisibility = (field) => {
    setShowPasswords((prev) => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  const tabs = [
    { id: "profile", label: "Profile Settings", icon: UserRound },
    { id: "password", label: "Change Password", icon: LockKeyhole },
    { id: "appearance", label: "Appearance", icon: Palette },
  ];

  if (profileLoading) {
    return (
      <div className="settings-page">
        <p>Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="settings-page">
      <div className="page-heading">
        <div>
          <h1>Settings</h1>
          <p>Manage your account and application preferences.</p>
        </div>
      </div>

      <div className="settings-layout">
        <div className="settings-sidebar">
          {tabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                type="button"
                className={`settings-tab ${
                  activeTab === tab.id ? "active" : ""
                }`}
                onClick={() => {
                  setActiveTab(tab.id);
                  setMessage({ type: "", text: "" });
                }}
              >
                <Icon size={18} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="settings-content">
          {message.text && (
            <div className={`settings-message ${message.type}`}>
              {message.type === "success" ? (
                <CheckCircle2 size={18} />
              ) : (
                <AlertCircle size={18} />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {activeTab === "profile" && (
            <section>
              <div className="settings-section-heading">
                <h2>Profile Settings</h2>
                <p>Update your personal account information.</p>
              </div>

              <form onSubmit={handleProfileSubmit}>
                <div className="settings-form-group">
                  <label htmlFor="settings-name">Full Name</label>
                  <input
                    id="settings-name"
                    type="text"
                    name="name"
                    value={profile.name}
                    onChange={handleProfileChange}
                    placeholder="Enter your name"
                    minLength={2}
                    maxLength={60}
                    required
                  />
                </div>

                <div className="settings-form-group">
                  <label htmlFor="settings-email">Email Address</label>
                  <input
                    id="settings-email"
                    type="email"
                    name="email"
                    value={profile.email}
                    onChange={handleProfileChange}
                    placeholder="Enter your email"
                    required
                  />
                </div>

                <button
                  className="settings-save-btn"
                  type="submit"
                  disabled={loading}
                >
                  <Save size={17} />
                  {loading ? "Saving..." : "Save Changes"}
                </button>
              </form>
            </section>
          )}

          {activeTab === "password" && (
            <section>
              <div className="settings-section-heading">
                <h2>Change Password</h2>
                <p>Choose a strong password for your account.</p>
              </div>

              <form onSubmit={handlePasswordSubmit}>
                {[
                  {
                    id: "currentPassword",
                    label: "Current Password",
                    field: "current",
                  },
                  {
                    id: "newPassword",
                    label: "New Password",
                    field: "new",
                  },
                  {
                    id: "confirmPassword",
                    label: "Confirm New Password",
                    field: "confirm",
                  },
                ].map((item) => (
                  <div className="settings-form-group" key={item.id}>
                    <label htmlFor={item.id}>{item.label}</label>

                    <div className="settings-password-input">
                      <input
                        id={item.id}
                        type={
                          showPasswords[item.field] ? "text" : "password"
                        }
                        name={item.id}
                        value={password[item.id]}
                        onChange={handlePasswordChange}
                        placeholder={`Enter ${item.label.toLowerCase()}`}
                        required
                        minLength={item.id === "currentPassword" ? undefined : 8}
                      />

                      <button
                        type="button"
                        onClick={() =>
                          togglePasswordVisibility(item.field)
                        }
                        aria-label="Toggle password visibility"
                      >
                        {showPasswords[item.field] ? (
                          <EyeOff size={18} />
                        ) : (
                          <Eye size={18} />
                        )}
                      </button>
                    </div>
                  </div>
                ))}

                <p className="settings-hint">
                  New password must contain at least 8 characters.
                </p>

                <button
                  className="settings-save-btn"
                  type="submit"
                  disabled={loading}
                >
                  <LockKeyhole size={17} />
                  {loading ? "Updating..." : "Update Password"}
                </button>
              </form>
            </section>
          )}

          {activeTab === "appearance" && (
            <section>
              <div className="settings-section-heading">
                <h2>Appearance</h2>
                <p>Choose how you want TestTrack to look.</p>
              </div>

              <div className="settings-theme-options">
                <button
                  type="button"
                  className={`settings-theme-card ${
                    theme === "light" ? "selected" : ""
                  }`}
                  onClick={() => handleThemeChange("light")}
                >
                  <div className="theme-preview light-preview">
                    <div className="preview-sidebar" />
                    <div className="preview-content">
                      <div />
                      <div />
                      <div />
                    </div>
                  </div>

                  <div className="settings-theme-label">
                    <span>Light Mode</span>
                    {theme === "light" && <CheckCircle2 size={18} />}
                  </div>
                </button>

                <button
                  type="button"
                  className={`settings-theme-card ${
                    theme === "dark" ? "selected" : ""
                  }`}
                  onClick={() => handleThemeChange("dark")}
                >
                  <div className="theme-preview dark-preview">
                    <div className="preview-sidebar" />
                    <div className="preview-content">
                      <div />
                      <div />
                      <div />
                    </div>
                  </div>

                  <div className="settings-theme-label">
                    <span>Dark Mode</span>
                    {theme === "dark" && <CheckCircle2 size={18} />}
                  </div>
                </button>
              </div>

              <p className="settings-hint">
                Your appearance preference is saved automatically.
              </p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;

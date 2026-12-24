
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  ClipboardList,
  PlayCircle,
  Bug,
  Settings,
  HelpCircle,
  LogOut,
  ShieldCheck
} from "lucide-react";

const Sidebar = ({ isOpen, onClose }) => {
  const navigate = useNavigate();

  const menuItems = [
    { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { name: "Projects", path: "/projects", icon: FolderKanban },
    { name: "Test Cases", path: "/test-cases", icon: ClipboardList },
    { name: "Test Execution", path: "/test-execution", icon: PlayCircle },
    { name: "Bug Reports", path: "/bugs", icon: Bug }
  ];

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`}>
      <div className="sidebar-logo">
        <div className="logo-icon">
          <ShieldCheck size={25} />
        </div>
        <div>
          <h2>TestTrack</h2>
          <span>QA Management</span>
        </div>
      </div>

      <div className="sidebar-menu">
        <p className="menu-label">MAIN MENU</p>

        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                `nav-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={19} />
              <span>{item.name}</span>
            </NavLink>
          );
        })}

        <p className="menu-label secondary-label">PREFERENCES</p>

        <NavLink to="/settings" onClick={onClose} className="nav-item">
          <Settings size={19} />
          <span>Settings</span>
        </NavLink>

        <NavLink to="/help" onClick={onClose} className="nav-item">
          <HelpCircle size={19} />
          <span>Help & Support</span>
        </NavLink>
      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-tip">
          <ShieldCheck size={22} />
          <h4>Keep Testing!</h4>
          <p>Quality is never an accident.</p>
        </div>

        <button className="logout-btn" onClick={handleLogout}>
          <LogOut size={18} />
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;

import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Home, FileText, Clock, Settings, LogOut } from 'lucide-react';
import Logo from './Logo';
import GlassPanel from './GlassPanel';
import { logout } from '../services/authService';
import './Sidebar.css';

export default function Sidebar() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (error) {
      console.error('Failed to log out', error);
    }
  };

  return (
    <GlassPanel className="sidebar-container">
      <div className="sidebar-header">
        <Logo />
      </div>

      <nav className="sidebar-nav">
        <NavLink to="/home" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
          <Home size={20} />
          <span>Home Page</span>
        </NavLink>
        <NavLink to="/analysis" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
          <FileText size={20} />
          <span>Analysis Page</span>
        </NavLink>
        <NavLink to="/reports" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
          <Clock size={20} />
          <span>Previous Reports</span>
        </NavLink>
      </nav>

      <div className="sidebar-footer">
        <NavLink to="/settings" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
           <Settings size={20} />
           <span>Settings</span>
        </NavLink>
        <button onClick={handleLogout} className="sidebar-link text-red sidebar-logout-btn">
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>
    </GlassPanel>
  );
}

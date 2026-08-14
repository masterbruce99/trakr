import React from 'react';
import { Clock, Layers, Tag, BarChart2, Sun, Moon, Sparkles } from 'lucide-react';

export default function Sidebar({ currentView, setCurrentView, theme, toggleTheme }) {
  const navItems = [
    { id: 'timer', label: 'Timer', icon: Clock },
    { id: 'projects', label: 'Projects', icon: Layers },
    { id: 'tags', label: 'Tags', icon: Tag },
    { id: 'reports', label: 'Reports', icon: BarChart2 },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <Sparkles size={22} className="animate-pulse" />
        Toggl<span>Track</span>
      </div>

      <nav className="nav-links">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              className={`nav-item ${currentView === item.id ? 'active' : ''}`}
              onClick={() => setCurrentView(item.id)}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <button className="nav-item" onClick={toggleTheme} style={{ border: 'none', background: 'none', width: '100%', textAlign: 'left' }}>
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        <div className="user-profile">
          <div className="user-avatar">
            JD
          </div>
          <div className="flex-col">
            <span className="user-name">Jane Doe</span>
            <span className="user-email">jane.doe@toggl.clone</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

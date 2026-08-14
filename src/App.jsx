import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import TimerView from './components/TimerView';
import ProjectsView from './components/ProjectsView';
import TagsView from './components/TagsView';
import ReportsView from './components/ReportsView';

// CONSTANTS FOR LOCAL STORAGE KEYS
const STORAGE_ENTRIES = 'toggl_clone_entries';
const STORAGE_PROJECTS = 'toggl_clone_projects';
const STORAGE_TAGS = 'toggl_clone_tags';
const STORAGE_ACTIVE_TIMER = 'toggl_clone_active_timer';
const STORAGE_THEME = 'toggl_clone_theme';

// SEED DATA FOR DEMO PURPOSES (DYNAMIC DATES)
const getSeedProjects = () => [
  { id: 'p1', name: 'Design System', color: '#e57cd8', rate: 120 },
  { id: 'p2', name: 'Frontend Development', color: '#4bc87f', rate: 95 },
  { id: 'p3', name: 'Client Syncs', color: '#f59e0b', rate: 80 },
  { id: 'p4', name: 'Marketing', color: '#6554c0', rate: 70 }
];

const getSeedTags = () => [
  { id: 't1', name: 'Coding' },
  { id: 't2', name: 'Design' },
  { id: 't3', name: 'Meeting' },
  { id: 't4', name: 'Refactoring' },
  { id: 't5', name: 'Feedback' }
];

const getSeedEntries = () => {
  const entries = [];
  const now = new Date();
  
  // Helper to subtract days
  const subDays = (d, days) => {
    const res = new Date(d);
    res.setDate(res.getDate() - days);
    return res;
  };

  // Helper to create date with hour
  const setHour = (d, hour, minute = 0) => {
    const res = new Date(d);
    res.setHours(hour, minute, 0, 0);
    return res.toISOString();
  };

  // Today (Day 0)
  const d0 = now;
  entries.push({
    id: 'e1',
    description: 'Coding Dashboard view',
    projectId: 'p2',
    tags: ['Coding'],
    billable: true,
    startTime: setHour(d0, 9),
    endTime: setHour(d0, 11, 30),
    duration: 9000 // 2.5h
  });
  entries.push({
    id: 'e2',
    description: 'Sprint Review Meeting',
    projectId: 'p3',
    tags: ['Meeting', 'Feedback'],
    billable: false,
    startTime: setHour(d0, 13, 30),
    endTime: setHour(d0, 14, 30),
    duration: 3600 // 1h
  });
  entries.push({
    id: 'e3',
    description: 'Refactoring color design tokens',
    projectId: 'p1',
    tags: ['Refactoring', 'Design'],
    billable: true,
    startTime: setHour(d0, 15),
    endTime: setHour(d0, 16, 45),
    duration: 6300 // 1.75h
  });

  // Yesterday (Day 1)
  const d1 = subDays(now, 1);
  entries.push({
    id: 'e4',
    description: 'Coding Project Management Panel',
    projectId: 'p2',
    tags: ['Coding'],
    billable: true,
    startTime: setHour(d1, 10),
    endTime: setHour(d1, 13, 12),
    duration: 11520 // 3.2h
  });
  entries.push({
    id: 'e5',
    description: 'Q3 Product Launch Planning',
    projectId: 'p4',
    tags: ['Meeting'],
    billable: false,
    startTime: setHour(d1, 14),
    endTime: setHour(d1, 15, 30),
    duration: 5400 // 1.5h
  });

  // Day 2
  const d2 = subDays(now, 2);
  entries.push({
    id: 'e6',
    description: 'State syncing and localStorage integration',
    projectId: 'p2',
    tags: ['Coding'],
    billable: true,
    startTime: setHour(d2, 9, 30),
    endTime: setHour(d2, 13, 30),
    duration: 14400 // 4h
  });
  entries.push({
    id: 'e7',
    description: 'Creating reusable card layouts',
    projectId: 'p1',
    tags: ['Design'],
    billable: true,
    startTime: setHour(d2, 15),
    endTime: setHour(d2, 16, 12),
    duration: 4320 // 1.2h
  });

  // Day 3
  const d3 = subDays(now, 3);
  entries.push({
    id: 'e8',
    description: 'Weekly feedback alignment',
    projectId: 'p3',
    tags: ['Feedback', 'Meeting'],
    billable: false,
    startTime: setHour(d3, 11),
    endTime: setHour(d3, 13, 30),
    duration: 9000 // 2.5h
  });

  // Day 4
  const d4 = subDays(now, 4);
  entries.push({
    id: 'e9',
    description: 'Building charts and responsive grid systems',
    projectId: 'p2',
    tags: ['Coding'],
    billable: true,
    startTime: setHour(d4, 8, 30),
    endTime: setHour(d4, 13, 42),
    duration: 18720 // 5.2h
  });

  // Day 5
  const d5 = subDays(now, 5);
  entries.push({
    id: 'e10',
    description: 'Polishing dark mode styles',
    projectId: 'p1',
    tags: ['Design'],
    billable: true,
    startTime: setHour(d5, 13),
    endTime: setHour(d5, 16),
    duration: 10800 // 3h
  });

  // Day 6
  const d6 = subDays(now, 6);
  entries.push({
    id: 'e11',
    description: 'Drafting copy and promotional graphics',
    projectId: 'p4',
    tags: ['Coding', 'Design'],
    billable: false,
    startTime: setHour(d6, 10),
    endTime: setHour(d6, 14, 30),
    duration: 16200 // 4.5h
  });

  return entries;
};

export default function App() {
  // Navigation & Theme
  const [currentView, setCurrentView] = useState('timer');
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem(STORAGE_THEME) || 'dark';
  });

  // Core Data States (Load from Local Storage or default to Seed)
  const [projects, setProjects] = useState(() => {
    const saved = localStorage.getItem(STORAGE_PROJECTS);
    return saved ? JSON.parse(saved) : getSeedProjects();
  });

  const [tags, setTags] = useState(() => {
    const saved = localStorage.getItem(STORAGE_TAGS);
    return saved ? JSON.parse(saved) : getSeedTags();
  });

  const [timeEntries, setTimeEntries] = useState(() => {
    const saved = localStorage.getItem(STORAGE_ENTRIES);
    return saved ? JSON.parse(saved) : getSeedEntries();
  });

  const [activeTimer, setActiveTimer] = useState(() => {
    const saved = localStorage.getItem(STORAGE_ACTIVE_TIMER);
    return saved ? JSON.parse(saved) : null;
  });

  // Persist States to Local Storage
  useEffect(() => {
    localStorage.setItem(STORAGE_PROJECTS, JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem(STORAGE_TAGS, JSON.stringify(tags));
  }, [tags]);

  useEffect(() => {
    localStorage.setItem(STORAGE_ENTRIES, JSON.stringify(timeEntries));
  }, [timeEntries]);

  useEffect(() => {
    if (activeTimer) {
      localStorage.setItem(STORAGE_ACTIVE_TIMER, JSON.stringify(activeTimer));
    } else {
      localStorage.removeItem(STORAGE_ACTIVE_TIMER);
    }
  }, [activeTimer]);

  useEffect(() => {
    localStorage.setItem(STORAGE_THEME, theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // View / Mode actions
  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Projects actions
  const addProject = (projectData) => {
    const newProject = {
      id: 'proj_' + Math.random().toString(36).substr(2, 9),
      ...projectData
    };
    setProjects(prev => [...prev, newProject]);
    return newProject;
  };

  const deleteProject = (projectId) => {
    // Delete project
    setProjects(prev => prev.filter(p => p.id !== projectId));
    // Clear project assignment in entries
    setTimeEntries(prev => prev.map(entry => {
      if (entry.projectId === projectId) {
        return { ...entry, projectId: '' };
      }
      return entry;
    }));
    // If the active timer was tracking this project, clear it
    if (activeTimer && activeTimer.projectId === projectId) {
      setActiveTimer(prev => ({ ...prev, projectId: '' }));
    }
  };

  // Tags actions
  const addTag = (tagName) => {
    const newTag = {
      id: 'tag_' + Math.random().toString(36).substr(2, 9),
      name: tagName
    };
    setTags(prev => [...prev, newTag]);
    return newTag;
  };

  const deleteTag = (tagId) => {
    const tagToDelete = tags.find(t => t.id === tagId);
    if (!tagToDelete) return;
    
    // Delete tag
    setTags(prev => prev.filter(t => t.id !== tagId));
    
    // Remove from time entries
    setTimeEntries(prev => prev.map(entry => {
      if (entry.tags && entry.tags.includes(tagToDelete.name)) {
        return {
          ...entry,
          tags: entry.tags.filter(t => t !== tagToDelete.name)
        };
      }
      return entry;
    }));
    
    // If active timer had this tag, remove it
    if (activeTimer && activeTimer.tags && activeTimer.tags.includes(tagToDelete.name)) {
      setActiveTimer(prev => ({
        ...prev,
        tags: prev.tags.filter(t => t !== tagToDelete.name)
      }));
    }
  };

  // Timer actions
  const startTimer = (details) => {
    // If timer is already running, stop it first
    if (activeTimer) {
      stopTimer(activeTimer);
    }
    
    const newActive = {
      id: 'time_' + Math.random().toString(36).substr(2, 9),
      description: details.description || '',
      projectId: details.projectId || '',
      tags: details.tags || [],
      billable: details.billable || false,
      startTime: new Date().toISOString()
    };
    setActiveTimer(newActive);
  };

  const stopTimer = (updatedDetails = {}) => {
    if (!activeTimer) return;
    
    const endTime = new Date().toISOString();
    const duration = Math.floor((new Date(endTime).getTime() - new Date(activeTimer.startTime).getTime()) / 1000);
    
    const finalEntry = {
      id: activeTimer.id,
      description: updatedDetails.description !== undefined ? updatedDetails.description : activeTimer.description,
      projectId: updatedDetails.projectId !== undefined ? updatedDetails.projectId : activeTimer.projectId,
      tags: updatedDetails.tags !== undefined ? updatedDetails.tags : activeTimer.tags,
      billable: updatedDetails.billable !== undefined ? updatedDetails.billable : activeTimer.billable,
      startTime: activeTimer.startTime,
      endTime: endTime,
      duration: duration > 0 ? duration : 1 // minimum 1 second duration
    };
    
    setTimeEntries(prev => [finalEntry, ...prev]);
    setActiveTimer(null);
  };

  const deleteTimeEntry = (entryId) => {
    setTimeEntries(prev => prev.filter(e => e.id !== entryId));
  };

  const updateTimeEntry = (entryId, updatedFields) => {
    // Check if updating active timer
    if (activeTimer && activeTimer.id === entryId) {
      setActiveTimer(prev => ({ ...prev, ...updatedFields }));
      return;
    }
    
    // Otherwise update logged entries
    setTimeEntries(prev => prev.map(entry => {
      if (entry.id === entryId) {
        const updated = { ...entry, ...updatedFields };
        // Recalculate duration if start/end times change
        if (updatedFields.startTime || updatedFields.endTime) {
          const duration = Math.floor((new Date(updated.endTime).getTime() - new Date(updated.startTime).getTime()) / 1000);
          updated.duration = duration > 0 ? duration : 1;
        }
        return updated;
      }
      return entry;
    }));
  };

  // Render view conditionally
  const renderView = () => {
    switch (currentView) {
      case 'timer':
        return (
          <TimerView
            timeEntries={timeEntries}
            projects={projects}
            tags={tags}
            addProject={addProject}
            addTag={addTag}
            addTimeEntry={(entry) => setTimeEntries(prev => [entry, ...prev])}
            deleteTimeEntry={deleteTimeEntry}
            updateTimeEntry={updateTimeEntry}
            activeTimer={activeTimer}
            startTimer={startTimer}
            stopTimer={stopTimer}
          />
        );
      case 'projects':
        return (
          <ProjectsView
            projects={projects}
            addProject={addProject}
            deleteProject={deleteProject}
            timeEntries={timeEntries}
          />
        );
      case 'tags':
        return (
          <TagsView
            tags={tags}
            addTag={addTag}
            deleteTag={deleteTag}
          />
        );
      case 'reports':
        return (
          <ReportsView
            timeEntries={timeEntries}
            projects={projects}
          />
        );
      default:
        return <div>View not found</div>;
    }
  };

  return (
    <div className="app-container">
      <Sidebar
        currentView={currentView}
        setCurrentView={setCurrentView}
        theme={theme}
        toggleTheme={toggleTheme}
      />
      <main className="main-content">
        <div className="scrollable-area">
          {renderView()}
        </div>
      </main>
    </div>
  );
}

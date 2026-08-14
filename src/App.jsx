import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import TimerView from './components/TimerView';
import ProjectsView from './components/ProjectsView';
import TagsView from './components/TagsView';
import ReportsView from './components/ReportsView';

// CONSTANTS FOR LOCAL STORAGE KEYS
const STORAGE_ENTRIES = 'trakr_entries';
const STORAGE_PROJECTS = 'trakr_projects';
const STORAGE_TAGS = 'trakr_tags';
const STORAGE_ACTIVE_TIMER = 'trakr_active_timer';
const STORAGE_THEME = 'trakr_theme';

export default function App() {
  // Navigation & Theme
  const [currentView, setCurrentView] = useState('timer');
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem(STORAGE_THEME) || 'dark';
  });

  // Core Data States (Load from Local Storage or default to empty)
  const [projects, setProjects] = useState(() => {
    const saved = localStorage.getItem(STORAGE_PROJECTS);
    return saved ? JSON.parse(saved) : [];
  });

  const [tags, setTags] = useState(() => {
    const saved = localStorage.getItem(STORAGE_TAGS);
    return saved ? JSON.parse(saved) : [];
  });

  const [timeEntries, setTimeEntries] = useState(() => {
    const saved = localStorage.getItem(STORAGE_ENTRIES);
    return saved ? JSON.parse(saved) : [];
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

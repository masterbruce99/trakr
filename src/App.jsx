import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import TimerView from './components/TimerView';
import ProjectsView from './components/ProjectsView';
import TagsView from './components/TagsView';
import ReportsView from './components/ReportsView';
import ClientsView from './components/ClientsView';
import SettingsView from './components/SettingsView';

// CONSTANTS FOR LOCAL STORAGE KEYS
const STORAGE_ENTRIES = 'trakr_entries';
const STORAGE_PROJECTS = 'trakr_projects';
const STORAGE_TAGS = 'trakr_tags';
const STORAGE_CLIENTS = 'trakr_clients';
const STORAGE_ACTIVE_TIMER = 'trakr_active_timer';
const STORAGE_THEME = 'trakr_theme';
const STORAGE_USER_PLAN = 'trakr_user_plan';
const STORAGE_WORKSPACE_CONFIG = 'trakr_workspace_config';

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

  const [clients, setClients] = useState(() => {
    const saved = localStorage.getItem(STORAGE_CLIENTS);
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

  // Workspace Configurations (Name, Currency, Default Rate)
  const [workspaceConfig, setWorkspaceConfig] = useState(() => {
    const saved = localStorage.getItem(STORAGE_WORKSPACE_CONFIG);
    return saved ? JSON.parse(saved) : { name: "Jane's Workspace", currency: '$', defaultRate: 0 };
  });

  // Plan Mode ('owner' = full free override, 'simulated_free' = paywalled standard plan)
  const [userPlan, setUserPlan] = useState(() => {
    return localStorage.getItem(STORAGE_USER_PLAN) || 'owner';
  });

  // Persist States to Local Storage
  useEffect(() => {
    localStorage.setItem(STORAGE_PROJECTS, JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem(STORAGE_TAGS, JSON.stringify(tags));
  }, [tags]);

  useEffect(() => {
    localStorage.setItem(STORAGE_CLIENTS, JSON.stringify(clients));
  }, [clients]);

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

  useEffect(() => {
    localStorage.setItem(STORAGE_USER_PLAN, userPlan);
  }, [userPlan]);

  useEffect(() => {
    localStorage.setItem(STORAGE_WORKSPACE_CONFIG, JSON.stringify(workspaceConfig));
  }, [workspaceConfig]);

  // LIVE TAB TITLE TICKER FOR ACTIVE TIMER
  useEffect(() => {
    let interval = null;
    if (activeTimer) {
      const updateTitle = () => {
        const start = new Date(activeTimer.startTime).getTime();
        const now = new Date().getTime();
        const secs = Math.floor((now - start) / 1000);
        
        // Format time
        const hrs = Math.floor(secs / 3600);
        const mins = Math.floor((secs % 3600) / 60);
        const scs = Math.floor(secs % 60);
        const timeStr = [
          hrs.toString().padStart(2, '0'),
          mins.toString().padStart(2, '0'),
          scs.toString().padStart(2, '0')
        ].join(':');

        document.title = `(${timeStr}) ${activeTimer.description || 'Tracking...'} - trakr.`;
      };
      
      updateTitle();
      interval = setInterval(updateTitle, 1000);
    } else {
      document.title = 'trakr. - Premium Productivity & Time Tracking';
    }

    return () => {
      if (interval) clearInterval(interval);
      document.title = 'trakr. - Premium Productivity & Time Tracking';
    };
  }, [activeTimer]);

  // View / Mode actions
  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const togglePlanMode = () => {
    setUserPlan(prev => prev === 'owner' ? 'simulated_free' : 'owner');
  };

  const updateWorkspaceConfig = (updatedFields) => {
    setWorkspaceConfig(prev => ({ ...prev, ...updatedFields }));
  };

  const clearAllData = () => {
    localStorage.removeItem(STORAGE_PROJECTS);
    localStorage.removeItem(STORAGE_TAGS);
    localStorage.removeItem(STORAGE_CLIENTS);
    localStorage.removeItem(STORAGE_ENTRIES);
    localStorage.removeItem(STORAGE_ACTIVE_TIMER);
    localStorage.removeItem(STORAGE_THEME);
    localStorage.removeItem(STORAGE_WORKSPACE_CONFIG);
    localStorage.removeItem(STORAGE_USER_PLAN);
    window.location.reload();
  };

  // Projects actions
  const addProject = (projectData) => {
    if (userPlan === 'simulated_free' && projects.length >= 3) {
      alert("You have reached the Free Plan limit of 3 projects. Toggle Owner Mode in the sidebar or upgrade to unlock unlimited projects!");
      return null;
    }

    const newProject = {
      id: 'proj_' + Math.random().toString(36).substr(2, 9),
      clientId: '',
      rate: workspaceConfig.defaultRate || 0,
      ...projectData
    };
    setProjects(prev => [...prev, newProject]);
    return newProject;
  };

  const deleteProject = (projectId) => {
    setProjects(prev => prev.filter(p => p.id !== projectId));
    setTimeEntries(prev => prev.map(entry => {
      if (entry.projectId === projectId) {
        return { ...entry, projectId: '' };
      }
      return entry;
    }));
    if (activeTimer && activeTimer.projectId === projectId) {
      setActiveTimer(prev => ({ ...prev, ...{ projectId: '' } }));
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
    
    setTags(prev => prev.filter(t => t.id !== tagId));
    setTimeEntries(prev => prev.map(entry => {
      if (entry.tags && entry.tags.includes(tagToDelete.name)) {
        return {
          ...entry,
          tags: entry.tags.filter(t => t !== tagToDelete.name)
        };
      }
      return entry;
    }));
    
    if (activeTimer && activeTimer.tags && activeTimer.tags.includes(tagToDelete.name)) {
      setActiveTimer(prev => ({
        ...prev,
        tags: prev.tags.filter(t => t !== tagToDelete.name)
      }));
    }
  };

  // Clients actions
  const addClient = (clientData) => {
    // clientData can be just a name or object with email/address
    const newClient = {
      id: 'client_' + Math.random().toString(36).substr(2, 9),
      name: typeof clientData === 'string' ? clientData : clientData.name,
      email: clientData.email || '',
      address: clientData.address || ''
    };
    setClients(prev => [...prev, newClient]);
    return newClient;
  };

  const deleteClient = (clientId) => {
    setClients(prev => prev.filter(c => c.id !== clientId));
    setProjects(prev => prev.map(proj => {
      if (proj.clientId === clientId) {
        return { ...proj, clientId: '' };
      }
      return proj;
    }));
  };

  // Timer actions
  const startTimer = (details) => {
    if (activeTimer) {
      stopTimer(activeTimer);
    }
    
    const newActive = {
      id: 'time_' + Math.random().toString(36).substr(2, 9),
      description: details.description || '',
      projectId: details.projectId || '',
      tags: details.tags || [],
      billable: details.billable || false,
      startTime: details.startTime || new Date().toISOString()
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
      duration: duration > 0 ? duration : 1
    };
    
    setTimeEntries(prev => [finalEntry, ...prev]);
    setActiveTimer(null);
  };

  const deleteTimeEntry = (entryId) => {
    setTimeEntries(prev => prev.filter(e => e.id !== entryId));
  };

  const updateTimeEntry = (entryId, updatedFields) => {
    if (activeTimer && activeTimer.id === entryId) {
      setActiveTimer(prev => ({ ...prev, ...updatedFields }));
      return;
    }
    
    setTimeEntries(prev => prev.map(entry => {
      if (entry.id === entryId) {
        const updated = { ...entry, ...updatedFields };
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
            clients={clients}
            addProject={addProject}
            addTag={addTag}
            addClient={addClient}
            addTimeEntry={(entry) => setTimeEntries(prev => [entry, ...prev])}
            deleteTimeEntry={deleteTimeEntry}
            updateTimeEntry={updateTimeEntry}
            activeTimer={activeTimer}
            startTimer={startTimer}
            stopTimer={stopTimer}
            userPlan={userPlan}
            workspaceConfig={workspaceConfig}
          />
        );
      case 'projects':
        return (
          <ProjectsView
            projects={projects}
            clients={clients}
            addProject={addProject}
            deleteProject={deleteProject}
            timeEntries={timeEntries}
            userPlan={userPlan}
            workspaceConfig={workspaceConfig}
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
      case 'clients':
        return (
          <ClientsView
            clients={clients}
            addClient={addClient}
            deleteClient={deleteClient}
            projects={projects}
            timeEntries={timeEntries}
          />
        );
      case 'reports':
        return (
          <ReportsView
            timeEntries={timeEntries}
            projects={projects}
            userPlan={userPlan}
            workspaceConfig={workspaceConfig}
          />
        );
      case 'settings':
        return (
          <SettingsView
            workspaceConfig={workspaceConfig}
            updateWorkspaceConfig={updateWorkspaceConfig}
            clearAllData={clearAllData}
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
        userPlan={userPlan}
        togglePlanMode={togglePlanMode}
        workspaceConfig={workspaceConfig}
      />
      <main className="main-content">
        <div className="scrollable-area">
          {renderView()}
        </div>
      </main>
    </div>
  );
}

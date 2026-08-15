import React, { useState, useEffect } from 'react';
import { fetchFullDB, syncFullDB } from './api';
import Sidebar from './components/Sidebar';
import TimerView from './components/TimerView';
import ProjectsView from './components/ProjectsView';
import TagsView from './components/TagsView';
import ReportsView from './components/ReportsView';
import ClientsView from './components/ClientsView';
import SettingsView from './components/SettingsView';
import TeamView from './components/TeamView';

// CONSTANTS FOR LOCAL STORAGE KEYS
const STORAGE_ENTRIES = 'trakr_entries';
const STORAGE_PROJECTS = 'trakr_projects';
const STORAGE_TAGS = 'trakr_tags';
const STORAGE_CLIENTS = 'trakr_clients';
const STORAGE_ACTIVE_TIMER = 'trakr_active_timer';
const STORAGE_THEME = 'trakr_theme';
const STORAGE_USER_PLAN = 'trakr_user_plan';
const STORAGE_WORKSPACE_CONFIG = 'trakr_workspace_config';
const STORAGE_TASKS = 'trakr_tasks';
const STORAGE_TEAM = 'trakr_team_members';
const STORAGE_STARRED = 'trakr_starred_entries';
const STORAGE_WEBHOOKS = 'trakr_webhooks';

// Default owner profile seed
const defaultOwner = { id: 'master_wayne_owner', name: 'Master Wayne', email: 'wayne@trakr.app', role: 'Owner' };
const defaultMember = { id: 'm1_alex', name: 'Alex Smith', email: 'alex@trakr.app', role: 'Member' };

export default function App() {
  // Navigation & Theme
  const [currentView, setCurrentView] = useState('timer');
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem(STORAGE_THEME) || 'dark';
  });

  // Core Data States (Load from Local Storage or default to empty/seed)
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

  // Project Sub-tasks State
  const [tasks, setTasks] = useState(() => {
    const saved = localStorage.getItem(STORAGE_TASKS);
    return saved ? JSON.parse(saved) : [];
  });

  // Team Members State (jane is Owner, Alex is preseeded)
  const [teamMembers, setTeamMembers] = useState(() => {
    const saved = localStorage.getItem(STORAGE_TEAM);
    return saved ? JSON.parse(saved) : [defaultOwner, defaultMember];
  });

  // Starred Entries (Pre-filled templates)
  const [starredEntries, setStarredEntries] = useState(() => {
    const saved = localStorage.getItem(STORAGE_STARRED);
    return saved ? JSON.parse(saved) : [];
  });

  // Webhooks Configuration State
  const [webhooks, setWebhooks] = useState(() => {
    const saved = localStorage.getItem(STORAGE_WEBHOOKS);
    return saved ? JSON.parse(saved) : [];
  });

  // Workspace Configurations (Name, Currency, Default Rate)
  const [workspaceConfig, setWorkspaceConfig] = useState(() => {
    const saved = localStorage.getItem(STORAGE_WORKSPACE_CONFIG);
    return saved ? JSON.parse(saved) : { name: "Wayne's Workspace", currency: '$', defaultRate: 0, weeklyTarget: 40 };
  });

  // Plan Mode ('owner' = full free override, 'simulated_free' = paywalled standard plan)
  const [userPlan, setUserPlan] = useState(() => {
    return localStorage.getItem(STORAGE_USER_PLAN) || 'owner';
  });

  const [isFirstLoad, setIsFirstLoad] = useState(true);

  // Load from API on mount
  useEffect(() => {
    async function loadData() {
      const remoteDB = await fetchFullDB();
      if (remoteDB) {
        if (remoteDB.projects) setProjects(remoteDB.projects);
        if (remoteDB.tags) setTags(remoteDB.tags);
        if (remoteDB.clients) setClients(remoteDB.clients);
        if (remoteDB.entries) setTimeEntries(remoteDB.entries);
        if (remoteDB.tasks) setTasks(remoteDB.tasks);
        if (remoteDB.teamMembers) setTeamMembers(remoteDB.teamMembers);
        if (remoteDB.workspaceConfig) setWorkspaceConfig(remoteDB.workspaceConfig);
        if (remoteDB.starredEntries) setStarredEntries(remoteDB.starredEntries);
        if (remoteDB.webhooks) setWebhooks(remoteDB.webhooks);
      }
    }
    loadData();
  }, []);

  // Sync to API on state changes
  useEffect(() => {
    if (isFirstLoad) {
      setIsFirstLoad(false);
      return;
    }
    
    const dbState = {
      projects,
      tags,
      clients,
      entries: timeEntries,
      tasks,
      teamMembers,
      workspaceConfig,
      starredEntries,
      webhooks
    };
    
    const delayDebounce = setTimeout(() => {
      syncFullDB(dbState);
    }, 600);

    return () => clearTimeout(delayDebounce);
  }, [projects, tags, clients, timeEntries, tasks, teamMembers, workspaceConfig, starredEntries, webhooks]);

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
    localStorage.setItem(STORAGE_TASKS, JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem(STORAGE_TEAM, JSON.stringify(teamMembers));
  }, [teamMembers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_STARRED, JSON.stringify(starredEntries));
  }, [starredEntries]);

  useEffect(() => {
    localStorage.setItem(STORAGE_WEBHOOKS, JSON.stringify(webhooks));
  }, [webhooks]);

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

  // SYNTHESIZER AUDIO CHIMES USING WEB AUDIO API
  const playStartChime = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      const now = ctx.currentTime;
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.16); // G5
      
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      
      osc.start(now);
      osc.stop(now + 0.3);
    } catch (err) {
      console.warn('Audio Context failed to initialize', err);
    }
  };

  const playStopChime = () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      const now = ctx.currentTime;
      osc.frequency.setValueAtTime(783.99, now); // G5
      osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
      osc.frequency.setValueAtTime(523.25, now + 0.16); // C5
      
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
      
      osc.start(now);
      osc.stop(now + 0.3);
    } catch (err) {
      console.warn('Audio Context failed to initialize', err);
    }
  };

  // GLOBAL KEYBOARD SHORTCUTS LISTENER
  useEffect(() => {
    const handleGlobalKeys = (e) => {
      const active = document.activeElement;
      const isInput = active && (
        active.tagName === 'INPUT' || 
        active.tagName === 'TEXTAREA' || 
        active.tagName === 'SELECT' || 
        active.contentEditable === 'true'
      );
      if (isInput) return;
      
      // Spacebar: Start / Stop active tracking
      if (e.code === 'Space') {
        e.preventDefault();
        if (activeTimer) {
          stopTimer();
        } else {
          startTimer({
            description: '',
            projectId: '',
            tags: [],
            billable: false
          });
        }
      }

      // Digit Keys: View Routing (1 to 7)
      const viewKeys = {
        'Digit1': 'timer',
        'Digit2': 'projects',
        'Digit3': 'clients',
        'Digit4': 'tags',
        'Digit5': 'reports',
        'Digit6': 'settings',
        'Digit7': 'team'
      };

      if (viewKeys[e.code]) {
        e.preventDefault();
        setCurrentView(viewKeys[e.code]);
      }
    };

    window.addEventListener('keydown', handleGlobalKeys);
    return () => window.removeEventListener('keydown', handleGlobalKeys);
  }, [activeTimer, projects]);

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
    localStorage.removeItem(STORAGE_TASKS);
    localStorage.removeItem(STORAGE_TEAM);
    localStorage.removeItem(STORAGE_STARRED);
    localStorage.removeItem(STORAGE_WEBHOOKS);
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
    // Clear tasks of deleted project
    setTasks(prev => prev.filter(t => t.projectId !== projectId));
    
    setTimeEntries(prev => prev.map(entry => {
      if (entry.projectId === projectId) {
        return { ...entry, projectId: '', taskId: '' };
      }
      return entry;
    }));
    
    if (activeTimer && activeTimer.projectId === projectId) {
      setActiveTimer(prev => ({ ...prev, projectId: '', taskId: '' }));
    }
  };

  // Tasks actions
  const addTask = (projectId, taskName) => {
    const newTask = {
      id: 'task_' + Math.random().toString(36).substr(2, 9),
      name: taskName,
      projectId
    };
    setTasks(prev => [...prev, newTask]);
    return newTask;
  };

  const deleteTask = (taskId) => {
    setTasks(prev => prev.filter(t => t.id !== taskId));
    // Clear entry task associations
    setTimeEntries(prev => prev.map(entry => {
      if (entry.taskId === taskId) {
        return { ...entry, taskId: '' };
      }
      return entry;
    }));
    
    if (activeTimer && activeTimer.taskId === taskId) {
      setActiveTimer(prev => ({ ...prev, taskId: '' }));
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

  // Team actions
  const addTeamMember = (memberData) => {
    const newMember = {
      id: 'member_' + Math.random().toString(36).substr(2, 9),
      name: memberData.name,
      email: memberData.email,
      role: memberData.role
    };
    setTeamMembers(prev => [...prev, newMember]);
    return newMember;
  };

  const deleteTeamMember = (memberId) => {
    setTeamMembers(prev => prev.filter(m => m.id !== memberId));
    // Re-assign deleted member entries to Owner Master Wayne
    setTimeEntries(prev => prev.map(entry => {
      if (entry.userId === memberId) {
        return { ...entry, userId: 'master_wayne_owner' };
      }
      return entry;
    }));
  };

  const toggleStarEntry = (entry) => {
    setStarredEntries(prev => {
      const exists = prev.some(s => s.description === entry.description && s.projectId === entry.projectId && s.taskId === entry.taskId);
      if (exists) {
        return prev.filter(s => !(s.description === entry.description && s.projectId === entry.projectId && s.taskId === entry.taskId));
      } else {
        const newStar = {
          id: 'star_' + Math.random().toString(36).substr(2, 9),
          description: entry.description || '',
          projectId: entry.projectId || '',
          taskId: entry.taskId || '',
          tags: entry.tags || [],
          billable: entry.billable || false
        };
        return [...prev, newStar];
      }
    });
  };

  // Timer actions
  const startTimer = (details) => {
    if (activeTimer) {
      stopTimer(activeTimer);
    }
    
    playStartChime();
    
    const newActive = {
      id: 'time_' + Math.random().toString(36).substr(2, 9),
      description: details.description || '',
      projectId: details.projectId || '',
      taskId: details.taskId || '',
      tags: details.tags || [],
      billable: details.billable || false,
      startTime: details.startTime || new Date().toISOString(),
      userId: 'master_wayne_owner' // Default active user (owner Master Wayne)
    };
    setActiveTimer(newActive);
  };

  const stopTimer = (updatedDetails = {}) => {
    if (!activeTimer) return;
    
    playStopChime();
    
    const endTime = new Date().toISOString();
    const duration = Math.floor((new Date(endTime).getTime() - new Date(activeTimer.startTime).getTime()) / 1000);
    
    const finalEntry = {
      id: activeTimer.id,
      description: updatedDetails.description !== undefined ? updatedDetails.description : activeTimer.description,
      projectId: updatedDetails.projectId !== undefined ? updatedDetails.projectId : activeTimer.projectId,
      taskId: updatedDetails.taskId !== undefined ? updatedDetails.taskId : activeTimer.taskId,
      tags: updatedDetails.tags !== undefined ? updatedDetails.tags : activeTimer.tags,
      billable: updatedDetails.billable !== undefined ? updatedDetails.billable : activeTimer.billable,
      startTime: activeTimer.startTime,
      endTime: endTime,
      duration: duration > 0 ? duration : 1,
      userId: activeTimer.userId || 'master_wayne_owner'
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
            tasks={tasks}
            teamMembers={teamMembers}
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
            starredEntries={starredEntries}
            toggleStarEntry={toggleStarEntry}
          />
        );
      case 'projects':
        return (
          <ProjectsView
            projects={projects}
            clients={clients}
            tasks={tasks}
            addTask={addTask}
            deleteTask={deleteTask}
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
            workspaceConfig={workspaceConfig}
          />
        );
      case 'reports':
        return (
          <ReportsView
            timeEntries={timeEntries}
            projects={projects}
            teamMembers={teamMembers}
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
            webhooks={webhooks}
            setWebhooks={setWebhooks}
          />
        );
      case 'team':
        return (
          <TeamView
            teamMembers={teamMembers}
            addTeamMember={addTeamMember}
            deleteTeamMember={deleteTeamMember}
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
        userPlan={userPlan}
        togglePlanMode={togglePlanMode}
        workspaceConfig={workspaceConfig}
        teamMembers={teamMembers}
      />
      <main className="main-content">
        <div className="scrollable-area">
          {renderView()}
        </div>
      </main>
    </div>
  );
}

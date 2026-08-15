import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5001;
const DB_FILE = path.join(__dirname, 'db.json');

app.use(cors());
app.use(express.json());

// Helper to read database
function readDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      // Default fallback
      const initialData = {
        entries: [],
        projects: [],
        tags: [],
        clients: [],
        tasks: [],
        teamMembers: [
          { id: 'master_wayne_owner', name: 'Master Wayne', email: 'wayne@trakr.app', role: 'Owner' },
          { id: 'm1_alex', name: 'Alex Smith', email: 'alex@trakr.app', role: 'Member' }
        ],
        workspaceConfig: { name: "Wayne's Workspace", currency: '$', defaultRate: 0, weeklyTarget: 40 },
        starredEntries: []
      };
      fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
      return initialData;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading database file:', err);
    return {};
  }
}

// Helper to write database
function writeDB(data) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
    return true;
  } catch (err) {
    console.error('Error writing database file:', err);
    return false;
  }
}

// Dispatch webhook notifications in the background
function dispatchWebhook(event, payload) {
  const db = readDB();
  const activeHooks = (db.webhooks || []).filter(w => w.event === '*' || w.event === event);
  
  if (activeHooks.length === 0) return;
  
  console.log(`[Webhook Dispatcher] Triggered event "${event}". Dispatching to ${activeHooks.length} active webhook(s).`);
  
  activeHooks.forEach(hook => {
    fetch(hook.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: event,
        timestamp: new Date().toISOString(),
        data: payload
      })
    })
    .then(res => {
      console.log(`[Webhook Dispatcher] Dispatched successfully to ${hook.url} (status: ${res.status})`);
    })
    .catch(err => {
      console.error(`[Webhook Dispatcher] Failed to dispatch to ${hook.url}:`, err.message);
    });
  });
}

// ----------------------------------------------------
// STANDARD TOGGL TRACK API v9 COMPATIBLE ROUTING PATHS
// ----------------------------------------------------

// 1. GET USER / ME PROFILE (Returns full pre-populated database details for offline sync load)
app.get('/api/v9/me', (req, res) => {
  const db = readDB();
  res.json({
    user: db.teamMembers?.find(m => m.role === 'Owner') || { id: 'master_wayne_owner', name: 'Master Wayne', email: 'wayne@trakr.app', role: 'Owner' },
    workspace: db.workspaceConfig,
    fullDB: db // Injected backup payload for instant offline sync load
  });
});

// 2. GET TIME ENTRIES
app.get('/api/v9/me/time_entries', (req, res) => {
  const db = readDB();
  res.json(db.entries || []);
});

// 3. CREATE TIME ENTRY
app.post('/api/v9/workspaces/:workspace_id/time_entries', (req, res) => {
  const db = readDB();
  const newEntry = {
    id: req.body.id || 'time_' + Math.random().toString(36).substr(2, 9),
    description: req.body.description || '',
    projectId: req.body.projectId || '',
    taskId: req.body.taskId || '',
    tags: req.body.tags || [],
    billable: req.body.billable || false,
    startTime: req.body.startTime || new Date().toISOString(),
    endTime: req.body.endTime || new Date().toISOString(),
    duration: req.body.duration || 0,
    userId: req.body.userId || 'master_wayne_owner',
    notes: req.body.notes || ''
  };
  
  db.entries = [newEntry, ...(db.entries || [])];
  writeDB(db);
  dispatchWebhook('time_entry.started', newEntry);
  res.status(201).json(newEntry);
});

// 4. UPDATE TIME ENTRY
app.put('/api/v9/workspaces/:workspace_id/time_entries/:time_entry_id', (req, res) => {
  const db = readDB();
  const entryId = req.params.time_entry_id;
  
  let updatedEntry = null;
  db.entries = (db.entries || []).map(entry => {
    if (entry.id === entryId) {
      updatedEntry = { ...entry, ...req.body };
      return updatedEntry;
    }
    return entry;
  });
  
  if (updatedEntry) {
    writeDB(db);
    dispatchWebhook('time_entry.updated', updatedEntry);
    if (req.body.endTime || (req.body.duration && req.body.duration > 0)) {
      dispatchWebhook('time_entry.stopped', updatedEntry);
    }
    res.json(updatedEntry);
  } else {
    res.status(404).json({ error: 'Time entry not found' });
  }
});

// 5. DELETE TIME ENTRY
app.delete('/api/v9/workspaces/:workspace_id/time_entries/:time_entry_id', (req, res) => {
  const db = readDB();
  const entryId = req.params.time_entry_id;
  
  const exists = db.entries?.some(e => e.id === entryId);
  if (exists) {
    db.entries = db.entries.filter(e => e.id !== entryId);
    writeDB(db);
    dispatchWebhook('time_entry.deleted', { id: entryId });
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Time entry not found' });
  }
});

// 6. CREATE PROJECT
app.post('/api/v9/workspaces/:workspace_id/projects', (req, res) => {
  const db = readDB();
  const newProj = {
    id: req.body.id || 'proj_' + Math.random().toString(36).substr(2, 9),
    name: req.body.name,
    color: req.body.color || '#e57cd8',
    rate: req.body.rate || 0,
    clientId: req.body.clientId || ''
  };
  
  db.projects = [...(db.projects || []), newProj];
  writeDB(db);
  res.status(201).json(newProj);
});

// 7. DELETE PROJECT
app.delete('/api/v9/workspaces/:workspace_id/projects/:project_id', (req, res) => {
  const db = readDB();
  const projId = req.params.project_id;
  
  db.projects = (db.projects || []).filter(p => p.id !== projId);
  db.tasks = (db.tasks || []).filter(t => t.projectId !== projId);
  db.entries = (db.entries || []).map(entry => {
    if (entry.projectId === projId) {
      return { ...entry, projectId: '', taskId: '' };
    }
    return entry;
  });
  
  writeDB(db);
  res.json({ success: true });
});

// 8. CREATE CLIENT
app.post('/api/v9/workspaces/:workspace_id/clients', (req, res) => {
  const db = readDB();
  const newClient = {
    id: req.body.id || 'client_' + Math.random().toString(36).substr(2, 9),
    name: req.body.name,
    email: req.body.email || '',
    address: req.body.address || ''
  };
  
  db.clients = [...(db.clients || []), newClient];
  writeDB(db);
  res.status(201).json(newClient);
});

// 9. DELETE CLIENT
app.delete('/api/v9/workspaces/:workspace_id/clients/:client_id', (req, res) => {
  const db = readDB();
  const clientId = req.params.client_id;
  
  db.clients = (db.clients || []).filter(c => c.id !== clientId);
  db.projects = (db.projects || []).map(p => {
    if (p.clientId === clientId) {
      return { ...p, clientId: '' };
    }
    return p;
  });
  
  writeDB(db);
  res.json({ success: true });
});

// 10. CREATE SUB-TASK
app.post('/api/v9/workspaces/:workspace_id/tasks', (req, res) => {
  const db = readDB();
  const newTask = {
    id: req.body.id || 'task_' + Math.random().toString(36).substr(2, 9),
    name: req.body.name,
    projectId: req.body.projectId
  };
  
  db.tasks = [...(db.tasks || []), newTask];
  writeDB(db);
  res.status(201).json(newTask);
});

// 11. DELETE SUB-TASK
app.delete('/api/v9/workspaces/:workspace_id/tasks/:task_id', (req, res) => {
  const db = readDB();
  const taskId = req.params.task_id;
  
  db.tasks = (db.tasks || []).filter(t => t.id !== taskId);
  db.entries = (db.entries || []).map(entry => {
    if (entry.taskId === taskId) {
      return { ...entry, taskId: '' };
    }
    return entry;
  });
  
  writeDB(db);
  res.json({ success: true });
});

// 12. CREATE TAG
app.post('/api/v9/workspaces/:workspace_id/tags', (req, res) => {
  const db = readDB();
  const newTag = {
    id: req.body.id || 'tag_' + Math.random().toString(36).substr(2, 9),
    name: req.body.name
  };
  
  db.tags = [...(db.tags || []), newTag];
  writeDB(db);
  res.status(201).json(newTag);
});

// 13. DELETE TAG
app.delete('/api/v9/workspaces/:workspace_id/tags/:tag_id', (req, res) => {
  const db = readDB();
  const tagId = req.params.tag_id;
  const tagToDelete = db.tags?.find(t => t.id === tagId);
  
  if (tagToDelete) {
    db.tags = db.tags.filter(t => t.id !== tagId);
    db.entries = (db.entries || []).map(entry => {
      if (entry.tags && entry.tags.includes(tagToDelete.name)) {
        return {
          ...entry,
          tags: entry.tags.filter(t => t !== tagToDelete.name)
        };
      }
      return entry;
    });
    writeDB(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Tag not found' });
  }
});

// 14. CREATE TEAM MEMBER
app.post('/api/v9/workspaces/:workspace_id/team', (req, res) => {
  const db = readDB();
  const newMember = {
    id: req.body.id || 'member_' + Math.random().toString(36).substr(2, 9),
    name: req.body.name,
    email: req.body.email,
    role: req.body.role || 'Member'
  };
  
  db.teamMembers = [...(db.teamMembers || []), newMember];
  writeDB(db);
  res.status(201).json(newMember);
});

// 15. DELETE TEAM MEMBER
app.delete('/api/v9/workspaces/:workspace_id/team/:member_id', (req, res) => {
  const db = readDB();
  const memberId = req.params.member_id;
  
  db.teamMembers = (db.teamMembers || []).filter(m => m.id !== memberId);
  db.entries = (db.entries || []).map(entry => {
    if (entry.userId === memberId) {
      return { ...entry, userId: 'master_wayne_owner' };
    }
    return entry;
  });
  
  writeDB(db);
  res.json({ success: true });
});

// 16. PUT WORKSPACE SETTINGS
app.put('/api/v9/workspaces/:workspace_id', (req, res) => {
  const db = readDB();
  db.workspaceConfig = { ...db.workspaceConfig, ...req.body };
  writeDB(db);
  res.json(db.workspaceConfig);
});

// 17. GET WORKSPACE USERS (Toggl API v9 alias)
app.get('/api/v9/workspaces/:workspace_id/workspace_users', (req, res) => {
  const db = readDB();
  res.json(db.teamMembers || []);
});

// 18. POST WORKSPACE USERS (Toggl API v9 alias)
app.post('/api/v9/workspaces/:workspace_id/workspace_users', (req, res) => {
  const db = readDB();
  const newMember = {
    id: req.body.id || 'member_' + Math.random().toString(36).substr(2, 9),
    name: req.body.name,
    email: req.body.email,
    role: req.body.role || 'Member'
  };
  db.teamMembers = [...(db.teamMembers || []), newMember];
  writeDB(db);
  res.status(201).json(newMember);
});

// 19. DELETE WORKSPACE USER (Toggl API v9 alias)
app.delete('/api/v9/workspaces/:workspace_id/workspace_users/:member_id', (req, res) => {
  const db = readDB();
  const memberId = req.params.member_id;
  db.teamMembers = (db.teamMembers || []).filter(m => m.id !== memberId);
  db.entries = (db.entries || []).map(entry => {
    if (entry.userId === memberId) {
      return { ...entry, userId: 'master_wayne_owner' };
    }
    return entry;
  });
  writeDB(db);
  res.json({ success: true });
});

// 20. GET WEBHOOKS
app.get('/api/v9/workspaces/:workspace_id/webhooks', (req, res) => {
  const db = readDB();
  res.json(db.webhooks || []);
});

// 21. CREATE WEBHOOK
app.post('/api/v9/workspaces/:workspace_id/webhooks', (req, res) => {
  const db = readDB();
  const newWebhook = {
    id: 'webhook_' + Math.random().toString(36).substr(2, 9),
    url: req.body.url,
    event: req.body.event || '*'
  };
  if (!newWebhook.url) {
    return res.status(400).json({ error: 'URL is required' });
  }
  db.webhooks = [...(db.webhooks || []), newWebhook];
  writeDB(db);
  res.status(201).json(newWebhook);
});

// 22. DELETE WEBHOOK
app.delete('/api/v9/workspaces/:workspace_id/webhooks/:webhook_id', (req, res) => {
  const db = readDB();
  const hookId = req.params.webhook_id;
  const exists = db.webhooks?.some(w => w.id === hookId);
  if (exists) {
    db.webhooks = db.webhooks.filter(w => w.id !== hookId);
    writeDB(db);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Webhook not found' });
  }
});

// ----------------------------------------------------
// HYBRID BACKUP AND BULK SYNC ENDPOINTS
// ----------------------------------------------------

app.get('/api/v9/db', (req, res) => {
  const db = readDB();
  res.json(db);
});

app.post('/api/v9/db', (req, res) => {
  const success = writeDB(req.body);
  if (success) {
    res.json({ success: true });
  } else {
    res.status(500).json({ error: 'Failed to write database file' });
  }
});

// Start Server listener
app.listen(PORT, () => {
  console.log(`trakr. REST API server listening at http://localhost:${PORT}`);
});

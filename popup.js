// LeadSmart Pro - Main Functionality with Enhanced Features
// ============================================

let leads = [];
let settings = {
  useAI: false,
  openaiApiKey: '',
  autoSave: false,
  notifications: true
};
let currentEditingLeadId = null;

// ============================================
// INITIALIZATION
// ============================================

document.addEventListener('DOMContentLoaded', function() {
  loadSettings();
  loadLeads();
  setupEventListeners();
  updateDashboard();
});

// ============================================
// EVENT LISTENERS
// ============================================

function setupEventListeners() {
  // Save buttons
  document.getElementById('saveUrlBtn').addEventListener('click', saveManualURL);
  document.getElementById('saveCurrentTabBtn').addEventListener('click', saveCurrentTab);
  
  // URL input enter key
  document.getElementById('urlInput').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') saveManualURL();
  });
  
  // Action buttons
  document.getElementById('exportBtn').addEventListener('click', exportToCSV);
  document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFile').click());
  document.getElementById('importFile').addEventListener('change', importFromCSV);
  document.getElementById('clearAllBtn').addEventListener('click', clearAllLeads);
  
  // Search and filter
  document.getElementById('searchInput').addEventListener('input', filterLeads);
  document.getElementById('categoryFilter').addEventListener('change', filterLeads);
  document.getElementById('priorityFilter').addEventListener('change', filterLeads);
  
  // Settings modal
  document.getElementById('settingsBtn').addEventListener('click', openSettings);
  document.getElementById('closeSettings').addEventListener('click', closeSettings);
  document.getElementById('saveSettings').addEventListener('click', saveSettings);
  document.getElementById('useAI').addEventListener('change', toggleAISettings);
  
  // Note modal
  document.getElementById('closeNote').addEventListener('click', closeNoteModal);
  document.getElementById('saveNote').addEventListener('click', saveNoteAndTags);
}

// ============================================
// SETTINGS MANAGEMENT
// ============================================

function loadSettings() {
  const stored = localStorage.getItem('leadsmart_settings');
  if (stored) {
    settings = JSON.parse(stored);
  }
}

function saveSettings() {
  const useAI = document.getElementById('useAI').checked;
  const apiKey = document.getElementById('apiKeyInput').value.trim();
  const notifications = document.getElementById('showNotifications').checked;
  
  settings = {
    useAI: useAI,
    openaiApiKey: apiKey,
    notifications: notifications
  };
  
  localStorage.setItem('leadsmart_settings', JSON.stringify(settings));
  closeSettings();
  alert('Settings saved successfully!');
}

function openSettings() {
  document.getElementById('useAI').checked = settings.useAI;
  document.getElementById('apiKeyInput').value = settings.openaiApiKey;
  document.getElementById('showNotifications').checked = settings.notifications;
  document.getElementById('apiKeySection').style.display = settings.useAI ? 'block' : 'none';
  document.getElementById('settingsModal').classList.add('active');
}

function closeSettings() {
  document.getElementById('settingsModal').classList.remove('active');
}

function toggleAISettings(e) {
  document.getElementById('apiKeySection').style.display = e.target.checked ? 'block' : 'none';
}

// ============================================
// LEAD MANAGEMENT
// ============================================

function loadLeads() {
  const stored = localStorage.getItem('leadsmart_leads');
  leads = stored ? JSON.parse(stored) : [];
  renderLeads();
  updateDashboard();
}

function saveLeadsToStorage() {
  localStorage.setItem('leadsmart_leads', JSON.stringify(leads));
  updateDashboard();
}

async function saveManualURL() {
  const urlInput = document.getElementById('urlInput');
  const url = urlInput.value.trim();

  if (!url) {
    alert('Please enter a URL!');
    return;
  }

  if (!isValidURL(url)) {
    alert('Please enter a valid URL (e.g., https://example.com)');
    return;
  }

  if (leads.some(lead => lead.url === url)) {
    alert('This URL is already saved!');
    return;
  }

  await createLead(url);
  urlInput.value = '';
}

async function saveCurrentTab() {
  chrome.tabs.query({ active: true, currentWindow: true }, async function(tabs) {
    const currentTab = tabs[0];
    const url = currentTab.url;

    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      alert('Cannot save this type of page!');
      return;
    }

    if (leads.some(lead => lead.url === url)) {
      alert('This URL is already saved!');
      return;
    }

    await createLead(url);
  });
}

async function createLead(url) {
  // Show loading indicator
  const loadingMsg = document.createElement('div');
  loadingMsg.textContent = 'Analyzing lead...';
  loadingMsg.style.cssText = 'position:fixed;top:10px;right:10px;background:#2196F3;color:white;padding:8px 16px;border-radius:4px;z-index:9999;';
  document.body.appendChild(loadingMsg);

  // Rule-based analysis
  const analysis = analyzeURL(url);
  
  // Create lead object
  const lead = {
    id: Date.now(),
    url: analysis.url,
    summary: analysis.summary,
    category: analysis.category,
    score: analysis.score,
    priority: analysis.priority,
    suggestions: analysis.suggestions,
    dateAdded: new Date().toISOString(),
    notes: '',
    tags: [],
    aiEnhanced: false,
    aiSummary: '',
    followUpAction: getDefaultFollowUpAction(analysis.category, analysis.priority)
  };

  // Enhance with OpenAI if enabled
  if (settings.useAI && settings.openaiApiKey) {
    try {
      const enhanced = await enhanceWithOpenAI(lead, settings.openaiApiKey);
      Object.assign(lead, enhanced);
      loadingMsg.textContent = 'Enhanced with AI ✨';
    } catch (error) {
      console.error('AI enhancement failed:', error);
      loadingMsg.textContent = 'Analysis complete (AI unavailable)';
    }
  } else {
    loadingMsg.textContent = 'Analysis complete';
  }

  leads.unshift(lead);
  saveLeadsToStorage();
  renderLeads();

  // Show notification for high priority
  if (settings.notifications && lead.priority === 'high') {
    setTimeout(() => {
      alert(`🔥 High Priority Lead Added!\n${lead.category}: Score ${lead.score}/10`);
    }, 500);
  }

  setTimeout(() => loadingMsg.remove(), 2000);
}

function getDefaultFollowUpAction(category, priority) {
  const actions = {
    'Potential Client': {
      high: 'Schedule discovery call immediately',
      medium: 'Send introduction email',
      low: 'Add to quarterly outreach'
    },
    'Tech/SaaS Partner': {
      high: 'Propose partnership meeting',
      medium: 'Research partnership programs',
      low: 'Monitor for opportunities'
    },
    'Job Portal': {
      high: 'Contact recruitment team',
      medium: 'Submit partnership inquiry',
      low: 'Save for future recruitment'
    },
    'E-Commerce': {
      high: 'Reach out to vendor team',
      medium: 'Research marketplace',
      low: 'Track for campaigns'
    },
    'B2B Service': {
      high: 'Request enterprise demo',
      medium: 'Send business inquiry',
      low: 'Add to provider database'
    }
  };

  return actions[category]?.[priority] || 'Follow up within 48 hours';
}

// ============================================
// LEAD RENDERING
// ============================================

function renderLeads(filteredLeads = null) {
  const leadList = document.getElementById('leadList');
  const leadsToRender = filteredLeads || leads;
  
  leadList.innerHTML = '';

  if (leadsToRender.length === 0) {
    leadList.innerHTML = '<div class="empty-state">No leads found. Add your first lead!</div>';
    return;
  }

  leadsToRender.forEach(lead => {
    const leadItem = createLeadElement(lead);
    leadList.appendChild(leadItem);
  });
}

function createLeadElement(lead) {
  const div = document.createElement('div');
  div.className = `lead-item ${lead.priority}-priority`;
  
  const displayURL = lead.url.length > 60 ? lead.url.substring(0, 60) + '...' : lead.url;
  const dateAdded = new Date(lead.dateAdded).toLocaleDateString();
  
  let scoreClass = 'score-low';
  if (lead.score >= 8) scoreClass = 'score-high';
  else if (lead.score >= 5) scoreClass = 'score-medium';

  let tagsHTML = '';
  if (lead.tags && lead.tags.length > 0) {
    tagsHTML = `<div class="lead-tags">${lead.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}</div>`;
  }

  let notesHTML = '';
  if (lead.notes) {
    notesHTML = `<div class="lead-notes">📝 ${lead.notes}</div>`;
  }

  let aiSummaryHTML = '';
  if (lead.aiEnhanced && lead.aiSummary) {
    aiSummaryHTML = `<div class="ai-summary">🤖 AI Insight: ${lead.aiSummary}</div>`;
  }

  let followUpHTML = '';
  if (lead.followUpAction) {
    followUpHTML = `<div class="follow-up-action">${lead.followUpAction}</div>`;
  }

  div.innerHTML = `
    <div class="lead-header">
      <a href="${lead.url}" target="_blank" class="lead-url" title="${lead.url}">${displayURL}</a>
      <div class="lead-badges">
        <span class="lead-score ${scoreClass}">${lead.score}/10</span>
        ${lead.aiEnhanced ? '<span class="ai-badge">AI</span>' : ''}
      </div>
    </div>
    
    <div class="lead-category">📁 ${lead.category}</div>
    <div class="lead-summary">${lead.summary}</div>
    ${aiSummaryHTML}
    ${followUpHTML}
    ${tagsHTML}
    ${notesHTML}
    
    <div class="lead-footer">
      <span class="lead-date">Added: ${dateAdded}</span>
      <div class="lead-actions">
        <button class="btn-note" onclick="openNoteModal(${lead.id})">📝 Note</button>
        <button class="btn-delete" onclick="deleteLead(${lead.id})">Delete</button>
      </div>
    </div>
  `;

  return div;
}

// ============================================
// NOTES AND TAGS
// ============================================

function openNoteModal(leadId) {
  currentEditingLeadId = leadId;
  const lead = leads.find(l => l.id === leadId);
  
  if (lead) {
    document.getElementById('noteText').value = lead.notes || '';
    document.getElementById('tagInput').value = lead.tags ? lead.tags.join(', ') : '';
    document.getElementById('noteModal').classList.add('active');
  }
}

function closeNoteModal() {
  document.getElementById('noteModal').classList.remove('active');
  currentEditingLeadId = null;
}

function saveNoteAndTags() {
  if (!currentEditingLeadId) return;
  
  const lead = leads.find(l => l.id === currentEditingLeadId);
  if (lead) {
    lead.notes = document.getElementById('noteText').value.trim();
    const tagInput = document.getElementById('tagInput').value.trim();
    lead.tags = tagInput ? tagInput.split(',').map(t => t.trim()).filter(t => t) : [];
    
    saveLeadsToStorage();
    renderLeads();
    closeNoteModal();
  }
}

// ============================================
// DELETE OPERATIONS
// ============================================

window.deleteLead = function(leadId) {
  if (confirm('Delete this lead?')) {
    leads = leads.filter(lead => lead.id !== leadId);
    saveLeadsToStorage();
    renderLeads();
  }
};

function clearAllLeads() {
  if (leads.length === 0) {
    alert('No leads to clear!');
    return;
  }

  if (confirm(`Delete all ${leads.length} leads? This cannot be undone!`)) {
    leads = [];
    saveLeadsToStorage();
    renderLeads();
  }
}

// ============================================
// SEARCH AND FILTER
// ============================================

function filterLeads() {
  const searchTerm = document.getElementById('searchInput').value.toLowerCase();
  const categoryFilter = document.getElementById('categoryFilter').value;
  const priorityFilter = document.getElementById('priorityFilter').value;

  let filtered = leads;

  // Apply search
  if (searchTerm) {
    filtered = filtered.filter(lead => 
      lead.url.toLowerCase().includes(searchTerm) ||
      lead.category.toLowerCase().includes(searchTerm) ||
      lead.summary.toLowerCase().includes(searchTerm) ||
      (lead.notes && lead.notes.toLowerCase().includes(searchTerm)) ||
      (lead.tags && lead.tags.some(tag => tag.toLowerCase().includes(searchTerm)))
    );
  }

  // Apply category filter
  if (categoryFilter !== 'all') {
    filtered = filtered.filter(lead => lead.category === categoryFilter);
  }

  // Apply priority filter
  if (priorityFilter !== 'all') {
    filtered = filtered.filter(lead => lead.priority === priorityFilter);
  }

  renderLeads(filtered);
}

// ============================================
// DASHBOARD STATISTICS
// ============================================

function updateDashboard() {
  const total = leads.length;
  const today = new Date().toDateString();
  const todayCount = leads.filter(lead => new Date(lead.dateAdded).toDateString() === today).length;
  const highCount = leads.filter(lead => lead.priority === 'high').length;
  const mediumCount = leads.filter(lead => lead.priority === 'medium').length;
  const lowCount = leads.filter(lead => lead.priority === 'low').length;

  document.getElementById('totalLeads').textContent = total;
  document.getElementById('todayLeads').textContent = todayCount;
  document.getElementById('highPriorityCount').textContent = highCount;
  document.getElementById('mediumPriorityCount').textContent = mediumCount;
  document.getElementById('lowPriorityCount').textContent = lowCount;
}

// ============================================
// CSV EXPORT/IMPORT
// ============================================

function exportToCSV() {
  if (leads.length === 0) {
    alert('No leads to export!');
    return;
  }

  const csvData = leads.map(lead => ({
    URL: lead.url,
    Category: lead.category,
    Priority: lead.priority,
    Score: lead.score,
    Summary: lead.summary,
    'AI Summary': lead.aiSummary || '',
    'Follow-up Action': lead.followUpAction || '',
    Notes: lead.notes || '',
    Tags: lead.tags ? lead.tags.join('; ') : '',
    'Date Added': new Date(lead.dateAdded).toLocaleString()
  }));

  const csv = Papa.unparse(csvData);
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `leadsmart-export-${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function importFromCSV(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const csv = e.target.result;
      const parsed = Papa.parse(csv, { header: true });
      
      let importCount = 0;
      parsed.data.forEach(row => {
        if (row.URL && !leads.some(lead => lead.url === row.URL)) {
          const lead = {
            id: Date.now() + importCount,
            url: row.URL,
            category: row.Category || 'General Website',
            priority: row.Priority || 'medium',
            score: parseInt(row.Score) || 5,
            summary: row.Summary || '',
            aiSummary: row['AI Summary'] || '',
            followUpAction: row['Follow-up Action'] || '',
            notes: row.Notes || '',
            tags: row.Tags ? row.Tags.split(';').map(t => t.trim()) : [],
            dateAdded: row['Date Added'] ? new Date(row['Date Added']).toISOString() : new Date().toISOString(),
            aiEnhanced: !!row['AI Summary'],
            suggestions: []
          };
          leads.unshift(lead);
          importCount++;
        }
      });

      saveLeadsToStorage();
      renderLeads();
      alert(`Successfully imported ${importCount} leads!`);
      event.target.value = '';
    } catch (error) {
      alert('Error importing CSV file. Please check the format.');
      console.error(error);
    }
  };
  reader.readAsText(file);
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

function isValidURL(string) {
  try {
    new URL(string);
    return string.startsWith('http://') || string.startsWith('https://');
  } catch (_) {
    return false;
  }
}

// LeadSmart Pro - Background Service Worker
// Handles extension lifecycle and background tasks

// ============================================
// EXTENSION INSTALLATION
// ============================================

chrome.runtime.onInstalled.addListener(() => {
  console.log('LeadSmart Pro extension installed successfully!');
  
  // Initialize default settings
  chrome.storage.local.get(['settings'], (result) => {
    if (!result.settings) {
      chrome.storage.local.set({
        settings: {
          useAI: false,
          openaiApiKey: '',
          autoSave: false,
          notifications: true
        }
      });
    }
  });
});

// ============================================
// TAB UPDATE MONITORING
// ============================================

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url) {
    // Optional: Could implement auto-save or notifications here
    // For now, keeping it simple for user control
  }
});

// ============================================
// MESSAGE HANDLING
// ============================================

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  
  // Handle background URL analysis
  if (request.action === 'analyzeURL') {
    sendResponse({ success: true, message: 'Analysis queued' });
  }
  
  // Handle settings updates
  if (request.action === 'updateSettings') {
    chrome.storage.local.set({ settings: request.settings }, () => {
      sendResponse({ success: true });
    });
    return true; // Keep channel open for async response
  }
  
  // Handle export request
  if (request.action === 'exportData') {
    chrome.storage.local.get(['leadsmart_leads'], (result) => {
      sendResponse({ 
        success: true, 
        data: result.leadsmart_leads || [] 
      });
    });
    return true;
  }
  
  return true;
});

// ============================================
// CONTEXT MENU (Optional Future Feature)
// ============================================

// Uncomment to add right-click context menu
/*
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'saveAsLead',
    title: 'Save as Lead',
    contexts: ['page', 'link']
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'saveAsLead') {
    // Handle saving current page or link as lead
    const url = info.linkUrl || tab.url;
    // Send message to popup to save
  }
});
*/

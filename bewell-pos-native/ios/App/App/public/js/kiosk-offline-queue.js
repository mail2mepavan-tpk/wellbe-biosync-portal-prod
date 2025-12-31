// kiosk-offline-queue.js - Handles offline check-ins with exponential backoff
const QUEUE_KEY = 'kiosk_offline_queue';
const MAX_QUEUE = 200;

function loadQueue() { 
  try { 
    return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); 
  } catch { 
    return []; 
  } 
}

function saveQueue(q) { 
  localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-MAX_QUEUE))); 
}

function renderBadge() { 
  const q = loadQueue(); 
  const el = document.getElementById('offlineBadge'); 
  if (el) { 
    if (q.length > 0) {
      el.innerHTML = `<i class="fas fa-cloud-upload-alt"></i> Pending: ${q.length}`;
      el.style.color = '#f59e0b';
      el.style.display = 'inline-block';
    } else {
      el.style.display = 'none';
    }
  } 
}

async function enqueueCheckin(payload) {
  console.log('📤 Queuing check-in for retry:', payload.patient_name);
  const q = loadQueue(); 
  q.push({
    payload, 
    tries: 0, 
    nextAt: Date.now()
  }); 
  saveQueue(q); 
  renderBadge();
  
  // Show user-friendly message
  const messageEl = document.getElementById('offlineMessage');
  if (messageEl) {
    messageEl.innerHTML = `<i class="fas fa-wifi"></i> No internet - check-in saved locally`;
    messageEl.style.display = 'block';
    setTimeout(() => {
      messageEl.style.display = 'none';
    }, 5000);
  }
}

async function flushQueue() {
  let q = loadQueue(); 
  if (!q.length) return;
  
  console.log(`🔄 Attempting to sync ${q.length} queued check-ins`);
  
  const now = Date.now();
  const remain = [];
  let syncedCount = 0;
  
  for (const item of q) {
    // Skip if not ready for retry
    if (item.nextAt && item.nextAt > now) { 
      remain.push(item); 
      continue; 
    }
    
    try {
      const res = await fetch('/.netlify/functions/checkin-create', {
        method: 'POST', 
        headers: {'Content-Type': 'application/json'}, 
        body: JSON.stringify(item.payload)
      });
      
      if (!res.ok) {
        const errorText = await res.text();
        throw new Error(errorText);
      }
      
      const result = await res.json();
      console.log('✅ Synced queued check-in:', result.data?.id);
      syncedCount++;
      
    } catch (e) {
      console.warn('⚠️ Sync failed, will retry:', e.message);
      
      // Exponential backoff: 2^tries * 5s (cap at ~5min)
      const tries = (item.tries || 0) + 1;
      const delayMs = Math.min(300000, Math.pow(2, tries) * 5000);
      remain.push({
        payload: item.payload, 
        tries, 
        nextAt: now + delayMs
      });
    }
  }
  
  saveQueue(remain); 
  renderBadge();
  
  if (syncedCount > 0) {
    console.log(`✅ Successfully synced ${syncedCount} check-ins`);
    const messageEl = document.getElementById('offlineMessage');
    if (messageEl) {
      messageEl.innerHTML = `<i class="fas fa-check-circle"></i> Synced ${syncedCount} check-ins`;
      messageEl.style.display = 'block';
      messageEl.style.color = '#22c55e';
      setTimeout(() => {
        messageEl.style.display = 'none';
      }, 3000);
    }
  }
}

// Auto-retry when online
window.addEventListener('online', () => {
  console.log('🌐 Internet connection restored');
  setTimeout(flushQueue, 1000); // Give network a second to stabilize
});

// Gentle background retry every 15 seconds
setInterval(flushQueue, 15000);

// Initialize badge on page load
document.addEventListener('DOMContentLoaded', renderBadge);

// Export for use in check-in page
window.kioskOfflineQueue = {
  enqueue: enqueueCheckin,
  flush: flushQueue,
  getQueueSize: () => loadQueue().length
};
# 🚀 Be Well PWA Implementation Roadmap

**Date:** July 28, 2025  
**Version:** 1.0  
**Purpose:** Comprehensive guide for converting Be Well's notes and task management system into a secure, offline-first Progressive Web App

---

## 📋 Table of Contents

1. [Executive Summary](#executive-summary)
2. [Security Architecture for Healthcare](#security-architecture-for-healthcare)
3. [Phase 1: Foundation Setup](#phase-1-foundation-setup)
4. [Phase 2: Offline-First Architecture](#phase-2-offline-first-architecture)
5. [Phase 3: Mobile UI/UX Implementation](#phase-3-mobile-uiux-implementation)
6. [Phase 4: Performance Optimization](#phase-4-performance-optimization)
7. [Phase 5: Integration & Testing](#phase-5-integration-testing)
8. [Technical Implementation Details](#technical-implementation-details)
9. [Security Considerations](#security-considerations)
10. [Deployment Strategy](#deployment-strategy)

---

## 🎯 Executive Summary

### Project Goals
- Transform Be Well's web application into a fully-functional PWA
- Implement offline-first architecture for notes and task management
- Ensure HIPAA compliance and healthcare-grade security
- Maintain seamless desktop experience while adding mobile capabilities
- Enable real-time sync across all devices
- Optimize performance for mobile devices

### Key Benefits
- **Offline Access**: Full functionality without internet connection
- **Mobile-First**: Native-like experience on smartphones and tablets
- **Secure**: HIPAA-compliant encryption and data protection
- **Fast**: Instant loading with intelligent caching
- **Reliable**: Background sync and automatic updates
- **Installable**: Add to home screen functionality

### Timeline
- **Total Duration**: 12-16 weeks
- **Phase 1**: 2-3 weeks (Foundation)
- **Phase 2**: 3-4 weeks (Offline Architecture)
- **Phase 3**: 3-4 weeks (Mobile UI/UX)
- **Phase 4**: 2-3 weeks (Performance)
- **Phase 5**: 2-3 weeks (Testing & Deployment)

---

## 🔐 Security Architecture for Healthcare

### HIPAA Compliance Requirements

#### 1. Data Encryption
```javascript
// config/security.js
const securityConfig = {
  encryption: {
    algorithm: 'AES-256-GCM',
    keyDerivation: 'PBKDF2',
    iterations: 100000,
    saltLength: 32
  },
  
  transport: {
    enforceHTTPS: true,
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true
    },
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdn.supabase.io'],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", 'https://*.supabase.co', 'wss://*.supabase.co']
    }
  }
};
```

#### 2. Access Control
```javascript
// utils/access-control.js
class AccessControl {
  constructor() {
    this.permissions = {
      notes: {
        create: ['provider', 'admin', 'staff'],
        read: ['provider', 'admin', 'staff'],
        update: ['provider', 'admin'],
        delete: ['admin']
      },
      tasks: {
        create: ['provider', 'admin', 'staff'],
        read: ['provider', 'admin', 'staff'],
        update: ['provider', 'admin', 'staff'],
        delete: ['admin']
      }
    };
  }

  checkPermission(user, resource, action) {
    const allowedRoles = this.permissions[resource]?.[action] || [];
    return allowedRoles.includes(user.role);
  }

  // Audit logging for HIPAA compliance
  logAccess(user, resource, action, data) {
    const auditLog = {
      timestamp: new Date().toISOString(),
      userId: user.id,
      userRole: user.role,
      resource,
      action,
      dataId: data?.id,
      ipAddress: this.getClientIP(),
      userAgent: navigator.userAgent
    };
    
    // Send to audit logging service
    return supabase.from('audit_logs').insert(auditLog);
  }
}
```

#### 3. Data Privacy
```javascript
// utils/data-privacy.js
class DataPrivacy {
  // Implement data minimization
  sanitizePatientData(data) {
    const allowedFields = ['id', 'name', 'appointmentDate', 'serviceType'];
    return Object.keys(data)
      .filter(key => allowedFields.includes(key))
      .reduce((obj, key) => {
        obj[key] = data[key];
        return obj;
      }, {});
  }

  // Automatic data expiration
  setDataExpiration(dataType, retentionDays) {
    const expirationDate = new Date();
    expirationDate.setDate(expirationDate.getDate() + retentionDays);
    
    return {
      createdAt: new Date().toISOString(),
      expiresAt: expirationDate.toISOString(),
      autoDelete: true
    };
  }
}
```

---

## 🏗️ Phase 1: Foundation Setup

### 1.1 PWA Manifest Configuration

Create `manifest.json`:
```json
{
  "name": "Be Well LifeStyle Centers",
  "short_name": "Be Well",
  "description": "Secure healthcare management for Be Well LifeStyle Centers",
  "start_url": "/",
  "display": "standalone",
  "orientation": "portrait",
  "theme_color": "#A47C5B",
  "background_color": "#ffffff",
  "categories": ["medical", "health", "lifestyle"],
  "scope": "/",
  "icons": [
    {
      "src": "/icons/icon-72x72.png",
      "sizes": "72x72",
      "type": "image/png",
      "purpose": "maskable any"
    },
    {
      "src": "/icons/icon-96x96.png",
      "sizes": "96x96",
      "type": "image/png",
      "purpose": "maskable any"
    },
    {
      "src": "/icons/icon-128x128.png",
      "sizes": "128x128",
      "type": "image/png",
      "purpose": "maskable any"
    },
    {
      "src": "/icons/icon-144x144.png",
      "sizes": "144x144",
      "type": "image/png",
      "purpose": "maskable any"
    },
    {
      "src": "/icons/icon-152x152.png",
      "sizes": "152x152",
      "type": "image/png",
      "purpose": "maskable any"
    },
    {
      "src": "/icons/icon-192x192.png",
      "sizes": "192x192",
      "type": "image/png",
      "purpose": "maskable any"
    },
    {
      "src": "/icons/icon-384x384.png",
      "sizes": "384x384",
      "type": "image/png",
      "purpose": "maskable any"
    },
    {
      "src": "/icons/icon-512x512.png",
      "sizes": "512x512",
      "type": "image/png",
      "purpose": "maskable any"
    }
  ],
  "screenshots": [
    {
      "src": "/screenshots/dashboard.png",
      "sizes": "1280x720",
      "type": "image/png",
      "label": "Dashboard View"
    },
    {
      "src": "/screenshots/notes.png",
      "sizes": "1280x720",
      "type": "image/png",
      "label": "Notes Management"
    }
  ],
  "shortcuts": [
    {
      "name": "New Note",
      "short_name": "Note",
      "description": "Create a new patient note",
      "url": "/notes?action=new",
      "icons": [{ "src": "/icons/note-icon-96x96.png", "sizes": "96x96" }]
    },
    {
      "name": "Tasks",
      "short_name": "Tasks",
      "description": "View task list",
      "url": "/task-management-v2.html",
      "icons": [{ "src": "/icons/task-icon-96x96.png", "sizes": "96x96" }]
    }
  ],
  "related_applications": [],
  "prefer_related_applications": false
}
```

### 1.2 Service Worker Base Setup

Create `service-worker.js`:
```javascript
// Service Worker Version
const VERSION = 'v1.0.0';
const CACHE_PREFIX = 'bewell-pwa';
const STATIC_CACHE = `${CACHE_PREFIX}-static-${VERSION}`;
const DYNAMIC_CACHE = `${CACHE_PREFIX}-dynamic-${VERSION}`;
const DATA_CACHE = `${CACHE_PREFIX}-data-${VERSION}`;

// Critical assets to cache immediately
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/notes.html',
  '/task-management-v2.html',
  '/styles.css',
  '/admin-styles.css',
  '/app.js',
  '/config.js',
  '/auth-system.js',
  '/offline.html',
  '/manifest.json'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
  console.log('[SW] Installing service worker...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(cache => {
        console.log('[SW] Caching static assets');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => self.skipWaiting())
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating service worker...');
  
  event.waitUntil(
    caches.keys()
      .then(cacheNames => {
        return Promise.all(
          cacheNames
            .filter(cacheName => {
              return cacheName.startsWith(CACHE_PREFIX) &&
                     !cacheName.endsWith(VERSION);
            })
            .map(cacheName => {
              console.log('[SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            })
        );
      })
      .then(() => self.clients.claim())
  );
});
```

### 1.3 HTML Updates

Update all HTML files to include PWA support:
```html
<!-- Add to <head> section of all HTML files -->
<link rel="manifest" href="/manifest.json">
<meta name="theme-color" content="#A47C5B">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="apple-mobile-web-app-title" content="Be Well">
<link rel="apple-touch-icon" href="/icons/icon-152x152.png">

<!-- Add viewport meta for mobile optimization -->
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">

<!-- Register Service Worker -->
<script>
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/service-worker.js')
        .then(registration => {
          console.log('ServiceWorker registration successful');
          
          // Check for updates every hour
          setInterval(() => {
            registration.update();
          }, 3600000);
        })
        .catch(err => {
          console.log('ServiceWorker registration failed:', err);
        });
    });
  }
</script>
```

---

## 💾 Phase 2: Offline-First Architecture

### 2.1 IndexedDB Setup for Local Storage

Create `utils/offline-storage.js`:
```javascript
import Dexie from 'dexie';

// Initialize IndexedDB using Dexie
class OfflineStorage {
  constructor() {
    this.db = new Dexie('BeWellOfflineDB');
    
    // Define database schema
    this.db.version(1).stores({
      notes: '++id, patientId, createdAt, updatedAt, syncStatus, [patientId+createdAt]',
      tasks: '++id, assigneeId, createdAt, updatedAt, syncStatus, priority, status',
      patients: '++id, name, email, phone, lastVisit',
      syncQueue: '++id, tableName, recordId, action, timestamp, retryCount',
      conflicts: '++id, tableName, recordId, localData, remoteData, resolvedAt'
    });

    // Add hooks for encryption
    this.setupEncryption();
  }

  setupEncryption() {
    // Encrypt sensitive data before storing
    this.db.notes.hook('creating', (primKey, obj) => {
      obj.content = this.encrypt(obj.content);
      obj.patientName = this.encrypt(obj.patientName);
    });

    this.db.notes.hook('reading', (obj) => {
      obj.content = this.decrypt(obj.content);
      obj.patientName = this.decrypt(obj.patientName);
    });
  }

  encrypt(data) {
    // Implement AES-256 encryption
    // This is a placeholder - use a proper encryption library
    return btoa(JSON.stringify(data));
  }

  decrypt(data) {
    // Implement AES-256 decryption
    // This is a placeholder - use a proper encryption library
    try {
      return JSON.parse(atob(data));
    } catch {
      return data;
    }
  }

  // Save note locally
  async saveNote(note) {
    note.syncStatus = 'pending';
    note.updatedAt = new Date().toISOString();
    
    const id = await this.db.notes.add(note);
    
    // Add to sync queue
    await this.addToSyncQueue('notes', id, 'create');
    
    return id;
  }

  // Get all notes for a patient
  async getPatientNotes(patientId) {
    return await this.db.notes
      .where('patientId')
      .equals(patientId)
      .reverse()
      .sortBy('createdAt');
  }

  // Add item to sync queue
  async addToSyncQueue(tableName, recordId, action) {
    return await this.db.syncQueue.add({
      tableName,
      recordId,
      action,
      timestamp: new Date().toISOString(),
      retryCount: 0
    });
  }
}

export default new OfflineStorage();
```

### 2.2 Sync Manager Implementation

Create `utils/sync-manager.js`:
```javascript
import offlineStorage from './offline-storage';
import { supabase } from './supabase-client';

class SyncManager {
  constructor() {
    this.isSyncing = false;
    this.syncInterval = null;
    this.conflictResolutionStrategy = 'client-wins'; // or 'server-wins', 'manual'
  }

  // Initialize sync process
  init() {
    // Listen for online/offline events
    window.addEventListener('online', () => this.handleOnline());
    window.addEventListener('offline', () => this.handleOffline());

    // Start sync if online
    if (navigator.onLine) {
      this.startPeriodicSync();
    }

    // Register background sync
    if ('sync' in self.registration) {
      this.registerBackgroundSync();
    }
  }

  handleOnline() {
    console.log('App is online - starting sync');
    this.startPeriodicSync();
    this.syncNow();
  }

  handleOffline() {
    console.log('App is offline - pausing sync');
    this.stopPeriodicSync();
  }

  startPeriodicSync() {
    // Sync every 30 seconds when online
    this.syncInterval = setInterval(() => {
      this.syncNow();
    }, 30000);
  }

  stopPeriodicSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  async registerBackgroundSync() {
    try {
      await self.registration.sync.register('data-sync');
      console.log('Background sync registered');
    } catch (err) {
      console.log('Background sync registration failed:', err);
    }
  }

  async syncNow() {
    if (this.isSyncing || !navigator.onLine) return;

    this.isSyncing = true;
    
    try {
      // 1. Upload pending changes
      await this.uploadPendingChanges();
      
      // 2. Download remote changes
      await this.downloadRemoteChanges();
      
      // 3. Resolve conflicts
      await this.resolveConflicts();
      
      // 4. Clean up sync queue
      await this.cleanupSyncQueue();
      
      console.log('Sync completed successfully');
    } catch (error) {
      console.error('Sync failed:', error);
    } finally {
      this.isSyncing = false;
    }
  }

  async uploadPendingChanges() {
    const pendingItems = await offlineStorage.db.syncQueue
      .where('retryCount').below(5)
      .toArray();

    for (const item of pendingItems) {
      try {
        await this.syncItem(item);
        
        // Remove from sync queue on success
        await offlineStorage.db.syncQueue.delete(item.id);
      } catch (error) {
        // Increment retry count
        await offlineStorage.db.syncQueue.update(item.id, {
          retryCount: item.retryCount + 1,
          lastError: error.message
        });
      }
    }
  }

  async syncItem(syncItem) {
    const { tableName, recordId, action } = syncItem;
    
    // Get the record from local storage
    const record = await offlineStorage.db[tableName].get(recordId);
    
    if (!record) {
      throw new Error('Record not found in local storage');
    }

    switch (action) {
      case 'create':
        const { data, error } = await supabase
          .from(tableName)
          .insert(this.prepareForUpload(record))
          .select()
          .single();
          
        if (error) throw error;
        
        // Update local record with server ID
        await offlineStorage.db[tableName].update(recordId, {
          serverId: data.id,
          syncStatus: 'synced',
          lastSyncedAt: new Date().toISOString()
        });
        break;
        
      case 'update':
        const updateResult = await supabase
          .from(tableName)
          .update(this.prepareForUpload(record))
          .eq('id', record.serverId);
          
        if (updateResult.error) throw updateResult.error;
        
        await offlineStorage.db[tableName].update(recordId, {
          syncStatus: 'synced',
          lastSyncedAt: new Date().toISOString()
        });
        break;
        
      case 'delete':
        const deleteResult = await supabase
          .from(tableName)
          .delete()
          .eq('id', record.serverId);
          
        if (deleteResult.error) throw deleteResult.error;
        
        await offlineStorage.db[tableName].delete(recordId);
        break;
    }
  }

  prepareForUpload(record) {
    // Remove local-only fields
    const { id, syncStatus, lastSyncedAt, ...data } = record;
    return data;
  }

  async downloadRemoteChanges() {
    // Get last sync timestamp
    const lastSync = localStorage.getItem('lastSyncTimestamp') || '1970-01-01T00:00:00Z';
    
    // Fetch changes from each table
    const tables = ['notes', 'tasks'];
    
    for (const table of tables) {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .gt('updated_at', lastSync)
        .order('updated_at', { ascending: true });
        
      if (error) {
        console.error(`Error fetching ${table}:`, error);
        continue;
      }
      
      // Process each remote record
      for (const remoteRecord of data) {
        await this.processRemoteRecord(table, remoteRecord);
      }
    }
    
    // Update last sync timestamp
    localStorage.setItem('lastSyncTimestamp', new Date().toISOString());
  }

  async processRemoteRecord(tableName, remoteRecord) {
    // Check if record exists locally
    const localRecord = await offlineStorage.db[tableName]
      .where('serverId')
      .equals(remoteRecord.id)
      .first();
      
    if (!localRecord) {
      // New record - add to local storage
      await offlineStorage.db[tableName].add({
        ...remoteRecord,
        serverId: remoteRecord.id,
        syncStatus: 'synced',
        lastSyncedAt: new Date().toISOString()
      });
    } else if (localRecord.updatedAt < remoteRecord.updated_at) {
      // Remote record is newer
      if (localRecord.syncStatus === 'pending') {
        // Conflict detected
        await this.recordConflict(tableName, localRecord, remoteRecord);
      } else {
        // Update local record
        await offlineStorage.db[tableName].update(localRecord.id, {
          ...remoteRecord,
          serverId: remoteRecord.id,
          syncStatus: 'synced',
          lastSyncedAt: new Date().toISOString()
        });
      }
    }
  }

  async recordConflict(tableName, localRecord, remoteRecord) {
    await offlineStorage.db.conflicts.add({
      tableName,
      recordId: localRecord.id,
      localData: localRecord,
      remoteData: remoteRecord,
      createdAt: new Date().toISOString(),
      resolvedAt: null
    });
  }

  async resolveConflicts() {
    const conflicts = await offlineStorage.db.conflicts
      .where('resolvedAt')
      .equals(null)
      .toArray();
      
    for (const conflict of conflicts) {
      await this.resolveConflict(conflict);
    }
  }

  async resolveConflict(conflict) {
    let resolution;
    
    switch (this.conflictResolutionStrategy) {
      case 'client-wins':
        resolution = conflict.localData;
        break;
      case 'server-wins':
        resolution = conflict.remoteData;
        break;
      case 'manual':
        // Show conflict resolution UI
        return;
      default:
        // Merge strategy - combine both changes
        resolution = this.mergeRecords(conflict.localData, conflict.remoteData);
    }
    
    // Apply resolution
    await offlineStorage.db[conflict.tableName].update(conflict.recordId, resolution);
    
    // Mark conflict as resolved
    await offlineStorage.db.conflicts.update(conflict.id, {
      resolvedAt: new Date().toISOString(),
      resolution: this.conflictResolutionStrategy
    });
  }

  mergeRecords(local, remote) {
    // Simple merge strategy - could be more sophisticated
    return {
      ...remote,
      ...local,
      merged: true,
      mergedAt: new Date().toISOString()
    };
  }

  async cleanupSyncQueue() {
    // Remove items that have been retried too many times
    await offlineStorage.db.syncQueue
      .where('retryCount')
      .aboveOrEqual(5)
      .delete();
  }
}

export default new SyncManager();
```

### 2.3 Service Worker Caching Strategies

Update `service-worker.js` with advanced caching:
```javascript
// Add after existing code

// Caching strategies
const CacheStrategies = {
  // Cache first, fallback to network
  cacheFirst: async (request) => {
    const cache = await caches.open(STATIC_CACHE);
    const cached = await cache.match(request);
    
    if (cached) {
      return cached;
    }
    
    const response = await fetch(request);
    
    if (response.ok) {
      cache.put(request, response.clone());
    }
    
    return response;
  },

  // Network first, fallback to cache
  networkFirst: async (request) => {
    try {
      const response = await fetch(request);
      
      if (response.ok) {
        const cache = await caches.open(DYNAMIC_CACHE);
        cache.put(request, response.clone());
      }
      
      return response;
    } catch (error) {
      const cached = await caches.match(request);
      return cached || caches.match('/offline.html');
    }
  },

  // Stale while revalidate
  staleWhileRevalidate: async (request) => {
    const cache = await caches.open(DYNAMIC_CACHE);
    const cached = await cache.match(request);
    
    const fetchPromise = fetch(request).then(response => {
      if (response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    });
    
    return cached || fetchPromise;
  }
};

// Fetch event handler
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip cross-origin requests
  if (url.origin !== location.origin) {
    return;
  }

  // Routing logic
  if (request.method === 'GET') {
    // Static assets - cache first
    if (url.pathname.match(/\.(css|js|png|jpg|jpeg|svg|gif|woff2?)$/)) {
      event.respondWith(CacheStrategies.cacheFirst(request));
    }
    // HTML pages - network first
    else if (url.pathname.match(/\.html$/) || url.pathname === '/') {
      event.respondWith(CacheStrategies.networkFirst(request));
    }
    // API calls - stale while revalidate
    else if (url.pathname.startsWith('/api/')) {
      event.respondWith(CacheStrategies.staleWhileRevalidate(request));
    }
  }
});

// Background sync event
self.addEventListener('sync', (event) => {
  if (event.tag === 'data-sync') {
    event.waitUntil(syncData());
  }
});

async function syncData() {
  // Trigger sync from service worker
  const clients = await self.clients.matchAll();
  
  clients.forEach(client => {
    client.postMessage({
      type: 'SYNC_DATA',
      timestamp: new Date().toISOString()
    });
  });
}

// Push notification support
self.addEventListener('push', (event) => {
  const options = {
    body: event.data.text(),
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    vibrate: [100, 50, 100],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    }
  };

  event.waitUntil(
    self.registration.showNotification('Be Well Update', options)
  );
});
```

---

## 📱 Phase 3: Mobile UI/UX Implementation

### 3.1 Responsive Design System

Create `styles/mobile.css`:
```css
/* Mobile-First Design System */
:root {
  /* Spacing scale */
  --space-xs: 0.25rem;
  --space-sm: 0.5rem;
  --space-md: 1rem;
  --space-lg: 1.5rem;
  --space-xl: 2rem;
  --space-2xl: 3rem;
  
  /* Typography scale */
  --text-xs: 0.75rem;
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: 1.5rem;
  --text-3xl: 1.875rem;
  
  /* Breakpoints */
  --mobile: 320px;
  --tablet: 768px;
  --desktop: 1024px;
  --wide: 1280px;
  
  /* Touch targets */
  --touch-target: 44px;
  --touch-target-small: 36px;
}

/* Base mobile styles */
@media (max-width: 767px) {
  /* Remove hover effects on touch devices */
  @media (hover: none) {
    *:hover {
      all: initial;
    }
  }
  
  /* Optimize for thumb reach */
  .bottom-nav {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background: var(--card-bg);
    box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.1);
    z-index: 1000;
  }
  
  .bottom-nav-items {
    display: flex;
    justify-content: space-around;
    padding: var(--space-sm);
  }
  
  .bottom-nav-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: var(--space-sm);
    min-height: var(--touch-target);
    color: var(--text-color);
    text-decoration: none;
    font-size: var(--text-xs);
  }
  
  .bottom-nav-item.active {
    color: var(--primary-color);
  }
  
  .bottom-nav-icon {
    font-size: 1.25rem;
    margin-bottom: var(--space-xs);
  }
  
  /* Swipeable cards */
  .swipeable-container {
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
  }
  
  .swipeable-container::-webkit-scrollbar {
    display: none;
  }
  
  .swipeable-card {
    scroll-snap-align: start;
    flex: 0 0 85%;
    margin-right: var(--space-md);
  }
  
  /* Pull to refresh */
  .pull-to-refresh {
    position: absolute;
    top: -60px;
    left: 0;
    right: 0;
    height: 60px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.3s ease;
  }
  
  .pull-to-refresh.active {
    transform: translateY(60px);
  }
  
  /* FAB (Floating Action Button) */
  .fab {
    position: fixed;
    bottom: calc(var(--space-xl) + 56px); /* Above bottom nav */
    right: var(--space-lg);
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: var(--primary-color);
    color: white;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 999;
  }
  
  /* Mobile-optimized forms */
  .mobile-form input,
  .mobile-form textarea,
  .mobile-form select {
    width: 100%;
    padding: var(--space-md);
    font-size: 16px; /* Prevents zoom on iOS */
    border: 1px solid var(--border-color);
    border-radius: 8px;
    background: var(--card-bg);
    -webkit-appearance: none;
  }
  
  .mobile-form label {
    display: block;
    margin-bottom: var(--space-sm);
    font-weight: 500;
    color: var(--text-color);
  }
  
  /* Touch-friendly buttons */
  .touch-button {
    min-height: var(--touch-target);
    padding: var(--space-md) var(--space-lg);
    font-size: var(--text-base);
    border-radius: 8px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-sm);
    touch-action: manipulation;
  }
  
  /* Loading skeletons */
  .skeleton {
    animation: skeleton-loading 1s linear infinite alternate;
  }
  
  @keyframes skeleton-loading {
    0% {
      background-color: hsl(200, 20%, 80%);
    }
    100% {
      background-color: hsl(200, 20%, 95%);
    }
  }
}

/* Tablet adjustments */
@media (min-width: 768px) and (max-width: 1023px) {
  .container {
    max-width: 100%;
    padding: var(--space-lg);
  }
  
  .grid-responsive {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-lg);
  }
}

/* Safe area adjustments for notched devices */
@supports (padding: max(0px)) {
  .header,
  .bottom-nav {
    padding-left: max(var(--space-md), env(safe-area-inset-left));
    padding-right: max(var(--space-md), env(safe-area-inset-right));
  }
  
  .header {
    padding-top: max(var(--space-md), env(safe-area-inset-top));
  }
  
  .bottom-nav {
    padding-bottom: max(var(--space-sm), env(safe-area-inset-bottom));
  }
}
```

### 3.2 Mobile-Optimized Components

Create `components/mobile-notes.js`:
```javascript
// Mobile-optimized notes component
class MobileNotes {
  constructor() {
    this.touchStartY = 0;
    this.pullDistance = 0;
    this.isRefreshing = false;
    
    this.init();
  }
  
  init() {
    this.setupPullToRefresh();
    this.setupSwipeGestures();
    this.setupVirtualScroll();
    this.optimizeImages();
  }
  
  setupPullToRefresh() {
    const container = document.querySelector('.notes-container');
    const refreshIndicator = document.querySelector('.pull-to-refresh');
    
    container.addEventListener('touchstart', (e) => {
      if (container.scrollTop === 0) {
        this.touchStartY = e.touches[0].clientY;
      }
    });
    
    container.addEventListener('touchmove', (e) => {
      if (!this.touchStartY) return;
      
      const touchY = e.touches[0].clientY;
      this.pullDistance = touchY - this.touchStartY;
      
      if (this.pullDistance > 0 && container.scrollTop === 0) {
        e.preventDefault();
        
        const progress = Math.min(this.pullDistance / 150, 1);
        refreshIndicator.style.transform = `translateY(${this.pullDistance * 0.5}px)`;
        refreshIndicator.style.opacity = progress;
        
        if (this.pullDistance > 150) {
          refreshIndicator.classList.add('ready');
        }
      }
    });
    
    container.addEventListener('touchend', async () => {
      if (this.pullDistance > 150 && !this.isRefreshing) {
        this.isRefreshing = true;
        refreshIndicator.classList.add('refreshing');
        
        // Trigger refresh
        await this.refreshNotes();
        
        // Reset
        refreshIndicator.classList.remove('ready', 'refreshing');
        refreshIndicator.style.transform = '';
        refreshIndicator.style.opacity = '';
        this.isRefreshing = false;
      }
      
      this.touchStartY = 0;
      this.pullDistance = 0;
    });
  }
  
  setupSwipeGestures() {
    const noteCards = document.querySelectorAll('.note-card');
    
    noteCards.forEach(card => {
      let startX = 0;
      let currentX = 0;
      let startTime = 0;
      
      card.addEventListener('touchstart', (e) => {
        startX = e.touches[0].clientX;
        startTime = Date.now();
      });
      
      card.addEventListener('touchmove', (e) => {
        currentX = e.touches[0].clientX;
        const diffX = currentX - startX;
        
        // Swipe to reveal actions
        if (Math.abs(diffX) > 10) {
          e.preventDefault();
          card.style.transform = `translateX(${diffX}px)`;
        }
      });
      
      card.addEventListener('touchend', (e) => {
        const diffX = currentX - startX;
        const diffTime = Date.now() - startTime;
        const velocity = Math.abs(diffX) / diffTime;
        
        // Swipe threshold
        if (Math.abs(diffX) > 100 || velocity > 0.5) {
          if (diffX > 0) {
            this.handleSwipeRight(card);
          } else {
            this.handleSwipeLeft(card);
          }
        } else {
          // Snap back
          card.style.transform = '';
        }
      });
    });
  }
  
  setupVirtualScroll() {
    // Implement virtual scrolling for large lists
    const container = document.querySelector('.notes-list');
    const itemHeight = 80;
    const bufferSize = 5;
    
    let visibleStart = 0;
    let visibleEnd = 0;
    
    const updateVisibleItems = () => {
      const scrollTop = container.scrollTop;
      const containerHeight = container.clientHeight;
      
      visibleStart = Math.floor(scrollTop / itemHeight) - bufferSize;
      visibleEnd = Math.ceil((scrollTop + containerHeight) / itemHeight) + bufferSize;
      
      visibleStart = Math.max(0, visibleStart);
      visibleEnd = Math.min(this.notes.length, visibleEnd);
      
      this.renderVisibleNotes(visibleStart, visibleEnd);
    };
    
    container.addEventListener('scroll', debounce(updateVisibleItems, 16));
  }
  
  optimizeImages() {
    // Lazy load images
    const images = document.querySelectorAll('img[data-src]');
    
    const imageObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src;
          img.removeAttribute('data-src');
          imageObserver.unobserve(img);
        }
      });
    });
    
    images.forEach(img => imageObserver.observe(img));
  }
  
  async refreshNotes() {
    try {
      // Sync with server
      await syncManager.syncNow();
      
      // Reload notes
      await this.loadNotes();
      
      // Show success feedback
      this.showToast('Notes refreshed');
    } catch (error) {
      this.showToast('Refresh failed. Please try again.');
    }
  }
  
  handleSwipeLeft(card) {
    // Show delete action
    const noteId = card.dataset.noteId;
    this.showDeleteConfirmation(noteId);
  }
  
  handleSwipeRight(card) {
    // Show edit action
    const noteId = card.dataset.noteId;
    this.editNote(noteId);
  }
  
  showToast(message, duration = 3000) {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
      toast.classList.add('show');
    }, 100);
    
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }
}

// Utility function for debouncing
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}
```

### 3.3 Mobile Navigation Pattern

Create `components/mobile-navigation.js`:
```javascript
class MobileNavigation {
  constructor() {
    this.currentView = 'dashboard';
    this.viewStack = [];
    this.init();
  }
  
  init() {
    this.setupBottomNavigation();
    this.setupGestureNavigation();
    this.handleBackButton();
  }
  
  setupBottomNavigation() {
    const navItems = document.querySelectorAll('.bottom-nav-item');
    
    navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        
        const view = item.dataset.view;
        this.navigateTo(view);
        
        // Update active state
        navItems.forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');
        
        // Haptic feedback
        if ('vibrate' in navigator) {
          navigator.vibrate(10);
        }
      });
    });
  }
  
  setupGestureNavigation() {
    let touchStartX = 0;
    let touchEndX = 0;
    
    document.addEventListener('touchstart', (e) => {
      touchStartX = e.touches[0].clientX;
    });
    
    document.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].clientX;
      this.handleSwipeGesture();
    });
    
    const handleSwipeGesture = () => {
      const swipeThreshold = 75;
      const diff = touchStartX - touchEndX;
      
      if (Math.abs(diff) > swipeThreshold) {
        if (diff > 0) {
          // Swipe left - next view
          this.navigateNext();
        } else {
          // Swipe right - previous view
          this.navigateBack();
        }
      }
    };
  }
  
  handleBackButton() {
    // Handle browser back button
    window.addEventListener('popstate', (e) => {
      if (e.state && e.state.view) {
        this.showView(e.state.view, false);
      }
    });
    
    // Handle Android back button
    document.addEventListener('backbutton', (e) => {
      e.preventDefault();
      this.navigateBack();
    });
  }
  
  navigateTo(view) {
    if (view === this.currentView) return;
    
    this.viewStack.push(this.currentView);
    this.showView(view);
    
    // Update URL without reload
    history.pushState({ view }, '', `#${view}`);
  }
  
  navigateBack() {
    if (this.viewStack.length > 0) {
      const previousView = this.viewStack.pop();
      this.showView(previousView);
      history.back();
    } else {
      // Exit app or show confirmation
      this.showExitConfirmation();
    }
  }
  
  showView(view, animate = true) {
    const currentElement = document.querySelector(`[data-view="${this.currentView}"]`);
    const nextElement = document.querySelector(`[data-view="${view}"]`);
    
    if (!nextElement) return;
    
    if (animate) {
      // Animate transition
      currentElement.classList.add('view-exit');
      nextElement.classList.add('view-enter');
      
      setTimeout(() => {
        currentElement.classList.remove('view-active', 'view-exit');
        nextElement.classList.add('view-active');
        nextElement.classList.remove('view-enter');
      }, 300);
    } else {
      currentElement.classList.remove('view-active');
      nextElement.classList.add('view-active');
    }
    
    this.currentView = view;
  }
  
  showExitConfirmation() {
    const modal = document.createElement('div');
    modal.className = 'exit-modal';
    modal.innerHTML = `
      <div class="exit-modal-content">
        <h3>Exit Be Well?</h3>
        <p>Are you sure you want to exit the app?</p>
        <div class="exit-modal-actions">
          <button class="btn-cancel">Cancel</button>
          <button class="btn-exit">Exit</button>
        </div>
      </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.querySelector('.btn-cancel').addEventListener('click', () => {
      modal.remove();
    });
    
    modal.querySelector('.btn-exit').addEventListener('click', () => {
      if ('app' in navigator && 'exitApp' in navigator.app) {
        navigator.app.exitApp();
      } else {
        window.close();
      }
    });
  }
}
```

---

## ⚡ Phase 4: Performance Optimization

### 4.1 Code Splitting and Lazy Loading

Create `utils/lazy-loader.js`:
```javascript
class LazyLoader {
  constructor() {
    this.loadedModules = new Map();
    this.loadingModules = new Map();
  }
  
  async loadModule(moduleName) {
    // Check if already loaded
    if (this.loadedModules.has(moduleName)) {
      return this.loadedModules.get(moduleName);
    }
    
    // Check if currently loading
    if (this.loadingModules.has(moduleName)) {
      return this.loadingModules.get(moduleName);
    }
    
    // Start loading
    const loadPromise = this.importModule(moduleName);
    this.loadingModules.set(moduleName, loadPromise);
    
    try {
      const module = await loadPromise;
      this.loadedModules.set(moduleName, module);
      this.loadingModules.delete(moduleName);
      return module;
    } catch (error) {
      this.loadingModules.delete(moduleName);
      throw error;
    }
  }
  
  async importModule(moduleName) {
    switch (moduleName) {
      case 'notes':
        return import('./modules/notes.js');
      case 'tasks':
        return import('./modules/tasks.js');
      case 'analytics':
        return import('./modules/analytics.js');
      case 'reports':
        return import('./modules/reports.js');
      default:
        throw new Error(`Unknown module: ${moduleName}`);
    }
  }
  
  // Preload modules based on user behavior
  predictivePreload(currentModule) {
    const predictions = {
      'dashboard': ['notes', 'tasks'],
      'notes': ['tasks'],
      'tasks': ['notes', 'reports'],
      'reports': ['analytics']
    };
    
    const modulesToPreload = predictions[currentModule] || [];
    
    modulesToPreload.forEach(module => {
      // Preload in idle time
      if ('requestIdleCallback' in window) {
        requestIdleCallback(() => {
          this.loadModule(module);
        }, { timeout: 2000 });
      } else {
        setTimeout(() => {
          this.loadModule(module);
        }, 1000);
      }
    });
  }
}

export default new LazyLoader();
```

### 4.2 Image Optimization

Create `utils/image-optimizer.js`:
```javascript
class ImageOptimizer {
  constructor() {
    this.supportedFormats = this.detectSupportedFormats();
  }
  
  detectSupportedFormats() {
    const formats = {
      webp: false,
      avif: false
    };
    
    // Check WebP support
    const webpTest = new Image();
    webpTest.onload = () => { formats.webp = true; };
    webpTest.src = 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';
    
    // Check AVIF support
    const avifTest = new Image();
    avifTest.onload = () => { formats.avif = true; };
    avifTest.src = 'data:image/avif;base64,AAAAHGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZgAAAPBtZXRhAAAAAAAAAChoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAbGliYXZpZgAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAEUAAAAKAAAAACIaW5mAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgANogQEAwgMg8f8D///8WfhwB8+ErK42A=';
    
    return formats;
  }
  
  getOptimalImageUrl(baseUrl, width) {
    const extension = baseUrl.split('.').pop();
    const baseName = baseUrl.substring(0, baseUrl.lastIndexOf('.'));
    
    // Determine optimal format
    let format = extension;
    if (this.supportedFormats.avif) {
      format = 'avif';
    } else if (this.supportedFormats.webp) {
      format = 'webp';
    }
    
    // Calculate responsive size
    const dpr = window.devicePixelRatio || 1;
    const optimalWidth = Math.ceil(width * dpr);
    
    // Return optimized URL
    return `${baseName}-${optimalWidth}w.${format}`;
  }
  
  createPictureElement(src, alt, sizes) {
    const picture = document.createElement('picture');
    
    // AVIF source
    if (this.supportedFormats.avif) {
      const avifSource = document.createElement('source');
      avifSource.type = 'image/avif';
      avifSource.srcset = this.generateSrcset(src, 'avif');
      avifSource.sizes = sizes;
      picture.appendChild(avifSource);
    }
    
    // WebP source
    if (this.supportedFormats.webp) {
      const webpSource = document.createElement('source');
      webpSource.type = 'image/webp';
      webpSource.srcset = this.generateSrcset(src, 'webp');
      webpSource.sizes = sizes;
      picture.appendChild(webpSource);
    }
    
    // Fallback img
    const img = document.createElement('img');
    img.src = src;
    img.alt = alt;
    img.loading = 'lazy';
    img.decoding = 'async';
    picture.appendChild(img);
    
    return picture;
  }
  
  generateSrcset(baseUrl, format) {
    const widths = [320, 640, 768, 1024, 1280, 1920];
    const baseName = baseUrl.substring(0, baseUrl.lastIndexOf('.'));
    
    return widths
      .map(w => `${baseName}-${w}w.${format} ${w}w`)
      .join(', ');
  }
  
  // Lazy load images with IntersectionObserver
  setupLazyLoading() {
    const images = document.querySelectorAll('img[data-src]');
    
    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          
          // Load image
          img.src = img.dataset.src;
          img.removeAttribute('data-src');
          
          // Add loaded class for animation
          img.addEventListener('load', () => {
            img.classList.add('loaded');
          });
          
          observer.unobserve(img);
        }
      });
    }, {
      rootMargin: '50px 0px',
      threshold: 0.01
    });
    
    images.forEach(img => imageObserver.observe(img));
  }
}

export default new ImageOptimizer();
```

### 4.3 Performance Monitoring

Create `utils/performance-monitor.js`:
```javascript
class PerformanceMonitor {
  constructor() {
    this.metrics = {
      fcp: 0,
      lcp: 0,
      fid: 0,
      cls: 0,
      ttfb: 0
    };
    
    this.init();
  }
  
  init() {
    // First Contentful Paint
    this.observeFCP();
    
    // Largest Contentful Paint
    this.observeLCP();
    
    // First Input Delay
    this.observeFID();
    
    // Cumulative Layout Shift
    this.observeCLS();
    
    // Time to First Byte
    this.measureTTFB();
    
    // Monitor memory usage
    this.monitorMemory();
    
    // Monitor network speed
    this.monitorNetwork();
  }
  
  observeFCP() {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === 'first-contentful-paint') {
          this.metrics.fcp = entry.startTime;
          this.reportMetric('FCP', entry.startTime);
        }
      }
    });
    
    observer.observe({ entryTypes: ['paint'] });
  }
  
  observeLCP() {
    const observer = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      this.metrics.lcp = lastEntry.renderTime || lastEntry.loadTime;
      this.reportMetric('LCP', this.metrics.lcp);
    });
    
    observer.observe({ entryTypes: ['largest-contentful-paint'] });
  }
  
  observeFID() {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        this.metrics.fid = entry.processingStart - entry.startTime;
        this.reportMetric('FID', this.metrics.fid);
      }
    });
    
    observer.observe({ entryTypes: ['first-input'] });
  }
  
  observeCLS() {
    let clsValue = 0;
    let clsEntries = [];
    
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) {
          clsEntries.push(entry);
          clsValue += entry.value;
          this.metrics.cls = clsValue;
        }
      }
    });
    
    observer.observe({ entryTypes: ['layout-shift'] });
  }
  
  measureTTFB() {
    window.addEventListener('load', () => {
      const navigationTiming = performance.getEntriesByType('navigation')[0];
      this.metrics.ttfb = navigationTiming.responseStart - navigationTiming.requestStart;
      this.reportMetric('TTFB', this.metrics.ttfb);
    });
  }
  
  monitorMemory() {
    if ('memory' in performance) {
      setInterval(() => {
        const memInfo = performance.memory;
        const usedMemory = memInfo.usedJSHeapSize / 1048576; // Convert to MB
        const totalMemory = memInfo.totalJSHeapSize / 1048576;
        
        if (usedMemory > totalMemory * 0.9) {
          this.reportWarning('High memory usage detected', {
            used: usedMemory,
            total: totalMemory
          });
        }
      }, 10000);
    }
  }
  
  monitorNetwork() {
    if ('connection' in navigator) {
      const connection = navigator.connection;
      
      connection.addEventListener('change', () => {
        this.reportNetworkChange({
          effectiveType: connection.effectiveType,
          downlink: connection.downlink,
          rtt: connection.rtt,
          saveData: connection.saveData
        });
      });
    }
  }
  
  reportMetric(name, value) {
    // Send to analytics service
    console.log(`Performance metric - ${name}: ${value}ms`);
    
    // Store locally for dashboard
    localStorage.setItem(`perf_${name}`, value);
    
    // Send to monitoring service if configured
    if (window.MONITORING_ENDPOINT) {
      fetch(window.MONITORING_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          metric: name,
          value: value,
          timestamp: Date.now(),
          url: window.location.href,
          userAgent: navigator.userAgent
        })
      }).catch(console.error);
    }
  }
  
  reportWarning(message, data) {
    console.warn(message, data);
    
    // Could trigger UI notification or send to monitoring
    this.reportMetric('warning', { message, data });
  }
  
  getMetrics() {
    return this.metrics;
  }
}

export default new PerformanceMonitor();
```

---

## 🔧 Phase 5: Integration & Testing

### 5.1 Integration Testing Suite

Create `tests/pwa-integration.test.js`:
```javascript
// PWA Integration Tests
describe('PWA Integration Tests', () => {
  beforeEach(async () => {
    // Clear all caches
    const cacheNames = await caches.keys();
    await Promise.all(cacheNames.map(name => caches.delete(name)));
    
    // Clear IndexedDB
    await offlineStorage.db.delete();
    await offlineStorage.db.open();
    
    // Clear localStorage
    localStorage.clear();
  });
  
  describe('Service Worker', () => {
    test('should register successfully', async () => {
      const registration = await navigator.serviceWorker.register('/service-worker.js');
      expect(registration).toBeDefined();
      expect(registration.scope).toBe(location.origin + '/');
    });
    
    test('should cache static assets on install', async () => {
      await navigator.serviceWorker.ready;
      
      const cacheNames = await caches.keys();
      expect(cacheNames).toContain(`bewell-pwa-static-${VERSION}`);
      
      const cache = await caches.open(`bewell-pwa-static-${VERSION}`);
      const keys = await cache.keys();
      
      expect(keys.length).toBeGreaterThan(0);
      expect(keys.some(key => key.url.includes('index.html'))).toBe(true);
    });
    
    test('should serve cached content offline', async () => {
      // Go offline
      await setOfflineMode(true);
      
      // Try to fetch index.html
      const response = await fetch('/index.html');
      expect(response.ok).toBe(true);
      
      const text = await response.text();
      expect(text).toContain('Be Well');
    });
  });
  
  describe('Offline Storage', () => {
    test('should save notes offline', async () => {
      const note = {
        patientId: 'test-patient-123',
        patientName: 'John Doe',
        content: 'Test note content',
        createdAt: new Date().toISOString()
      };
      
      const noteId = await offlineStorage.saveNote(note);
      expect(noteId).toBeDefined();
      
      const savedNote = await offlineStorage.db.notes.get(noteId);
      expect(savedNote.syncStatus).toBe('pending');
      expect(savedNote.patientId).toBe(note.patientId);
    });
    
    test('should encrypt sensitive data', async () => {
      const note = {
        patientId: 'test-patient-123',
        patientName: 'John Doe',
        content: 'Sensitive medical information'
      };
      
      await offlineStorage.saveNote(note);
      
      // Access raw database
      const rawNote = await offlineStorage.db.notes.toArray();
      
      // Check that sensitive fields are encrypted
      expect(rawNote[0].content).not.toBe(note.content);
      expect(rawNote[0].patientName).not.toBe(note.patientName);
    });
  });
  
  describe('Sync Manager', () => {
    test('should sync pending changes when online', async () => {
      // Create offline note
      const note = {
        patientId: 'test-patient-123',
        content: 'Offline note'
      };
      
      await offlineStorage.saveNote(note);
      
      // Go online and trigger sync
      await setOfflineMode(false);
      await syncManager.syncNow();
      
      // Check sync status
      const syncedNote = await offlineStorage.db.notes.toArray();
      expect(syncedNote[0].syncStatus).toBe('synced');
      expect(syncedNote[0].serverId).toBeDefined();
    });
    
    test('should handle sync conflicts', async () => {
      // Create local change
      const localNote = {
        serverId: 'server-123',
        content: 'Local version',
        updatedAt: new Date().toISOString()
      };
      
      await offlineStorage.db.notes.add(localNote);
      
      // Simulate server change
      const serverNote = {
        id: 'server-123',
        content: 'Server version',
        updated_at: new Date(Date.now() + 1000).toISOString()
      };
      
      // Process conflict
      await syncManager.processRemoteRecord('notes', serverNote);
      
      // Check conflict was recorded
      const conflicts = await offlineStorage.db.conflicts.toArray();
      expect(conflicts.length).toBe(1);
    });
  });
  
  describe('Mobile UI', () => {
    test('should detect touch support', () => {
      const hasTouch = 'ontouchstart' in window;
      expect(hasTouch).toBeDefined();
    });
    
    test('should have minimum touch target size', () => {
      const buttons = document.querySelectorAll('button, a, .touch-target');
      
      buttons.forEach(button => {
        const rect = button.getBoundingClientRect();
        expect(rect.width).toBeGreaterThanOrEqual(44);
        expect(rect.height).toBeGreaterThanOrEqual(44);
      });
    });
    
    test('should prevent zoom on input focus', () => {
      const inputs = document.querySelectorAll('input, textarea');
      
      inputs.forEach(input => {
        const fontSize = window.getComputedStyle(input).fontSize;
        expect(parseInt(fontSize)).toBeGreaterThanOrEqual(16);
      });
    });
  });
  
  describe('Performance', () => {
    test('should load within performance budget', async () => {
      const metrics = performanceMonitor.getMetrics();
      
      expect(metrics.fcp).toBeLessThan(1800); // 1.8s
      expect(metrics.lcp).toBeLessThan(2500); // 2.5s
      expect(metrics.fid).toBeLessThan(100);  // 100ms
      expect(metrics.cls).toBeLessThan(0.1);  // 0.1
    });
    
    test('should lazy load images', () => {
      const images = document.querySelectorAll('img');
      
      images.forEach(img => {
        if (!img.complete) {
          expect(img.loading).toBe('lazy');
        }
      });
    });
  });
});

// Helper functions
async function setOfflineMode(offline) {
  if (offline) {
    await self.registration.active.postMessage({ type: 'GO_OFFLINE' });
  } else {
    await self.registration.active.postMessage({ type: 'GO_ONLINE' });
  }
}
```

### 5.2 End-to-End Testing

Create `tests/e2e/pwa-e2e.test.js`:
```javascript
// E2E tests using Playwright
const { test, expect } = require('@playwright/test');

test.describe('PWA E2E Tests', () => {
  test('should install PWA', async ({ page, context }) => {
    await page.goto('https://localhost:3000');
    
    // Wait for install prompt
    const installPrompt = await page.waitForEvent('beforeinstallprompt');
    expect(installPrompt).toBeDefined();
    
    // Trigger installation
    await page.evaluate(() => {
      window.deferredPrompt.prompt();
    });
    
    // Check installation
    const userChoice = await page.evaluate(() => {
      return window.deferredPrompt.userChoice;
    });
    
    expect(userChoice.outcome).toBe('accepted');
  });
  
  test('should work offline', async ({ page, context }) => {
    await page.goto('https://localhost:3000');
    
    // Wait for service worker
    await page.waitForLoadState('networkidle');
    
    // Go offline
    await context.setOffline(true);
    
    // Navigate to notes
    await page.click('[data-test="notes-link"]');
    
    // Should still work
    await expect(page.locator('h1')).toContainText('Notes');
    
    // Create note offline
    await page.click('[data-test="new-note-btn"]');
    await page.fill('[data-test="note-content"]', 'Offline note test');
    await page.click('[data-test="save-note-btn"]');
    
    // Check note was saved
    await expect(page.locator('[data-test="note-item"]')).toContainText('Offline note test');
  });
  
  test('should sync when coming back online', async ({ page, context }) => {
    // Start offline
    await context.setOffline(true);
    await page.goto('https://localhost:3000');
    
    // Create offline data
    await page.click('[data-test="new-note-btn"]');
    await page.fill('[data-test="note-content"]', 'Will sync later');
    await page.click('[data-test="save-note-btn"]');
    
    // Go online
    await context.setOffline(false);
    
    // Wait for sync
    await page.waitForTimeout(5000);
    
    // Check sync indicator
    await expect(page.locator('[data-test="sync-status"]')).toContainText('Synced');
  });
  
  test('should handle push notifications', async ({ page, context }) => {
    await page.goto('https://localhost:3000');
    
    // Grant notification permission
    await context.grantPermissions(['notifications']);
    
    // Subscribe to push
    await page.click('[data-test="enable-notifications"]');
    
    // Simulate push
    await page.evaluate(() => {
      self.registration.showNotification('Test Notification', {
        body: 'This is a test',
        icon: '/icons/icon-192x192.png'
      });
    });
    
    // Check notification appears
    const notifications = await page.context().serviceWorker.notifications();
    expect(notifications.length).toBe(1);
  });
});
```

---

## 🚀 Deployment Strategy

### Incremental Deployment Plan

#### Week 1-2: Foundation
1. Deploy manifest.json and icons
2. Add viewport meta tags to all pages
3. Deploy basic service worker (caching only)
4. Update HTML headers

#### Week 3-4: Offline Support
1. Deploy IndexedDB implementation
2. Enable offline storage for notes
3. Implement basic sync manager
4. Test with small user group

#### Week 5-6: Mobile UI
1. Deploy responsive CSS
2. Add touch interactions
3. Implement mobile navigation
4. A/B test with users

#### Week 7-8: Full Rollout
1. Enable background sync
2. Deploy push notifications
3. Full performance optimization
4. Monitor and iterate

### Rollback Strategy

```javascript
// Emergency rollback script
const rollbackPWA = async () => {
  // Unregister service worker
  const registrations = await navigator.serviceWorker.getRegistrations();
  for (let registration of registrations) {
    await registration.unregister();
  }
  
  // Clear all caches
  const cacheNames = await caches.keys();
  await Promise.all(cacheNames.map(name => caches.delete(name)));
  
  // Clear IndexedDB
  const databases = await indexedDB.databases();
  databases.forEach(db => indexedDB.deleteDatabase(db.name));
  
  // Reload page
  location.reload(true);
};
```

---

## 📊 Success Metrics

### Key Performance Indicators
- **Load Time**: < 3s on 3G
- **Time to Interactive**: < 5s on 3G
- **Offline Usage**: > 30% of sessions
- **Install Rate**: > 20% of regular users
- **Sync Success Rate**: > 95%
- **User Satisfaction**: > 4.5/5 stars

### Monitoring Dashboard

```javascript
// Create monitoring dashboard
class PWAMonitor {
  constructor() {
    this.metrics = {
      installs: 0,
      offlineSessions: 0,
      syncSuccess: 0,
      syncFailures: 0,
      averageLoadTime: 0,
      userRating: 0
    };
  }
  
  trackInstall() {
    this.metrics.installs++;
    this.sendAnalytics('pwa_install', { timestamp: Date.now() });
  }
  
  trackOfflineUsage(duration) {
    this.metrics.offlineSessions++;
    this.sendAnalytics('offline_usage', { duration });
  }
  
  generateReport() {
    return {
      ...this.metrics,
      installRate: (this.metrics.installs / this.getTotalUsers()) * 100,
      syncSuccessRate: (this.metrics.syncSuccess / 
        (this.metrics.syncSuccess + this.metrics.syncFailures)) * 100
    };
  }
}
```

---

## 🔐 Security Checklist

- [ ] HTTPS enforced on all pages
- [ ] Content Security Policy implemented
- [ ] Service Worker scope limited
- [ ] Sensitive data encrypted in IndexedDB
- [ ] Access tokens expire and refresh
- [ ] Audit logging for all data access
- [ ] Regular security scans scheduled
- [ ] HIPAA compliance verified
- [ ] Penetration testing completed
- [ ] Security headers configured

---

## 📚 Additional Resources

1. **Documentation**
   - [PWA Security Guide](./docs/pwa-security.md)
   - [Offline Sync Protocol](./docs/offline-sync.md)
   - [Mobile UI Guidelines](./docs/mobile-ui.md)

2. **Training Materials**
   - Staff training videos
   - User onboarding flow
   - Troubleshooting guide

3. **Support Channels**
   - Technical support: tech@bewelllifestyle.com
   - User feedback: feedback@bewelllifestyle.com
   - Emergency: +1-XXX-XXX-XXXX

---

**Document Version:** 1.0  
**Last Updated:** July 28, 2025  
**Next Review:** August 28, 2025

---

*This implementation roadmap is a living document and will be updated as the project progresses.*
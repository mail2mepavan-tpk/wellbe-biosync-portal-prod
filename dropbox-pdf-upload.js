// Dropbox PDF Upload Module for Be Well Accounting
// This handles client-side PDF uploads to Dropbox App Folder

class DropboxPDFUploader {
    constructor() {
        this.accessToken = null;
        this.isInitialized = false;
    }

    // Initialize with access token from config
    async init() {
        try {
            // Fetch the access token from the secure config endpoint
            const response = await fetch('/.netlify/functions/get-config');
            const config = await response.json();
            
            if (config.dropboxAccessToken) {
                this.accessToken = config.dropboxAccessToken;
                this.isInitialized = true;
                console.log('✅ Dropbox PDF uploader initialized');
                return true;
            } else {
                console.warn('⚠️ Dropbox access token not found in config');
                return false;
            }
        } catch (error) {
            console.error('Failed to initialize Dropbox uploader:', error);
            return false;
        }
    }

    // Upload PDF to Dropbox
    async uploadPDF(pdfBlob, filename, metadata = {}) {
        if (!this.isInitialized) {
            throw new Error('Dropbox uploader not initialized. Call init() first.');
        }

        try {
            // Create the path in the app folder
            // Note: App folder access means we can only write to /Apps/bewellbe-data-sync/
            const date = new Date().toISOString().split('T')[0];
            const year = date.substring(0, 4);
            const month = date.substring(5, 7);
            
            // Get location from metadata or filename
            const location = metadata.office || this.extractLocationFromFilename(filename) || 'Birmingham';
            
            // Map location to correct folder path
            let locationFolder;
            if (location.toLowerCase().includes('berkley')) {
                locationFolder = 'Berkley Accounting Reports';
            } else if (location.toLowerCase().includes('uwm')) {
                locationFolder = 'UWM Accounting Reports';
            } else {
                locationFolder = 'Birmingham Accounting Reports';
            }
            
            // Updated to use location-specific folders
            // Note: This path is relative to Dropbox root, not local filesystem
            const folderPath = `/Be Well accounting reports/${locationFolder}`;
            const fullPath = `${folderPath}/${filename}`;

            // Convert blob to ArrayBuffer
            const arrayBuffer = await pdfBlob.arrayBuffer();

            // Upload to Dropbox using the files/upload endpoint
            const uploadResponse = await fetch('https://content.dropboxapi.com/2/files/upload', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    'Dropbox-API-Arg': JSON.stringify({
                        path: fullPath,
                        mode: 'add',
                        autorename: true,
                        mute: false
                    }),
                    'Content-Type': 'application/octet-stream'
                },
                body: arrayBuffer
            });

            if (!uploadResponse.ok) {
                const errorText = await uploadResponse.text();
                throw new Error(`Dropbox upload failed: ${errorText}`);
            }

            const result = await uploadResponse.json();
            
            // Create a shareable link for the uploaded file
            const linkResponse = await this.createSharedLink(result.path_display);
            
            return {
                success: true,
                path: result.path_display,
                size: result.size,
                sharedLink: linkResponse.url || null,
                message: `PDF uploaded successfully to Dropbox: ${folderPath}/`
            };

        } catch (error) {
            console.error('Dropbox upload error:', error);
            
            // Check if it's a path error (might need to create folders)
            if (error.message.includes('path/not_found')) {
                // Try to create the folder structure and retry
                try {
                    await this.createFolderStructure(folderPath);
                    // Retry the upload
                    return this.uploadPDF(pdfBlob, filename, metadata);
                } catch (folderError) {
                    throw new Error(`Failed to create folder structure: ${folderError.message}`);
                }
            }
            
            throw error;
        }
    }

    // Create folder structure if it doesn't exist
    async createFolderStructure(folderPath) {
        const parts = folderPath.split('/').filter(p => p);
        let currentPath = '';
        
        for (const part of parts) {
            currentPath += '/' + part;
            
            try {
                await fetch('https://api.dropboxapi.com/2/files/create_folder_v2', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${this.accessToken}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        path: currentPath,
                        autorename: false
                    })
                });
            } catch (error) {
                // Folder might already exist, that's okay
                console.log(`Folder ${currentPath} might already exist`);
            }
        }
    }
    
    // Extract location from filename (e.g., "Daily_Accounting_Report_Birmingham_2025-01-31.pdf")
    extractLocationFromFilename(filename) {
        const locationPatterns = {
            'birmingham': 'Birmingham',
            'berkley': 'Berkley',
            'uwm': 'UWM'
        };
        
        const filenameLower = filename.toLowerCase();
        for (const [pattern, location] of Object.entries(locationPatterns)) {
            if (filenameLower.includes(pattern)) {
                return location;
            }
        }
        
        return 'Birmingham'; // Default
    }

    // Create a shared link for the file
    async createSharedLink(path) {
        try {
            const response = await fetch('https://api.dropboxapi.com/2/sharing/create_shared_link_with_settings', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    path: path,
                    settings: {
                        requested_visibility: 'public',
                        audience: 'public',
                        access: 'viewer'
                    }
                })
            });

            if (response.ok) {
                return await response.json();
            }
            
            // If link already exists, try to get existing links
            if (response.status === 409) {
                return this.getExistingSharedLink(path);
            }
            
            return null;
        } catch (error) {
            console.warn('Could not create shared link:', error);
            return null;
        }
    }

    // Get existing shared link
    async getExistingSharedLink(path) {
        try {
            const response = await fetch('https://api.dropboxapi.com/2/sharing/list_shared_links', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    path: path,
                    direct_only: true
                })
            });

            if (response.ok) {
                const data = await response.json();
                return data.links && data.links.length > 0 ? data.links[0] : null;
            }
            
            return null;
        } catch (error) {
            console.warn('Could not get shared link:', error);
            return null;
        }
    }

    // Check if Dropbox is accessible
    async checkConnection() {
        if (!this.isInitialized) {
            return false;
        }

        try {
            const response = await fetch('https://api.dropboxapi.com/2/users/get_current_account', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${this.accessToken}`
                }
            });

            return response.ok;
        } catch (error) {
            console.error('Dropbox connection check failed:', error);
            return false;
        }
    }
}

// Create global instance
window.dropboxPDFUploader = new DropboxPDFUploader();

// Helper function for easy PDF upload
window.uploadPDFToDropbox = async function(pdfBlob, filename, options = {}) {
    try {
        // Initialize if not already done
        if (!window.dropboxPDFUploader.isInitialized) {
            const initialized = await window.dropboxPDFUploader.init();
            if (!initialized) {
                throw new Error('Failed to initialize Dropbox uploader. Please check configuration.');
            }
        }

        // Show upload status
        if (options.onProgress) {
            options.onProgress({ status: 'uploading', message: 'Uploading PDF to Dropbox...' });
        }

        // Upload the PDF
        const result = await window.dropboxPDFUploader.uploadPDF(pdfBlob, filename, options.metadata || {});
        
        // Show success
        if (options.onSuccess) {
            options.onSuccess(result);
        }

        return result;

    } catch (error) {
        console.error('PDF upload failed:', error);
        
        // Show error
        if (options.onError) {
            options.onError(error);
        }

        // Always provide local download as fallback
        if (options.fallbackToDownload !== false) {
            const url = URL.createObjectURL(pdfBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.click();
            URL.revokeObjectURL(url);
            
            throw new Error(`Dropbox upload failed. PDF downloaded locally instead. ${error.message}`);
        }

        throw error;
    }
};
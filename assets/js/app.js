/**
 * Main Application Entry Point
 * Initializes all systems and coordinates between modules
 */

class SmartGroceryApp {
    constructor() {
        this.initialized = false;
    }

    /**
     * Initialize the application
     */
    async initialize() {
        try {
            // Show loading state
            document.body.classList.add('loading');

            // Initialize data layer first
            await window.dataLayer.initialize();

            // Initialize UI layer
            window.ui = new UILayer();

            // Initialize modules
            window.inventory = new InventoryManager();
            window.billing = new BillingSystem();
            window.dashboard = new Dashboard();
            window.restock = new RestockManager();

            // Load settings
            this.loadSettings();

            // Set up periodic data saving
            this.setupAutoSave();

            this.initialized = true;
            document.body.classList.remove('loading');

            console.log('Smart Grocery Store initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize application:', error);
            window.ui.showToast('Failed to initialize application', 'error');
        }
    }

    /**
     * Load and apply settings
     */
    loadSettings() {
        const settings = window.dataLayer.getSettings();
        
        // Apply theme if needed
        if (settings.theme) {
            document.documentElement.setAttribute('data-theme', settings.theme);
        }
        
        // Update tax display
        if (window.billing) {
            window.billing.taxRate = settings.taxPercent || 5.0;
            document.getElementById('tax-percent').textContent = window.billing.taxRate;
        }
    }

    /**
     * Set up auto-save functionality
     */
    setupAutoSave() {
        // Save data every 30 seconds
        setInterval(() => {
            if (this.initialized) {
                this.saveAllData();
            }
        }, 30000);

        // Save data before page unload
        window.addEventListener('beforeunload', () => {
            this.saveAllData();
        });
    }

    /**
     * Save all application data
     */
    saveAllData() {
        try {
            // Data is automatically saved through data layer methods
            // This is a backup mechanism
            console.log('Auto-saving application data...');
        } catch (error) {
            console.error('Auto-save failed:', error);
        }
    }

    /**
     * Export data for backup
     */
    exportData() {
        const data = window.dataLayer.getAllData();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `grocery-store-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    /**
     * Import data from backup
     */
    importData(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = JSON.parse(e.target.result);
                window.dataLayer.saveAllData(data);
                window.ui.showToast('Data imported successfully', 'success');
                setTimeout(() => {
                    window.location.reload();
                }, 1000);
            } catch (error) {
                window.ui.showToast('Invalid backup file', 'error');
            }
        };
        reader.readAsText(file);
    }
}

// Initialize application when DOM is loaded
document.addEventListener('DOMContentLoaded', async () => {
    window.app = new SmartGroceryApp();
    await window.app.initialize();
});

// Global error handler
window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
    window.ui?.showToast('An unexpected error occurred', 'error');
});

// Service worker registration for PWA capabilities (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        // This is a placeholder for future PWA implementation
        console.log('Service Worker support detected');
    });
}
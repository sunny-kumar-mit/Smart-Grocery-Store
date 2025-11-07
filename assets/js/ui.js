/**
 * UI Layer - Handles all UI interactions, modals, toasts, and page navigation
 */

class UILayer {
    constructor() {
        this.currentPage = 'dashboard';
        this.modalStack = [];
        this.init();
    }

    /**
     * Initialize UI layer
     */
    init() {
        this.bindEvents();
        this.showPage('dashboard');
        this.showToast('System initialized successfully', 'success');
    }

    /**
     * Bind event listeners
     */
    bindEvents() {
        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.getAttribute('data-page');
                this.showPage(page);
            });
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey || e.metaKey) return;
            
            switch(e.key.toLowerCase()) {
                case 'n':
                    if (e.altKey) {
                        e.preventDefault();
                        this.showNewProductModal();
                    }
                    break;
                case 'c':
                    if (e.altKey) {
                        e.preventDefault();
                        this.showPage('billing');
                    }
                    break;
                case 'd':
                    if (e.altKey) {
                        e.preventDefault();
                        this.showPage('dashboard');
                    }
                    break;
            }
        });

        // Reset data button
        document.getElementById('resetData').addEventListener('click', () => {
            this.showConfirmModal(
                'Reset Data',
                'Are you sure you want to reset all data to sample data? This action cannot be undone.',
                () => {
                    window.dataLayer.resetToSampleData().then(() => {
                        window.location.reload();
                    });
                }
            );
        });

        // Modal overlay close
        document.getElementById('modal-overlay').addEventListener('click', (e) => {
            if (e.target === e.currentTarget) {
                this.closeModal();
            }
        });
    }

    /**
     * Show a specific page
     */
    showPage(pageName) {
        // Hide all pages
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });

        // Remove active class from all nav links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });

        // Show target page
        const targetPage = document.getElementById(`${pageName}-page`);
        const targetLink = document.querySelector(`[data-page="${pageName}"]`);
        
        if (targetPage) {
            targetPage.classList.add('active');
            targetLink.classList.add('active');
            this.currentPage = pageName;
            
            // Trigger page-specific initialization
            this.onPageChange(pageName);
        }
    }

    /**
     * Handle page change events
     */
    onPageChange(pageName) {
        switch(pageName) {
            case 'dashboard':
                if (window.dashboard) window.dashboard.init();
                break;
            case 'inventory':
                if (window.inventory) window.inventory.init();
                break;
            case 'billing':
                if (window.billing) window.billing.init();
                break;
            case 'restock':
                if (window.restock) window.restock.init();
                break;
        }
    }

    /**
     * Show modal with content
     */
    showModal(title, content, footer = '', size = 'medium') {
        const modalOverlay = document.getElementById('modal-overlay');
        const modalContent = document.querySelector('.modal-content');
        
        const modalHTML = `
            <div class="modal-header">
                <h3>${title}</h3>
                <button class="modal-close" onclick="window.ui.closeModal()">&times;</button>
            </div>
            <div class="modal-body">
                ${content}
            </div>
            ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
        `;
        
        modalContent.innerHTML = modalHTML;
        modalContent.className = `modal-content ${size}`;
        modalOverlay.style.display = 'flex';
        
        // Ensure modal overlay click handler is bound
        modalOverlay.removeEventListener('click', this._modalOverlayHandler);
        this._modalOverlayHandler = (e) => {
            if (e.target === modalOverlay) {
                this.closeModal();
            }
        };
        modalOverlay.addEventListener('click', this._modalOverlayHandler);

        // Add ESC key handler
        this._modalEscHandler = (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        };
        document.addEventListener('keydown', this._modalEscHandler);
        
        this.modalStack.push({ title, content, footer, size });
    }

    /**
     * Close modal
     */
    closeModal() {
        const modalOverlay = document.getElementById('modal-overlay');
        
        // Clean up event listeners
        if (this._modalOverlayHandler) {
            modalOverlay.removeEventListener('click', this._modalOverlayHandler);
            this._modalOverlayHandler = null;
        }
        if (this._modalEscHandler) {
            document.removeEventListener('keydown', this._modalEscHandler);
            this._modalEscHandler = null;
        }
        
        modalOverlay.style.display = 'none';
        
        // Clear the modal stack - FIX: Don't try to show previous modals
        this.modalStack = [];
    }

    /**
     * Show confirmation modal
     */
    showConfirmModal(title, message, onConfirm, onCancel = null) {
        const content = `<p>${message}</p>`;
        const footer = `
            <button class="btn btn-secondary" onclick="ui.closeModal()">Cancel</button>
            <button class="btn btn-primary" onclick="ui.handleConfirmModal(true)">Confirm</button>
        `;

        // Store the callback functions
        this._pendingConfirm = onConfirm;
        this._pendingCancel = onCancel;

        this.showModal(title, content, footer);
    }

    /**
     * Handle confirmation modal result
     */
    handleConfirmModal(confirmed) {
        this.closeModal();
        
        if (confirmed && this._pendingConfirm) {
            this._pendingConfirm();
        } else if (!confirmed && this._pendingCancel) {
            this._pendingCancel();
        }
        
        // Clean up
        this._pendingConfirm = null;
        this._pendingCancel = null;
    }

    /**
     * Show toast notification
     */
    showToast(message, type = 'info', duration = 5000) {
        const toastContainer = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        
        toastContainer.appendChild(toast);
        
        // Auto remove after duration
        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.animation = 'slideIn 0.3s ease-out reverse';
                setTimeout(() => {
                    if (toast.parentNode) {
                        toast.parentNode.removeChild(toast);
                    }
                }, 300);
            }
        }, duration);
        
        // Click to dismiss
        toast.addEventListener('click', () => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        });
    }

    /**
     * Show new product modal
     */
    showNewProductModal() {
        const content = `
            <form id="new-product-form">
                <div class="form-group">
                    <label for="product-name" class="form-label">Product Name *</label>
                    <input type="text" id="product-name" class="form-input" required>
                </div>
                <div class="form-group">
                    <label for="product-sku" class="form-label">SKU *</label>
                    <input type="text" id="product-sku" class="form-input" required>
                </div>
                <div class="form-group">
                    <label for="product-category" class="form-label">Category</label>
                    <input type="text" id="product-category" class="form-input">
                </div>
                <div class="form-group">
                    <label for="product-price" class="form-label">Selling Price *</label>
                    <input type="number" id="product-price" class="form-input" step="0.01" min="0" required>
                </div>
                <div class="form-group">
                    <label for="product-cost" class="form-label">Cost Price *</label>
                    <input type="number" id="product-cost" class="form-input" step="0.01" min="0" required>
                </div>
                <div class="form-group">
                    <label for="product-stock" class="form-label">Initial Stock *</label>
                    <input type="number" id="product-stock" class="form-input" min="0" required>
                </div>
                <div class="form-group">
                    <label for="product-reorder" class="form-label">Reorder Threshold</label>
                    <input type="number" id="product-reorder" class="form-input" min="0" value="5">
                </div>
                <div class="form-group">
                    <label for="product-description" class="form-label">Description</label>
                    <textarea id="product-description" class="form-input" rows="3"></textarea>
                </div>
            </form>
        `;
        
        const footer = `
            <button class="btn btn-secondary" onclick="ui.closeModal()">Cancel</button>
            <button class="btn btn-primary" onclick="ui.handleNewProductSubmit()">Create Product</button>
        `;
        
        this.showModal('Add New Product', content, footer);
    }

    /**
     * Handle new product form submission
     */
    handleNewProductSubmit() {
        const form = document.getElementById('new-product-form');
        if (!form.checkValidity()) {
            this.showToast('Please fill all required fields', 'error');
            return;
        }

        const product = {
            name: document.getElementById('product-name').value,
            sku: document.getElementById('product-sku').value,
            category: document.getElementById('product-category').value,
            price: parseFloat(document.getElementById('product-price').value),
            cost: parseFloat(document.getElementById('product-cost').value),
            stock: parseInt(document.getElementById('product-stock').value),
            reorderThreshold: parseInt(document.getElementById('product-reorder').value),
            description: document.getElementById('product-description').value,
            image: 'assets/img/placeholder.png'
        };

        if (window.inventory) {
            window.inventory.addProduct(product);
            this.closeModal();
            this.showToast('Product added successfully', 'success');
        }
    }

    /**
     * Format currency
     */
    formatCurrency(amount, currency = 'INR') {
        const formatter = new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: currency,
            minimumFractionDigits: 2
        });
        return formatter.format(amount);
    }

    /**
     * Format relative time like "2h ago". Accepts a Date object.
     */
    formatTimeAgo(date) {
        try {
            if (!(date instanceof Date)) date = new Date(date);
            if (isNaN(date)) return 'unknown';

            const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
            if (seconds < 60) return `${seconds}s ago`;
            const minutes = Math.floor(seconds / 60);
            if (minutes < 60) return `${minutes}m ago`;
            const hours = Math.floor(minutes / 60);
            if (hours < 24) return `${hours}h ago`;
            const days = Math.floor(hours / 24);
            if (days < 7) return `${days}d ago`;
            // fallback to date string for older
            return date.toLocaleDateString('en-IN');
        } catch (err) {
            console.warn('formatTimeAgo error', err);
            return 'unknown';
        }
    }

    /**
     * Format date
     */
    formatDate(dateString, format = 'short') {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    /**
     * Show loading state
     */
    showLoading(element) {
        element.disabled = true;
        element.innerHTML = '<span class="loading-spinner"></span> Loading...';
    }

    /**
     * Hide loading state
     */
    hideLoading(element, originalText) {
        element.disabled = false;
        element.textContent = originalText;
    }

    /**
     * Update low stock alert banner
     */
    updateLowStockAlert(lowStockCount) {
        const alertBanner = document.getElementById('low-stock-alert');
        const message = document.getElementById('low-stock-message');
        
        if (lowStockCount > 0) {
            alertBanner.style.display = 'flex';
            message.textContent = `${lowStockCount} product(s) are running low on stock.`;
        } else {
            alertBanner.style.display = 'none';
        }
    }
}

// Create global UI instance
window.ui = new UILayer();
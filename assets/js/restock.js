/**
 * Restock Management - Handles purchase orders and stock replenishment
 */

class RestockManager {
    constructor() {
        this.lowStockProducts = [];
        this.restockOrders = [];
    }

    /**
     * Initialize restock manager
     */
    init() {
        this.loadData();
        this.bindEvents();
        this.renderLowStockItems();
        this.renderRestockHistory();
    }

    /**
     * Load data from data layer
     */
    loadData() {
        this.lowStockProducts = window.dataLayer.getLowStockProducts();
        this.restockOrders = window.dataLayer.getRestocks();
    }

    /**
     * Bind event listeners
     */
    bindEvents() {
        document.getElementById('new-restock-btn').addEventListener('click', () => {
            this.showNewRestockModal();
        });
    }

    /**
     * Render low stock items
     */
    renderLowStockItems() {
        const container = document.getElementById('low-stock-items');
        
        if (this.lowStockProducts.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>No low stock items</p>
                    <p class="text-muted">All products are sufficiently stocked</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.lowStockProducts.map(product => `
            <div class="low-stock-item">
                <div class="product-info">
                    <h4>${product.name}</h4>
                    <p class="product-sku">SKU: ${product.sku}</p>
                    <div class="stock-info">
                        <span class="current-stock">Current: ${product.stock}</span>
                        <span class="reorder-threshold">Reorder at: ${product.reorderThreshold}</span>
                    </div>
                </div>
                <div class="product-actions">
                    <button class="btn btn-sm btn-primary" 
                            onclick="restock.quickRestock('${product.id}', ${product.reorderThreshold * 2})">
                        Restock to ${product.reorderThreshold * 2}
                    </button>
                </div>
            </div>
        `).join('');
    }

    /**
     * Render restock history
     */
    renderRestockHistory() {
        const container = document.getElementById('restock-orders');
        const recentOrders = this.restockOrders.slice(-10).reverse(); // Show last 10 orders
        
        if (recentOrders.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>No restock orders yet</p>
                    <p class="text-muted">Create your first restock order</p>
                </div>
            `;
            return;
        }

        container.innerHTML = recentOrders.map(order => `
            <div class="restock-order">
                <div class="order-header">
                    <span class="order-id">Order #${order.id.slice(-6)}</span>
                    <span class="order-date">${window.ui.formatDate(order.date)}</span>
                </div>
                <div class="order-items">
                    ${order.items.map(item => `
                        <div class="order-item">
                            <span class="item-name">${item.name}</span>
                            <span class="item-quantity">+${item.quantity}</span>
                        </div>
                    `).join('')}
                </div>
                <div class="order-total">
                    Total Items: ${order.items.reduce((sum, item) => sum + item.quantity, 0)}
                </div>
            </div>
        `).join('');
    }

    /**
     * Show new restock modal
     */
    showNewRestockModal() {
        const products = window.dataLayer.getProducts();
        const content = `
            <div class="form-group">
                <label for="restock-supplier" class="form-label">Supplier</label>
                <input type="text" id="restock-supplier" class="form-input" placeholder="Enter supplier name">
            </div>
            <div class="form-group">
                <label class="form-label">Products to Restock</label>
                <div id="restock-products-list">
                    ${products.map(product => `
                        <div class="restock-product-item">
                            <label class="checkbox-label">
                                <input type="checkbox" value="${product.id}" 
                                       ${product.stock <= product.reorderThreshold ? 'checked' : ''}>
                                <span>${product.name} (Current: ${product.stock})</span>
                            </label>
                            <input type="number" class="restock-quantity" 
                                   placeholder="Qty" min="1" value="${product.stock <= product.reorderThreshold ? product.reorderThreshold * 2 : 0}"
                                   style="width: 80px;" ${product.stock <= product.reorderThreshold ? '' : 'disabled'}>
                        </div>
                    `).join('')}
                </div>
            </div>
            <div class="form-group">
                <label for="restock-notes" class="form-label">Notes</label>
                <textarea id="restock-notes" class="form-input" rows="3" placeholder="Any additional notes..."></textarea>
            </div>
        `;

        const footer = `
            <button class="btn btn-secondary" onclick="ui.closeModal()">Cancel</button>
            <button class="btn btn-primary" onclick="restock.handleRestockSubmit()">Process Restock</button>
        `;

        window.ui.showModal('New Restock Order', content, footer, 'large');

        // Set up checkbox listeners after modal is shown
        this.setupCheckboxListeners();
    }

    /**
     * Set up checkbox listeners
     */
    setupCheckboxListeners() {
        const productsList = document.getElementById('restock-products-list');
        if (productsList) {
            productsList.addEventListener('change', (e) => {
                if (e.target.type === 'checkbox') {
                    const container = e.target.closest('.restock-product-item');
                    if (container) {
                        const quantityInput = container.querySelector('.restock-quantity');
                        if (quantityInput) {
                            quantityInput.disabled = !e.target.checked;
                            if (e.target.checked && (!quantityInput.value || parseInt(quantityInput.value) <= 0)) {
                                quantityInput.value = Math.max(1, parseInt(quantityInput.getAttribute('value')) || 10);
                            }
                        }
                    }
                }
            });
        }
    }

    /**
     * Handle restock form submission
     */
    handleRestockSubmit() {
        const supplier = document.getElementById('restock-supplier')?.value || 'Unknown Supplier';
        const notes = document.getElementById('restock-notes')?.value || '';
        
        const selectedProducts = [];
        let totalQuantity = 0;

        document.querySelectorAll('#restock-products-list .restock-product-item').forEach(item => {
            const checkbox = item.querySelector('input[type="checkbox"]');
            const quantityInput = item.querySelector('.restock-quantity');
            
            if (checkbox && checkbox.checked && quantityInput && quantityInput.value) {
                const quantity = parseInt(quantityInput.value);
                if (quantity > 0) {
                    const product = window.dataLayer.getProducts().find(p => p.id === checkbox.value);
                    if (product) {
                        selectedProducts.push({
                            productId: product.id,
                            name: product.name,
                            sku: product.sku,
                            quantity: quantity,
                            currentStock: product.stock,
                            newStock: product.stock + quantity
                        });
                        totalQuantity += quantity;
                    }
                }
            }
        });

        if (selectedProducts.length === 0) {
            window.ui.showToast('Please select at least one product to restock', 'error');
            return;
        }

        // Create restock order
        const restockOrder = {
            supplier: supplier,
            items: selectedProducts,
            totalQuantity: totalQuantity,
            notes: notes
        };

        // Process restock
        selectedProducts.forEach(item => {
            window.dataLayer.restockProduct(item.productId, item.quantity);
        });

        // Save restock order
        window.dataLayer.addRestockOrder(restockOrder);

        // Update UI
        window.ui.closeModal();
        window.ui.showToast(`Restocked ${totalQuantity} items successfully`, 'success');
        
        // Refresh data and views
        this.loadData();
        this.renderLowStockItems();
        this.renderRestockHistory();
        
        // Update inventory view if active
        if (window.inventory) {
            window.inventory.loadProducts();
            window.inventory.renderProducts();
            window.inventory.checkLowStock();
        }
        
        // Update dashboard if active
        if (window.dashboard) {
            window.dashboard.updateStats();
            window.dashboard.renderCharts();
        }
    }

    /**
     * Quick restock for a single product
     */
    quickRestock(productId, quantity) {
        const product = window.dataLayer.getProducts().find(p => p.id === productId);
        if (!product) return;

        window.ui.showConfirmModal(
            'Quick Restock',
            `Restock ${product.name} to ${quantity} units?`,
            () => {
                // Update product stock
                window.dataLayer.restockProduct(productId, quantity - product.stock);

                // Create restock order record
                const restockOrder = {
                    supplier: 'Quick Restock',
                    items: [{
                        productId: product.id,
                        name: product.name,
                        sku: product.sku,
                        quantity: quantity - product.stock,
                        currentStock: product.stock,
                        newStock: quantity
                    }],
                    totalQuantity: quantity - product.stock,
                    notes: 'Quick restock from low stock alert'
                };

                window.dataLayer.addRestockOrder(restockOrder);

                // Update UI
                window.ui.showToast(`${product.name} restocked to ${quantity} units`, 'success');
                
                // Refresh data and views
                this.loadData();
                this.renderLowStockItems();
                this.renderRestockHistory();
                
                if (window.inventory) {
                    window.inventory.loadProducts();
                    window.inventory.renderProducts();
                    window.inventory.checkLowStock();
                }
            }
        );
    }
}

// Create global restock instance
window.restock = new RestockManager();
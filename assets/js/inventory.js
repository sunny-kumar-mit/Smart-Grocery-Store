/**
 * Inventory Management - Handles product CRUD operations and inventory display
 */

class InventoryManager {
    constructor() {
        this.products = [];
        this.filteredProducts = [];
        this.currentSort = 'name';
        this.currentCategory = '';
        this.searchTerm = '';
    }

    /**
     * Initialize inventory manager
     */
    init() {
        this.loadProducts();
        this.bindEvents();
        this.renderProducts();
        this.updateCategories();
        this.checkLowStock();
    }

    /**
     * Load products from data layer
     */
    loadProducts() {
        this.products = window.dataLayer.getProducts();
        this.applyFilters();
    }

    /**
     * Bind event listeners
     */
    bindEvents() {
        // New product button
        document.getElementById('new-product-btn').addEventListener('click', () => {
            window.ui.showNewProductModal();
        });

        // Search input
        document.getElementById('inventory-search').addEventListener('input', (e) => {
            this.searchTerm = e.target.value.toLowerCase();
            this.applyFilters();
            this.renderProducts();
        });

        // Category filter
        document.getElementById('category-filter').addEventListener('change', (e) => {
            this.currentCategory = e.target.value;
            this.applyFilters();
            this.renderProducts();
        });

        // Sort by
        document.getElementById('sort-by').addEventListener('change', (e) => {
            this.currentSort = e.target.value;
            this.applyFilters();
            this.renderProducts();
        });

        // Go to restock button
        document.getElementById('go-to-restock').addEventListener('click', () => {
            window.ui.showPage('restock');
        });
    }

    /**
     * Apply filters and sorting
     */
    applyFilters() {
        let filtered = this.products;

        // Apply search filter
        if (this.searchTerm) {
            filtered = filtered.filter(product => 
                product.name.toLowerCase().includes(this.searchTerm) ||
                product.sku.toLowerCase().includes(this.searchTerm) ||
                product.category.toLowerCase().includes(this.searchTerm)
            );
        }

        // Apply category filter
        if (this.currentCategory) {
            filtered = filtered.filter(product => product.category === this.currentCategory);
        }

        // Apply sorting
        filtered.sort((a, b) => {
            switch(this.currentSort) {
                case 'name':
                    return a.name.localeCompare(b.name);
                case 'price':
                    return b.price - a.price;
                case 'stock':
                    return a.stock - b.stock;
                default:
                    return 0;
            }
        });

        this.filteredProducts = filtered;
    }

    /**
     * Update categories dropdown
     */
    updateCategories() {
        const categories = [...new Set(this.products.map(p => p.category).filter(Boolean))];
        const categoryFilter = document.getElementById('category-filter');
        
        // Keep "All Categories" option
        const currentValue = categoryFilter.value;
        categoryFilter.innerHTML = '<option value="">All Categories</option>';
        
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            categoryFilter.appendChild(option);
        });
        
        // Restore previous selection if still valid
        if (categories.includes(currentValue)) {
            categoryFilter.value = currentValue;
            this.currentCategory = currentValue;
        }
    }

    /**
     * Render products grid
     */
    renderProducts() {
        const grid = document.getElementById('inventory-grid');
        
        if (this.filteredProducts.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <h3>No products found</h3>
                    <p>Try adjusting your search or filters</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = this.filteredProducts.map(product => `
            <div class="product-card ${this.getProductCardClass(product)}" data-product-id="${product.id}">
                <div class="product-image">
                    <img src="${product.image || 'assets/img/placeholder.png'}" alt="${product.name}" 
                         onerror="this.src='assets/img/placeholder.png'">
                </div>
                <div class="product-info">
                    <h4 class="product-name">${product.name}</h4>
                    <p class="product-sku">SKU: ${product.sku}</p>
                    <p class="product-category">${product.category}</p>
                    <div class="product-pricing">
                        <span class="product-price">${window.ui.formatCurrency(product.price)}</span>
                        <span class="product-cost">Cost: ${window.ui.formatCurrency(product.cost)}</span>
                    </div>
                    <div class="product-stock">
                        <span class="stock-label">Stock:</span>
                        <span class="stock-value ${this.getStockLevelClass(product)}">${product.stock}</span>
                        ${product.stock <= product.reorderThreshold ? 
                          `<span class="badge badge-warning">Low Stock</span>` : ''}
                    </div>
                </div>
                <div class="product-actions">
                    <button class="btn btn-sm btn-outline" onclick="inventory.editProduct('${product.id}')">Edit</button>
                    <button class="btn btn-sm btn-secondary" onclick="inventory.deleteProduct('${product.id}')">Delete</button>
                </div>
            </div>
        `).join('');
    }

    /**
     * Get CSS class for product card based on stock level
     */
    getProductCardClass(product) {
        if (product.stock === 0) return 'out-of-stock';
        if (product.stock <= product.reorderThreshold) return 'low-stock';
        return '';
    }

    /**
     * Get CSS class for stock level display
     */
    getStockLevelClass(product) {
        if (product.stock === 0) return 'text-error';
        if (product.stock <= product.reorderThreshold) return 'text-warning';
        return 'text-success';
    }

    /**
     * Add new product
     */
    addProduct(productData) {
        const products = window.dataLayer.getProducts();
        const newProduct = {
            id: window.dataLayer.generateId(),
            ...productData,
            createdAt: new Date().toISOString()
        };
        
        products.push(newProduct);
        window.dataLayer.saveProducts(products);
        
        this.loadProducts();
        this.renderProducts();
        this.updateCategories();
        this.checkLowStock();
    }

    /**
     * Edit product
     */
    editProduct(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        const content = `
            <form id="edit-product-form">
                <div class="form-group">
                    <label for="edit-product-name" class="form-label">Product Name *</label>
                    <input type="text" id="edit-product-name" class="form-input" value="${product.name}" required>
                </div>
                <div class="form-group">
                    <label for="edit-product-sku" class="form-label">SKU *</label>
                    <input type="text" id="edit-product-sku" class="form-input" value="${product.sku}" required>
                </div>
                <div class="form-group">
                    <label for="edit-product-category" class="form-label">Category</label>
                    <input type="text" id="edit-product-category" class="form-input" value="${product.category}">
                </div>
                <div class="form-group">
                    <label for="edit-product-price" class="form-label">Selling Price *</label>
                    <input type="number" id="edit-product-price" class="form-input" step="0.01" min="0" 
                           value="${product.price}" required>
                </div>
                <div class="form-group">
                    <label for="edit-product-cost" class="form-label">Cost Price *</label>
                    <input type="number" id="edit-product-cost" class="form-input" step="0.01" min="0" 
                           value="${product.cost}" required>
                </div>
                <div class="form-group">
                    <label for="edit-product-stock" class="form-label">Current Stock *</label>
                    <input type="number" id="edit-product-stock" class="form-input" min="0" 
                           value="${product.stock}" required>
                </div>
                <div class="form-group">
                    <label for="edit-product-reorder" class="form-label">Reorder Threshold</label>
                    <input type="number" id="edit-product-reorder" class="form-input" min="0" 
                           value="${product.reorderThreshold}">
                </div>
                <div class="form-group">
                    <label for="edit-product-description" class="form-label">Description</label>
                    <textarea id="edit-product-description" class="form-input" rows="3">${product.description || ''}</textarea>
                </div>
            </form>
        `;
        
        const footer = `
            <button class="btn btn-secondary" onclick="ui.closeModal()">Cancel</button>
            <button class="btn btn-primary" onclick="inventory.handleEditProductSubmit('${productId}')">Update Product</button>
        `;
        
        window.ui.showModal('Edit Product', content, footer);
    }

    /**
     * Handle edit product form submission
     */
    handleEditProductSubmit(productId) {
        const form = document.getElementById('edit-product-form');
        if (!form.checkValidity()) {
            window.ui.showToast('Please fill all required fields', 'error');
            return;
        }

        const updatedProduct = {
            name: document.getElementById('edit-product-name').value,
            sku: document.getElementById('edit-product-sku').value,
            category: document.getElementById('edit-product-category').value,
            price: parseFloat(document.getElementById('edit-product-price').value),
            cost: parseFloat(document.getElementById('edit-product-cost').value),
            stock: parseInt(document.getElementById('edit-product-stock').value),
            reorderThreshold: parseInt(document.getElementById('edit-product-reorder').value),
            description: document.getElementById('edit-product-description').value
        };

        this.updateProduct(productId, updatedProduct);
        window.ui.closeModal();
        window.ui.showToast('Product updated successfully', 'success');
    }

    /**
     * Update product
     */
    updateProduct(productId, updatedData) {
        const products = window.dataLayer.getProducts();
        const productIndex = products.findIndex(p => p.id === productId);
        
        if (productIndex !== -1) {
            products[productIndex] = {
                ...products[productIndex],
                ...updatedData,
                updatedAt: new Date().toISOString()
            };
            
            window.dataLayer.saveProducts(products);
            this.loadProducts();
            this.renderProducts();
            this.checkLowStock();
        }
    }

    /**
     * Delete product
     */
    deleteProduct(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        window.ui.showConfirmModal(
            'Delete Product',
            `Are you sure you want to delete "${product.name}"? This action cannot be undone.`,
            () => {
                const products = window.dataLayer.getProducts();
                const filteredProducts = products.filter(p => p.id !== productId);
                window.dataLayer.saveProducts(filteredProducts);
                
                this.loadProducts();
                this.renderProducts();
                this.updateCategories();
                this.checkLowStock();
                
                window.ui.showToast('Product deleted successfully', 'success');
            }
        );
    }

    /**
     * Check and update low stock alerts
     */
    checkLowStock() {
        const lowStockProducts = window.dataLayer.getLowStockProducts();
        window.ui.updateLowStockAlert(lowStockProducts.length);
        
        // Update dashboard if available
        if (window.dashboard) {
            window.dashboard.updateStats();
        }
    }

    /**
     * Get product by ID
     */
    getProductById(productId) {
        return this.products.find(p => p.id === productId);
    }

    /**
     * Get product by SKU
     */
    getProductBySku(sku) {
        return this.products.find(p => p.sku.toLowerCase() === sku.toLowerCase());
    }
}

// Create global inventory instance
window.inventory = new InventoryManager();
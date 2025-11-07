/**
 * Billing System - Handles POS functionality, cart management, and checkout
 */

class BillingSystem {
    constructor() {
        this.cart = [];
        this.products = [];
        this.taxRate = 5.0;
        this.discounts = [];
        this.init();
    }

    /**
     * Initialize billing system
     */
    init() {
        this.loadSettings();
        this.loadProducts();
        this.bindEvents();
        this.renderProducts();
        this.updateCartDisplay();
    }

    /**
     * Load settings
     */
    loadSettings() {
        const settings = window.dataLayer.getSettings();
        this.taxRate = settings.taxPercent || 5.0;
        document.getElementById('tax-percent').textContent = this.taxRate;
    }

    /**
     * Load products
     */
    loadProducts() {
        this.products = window.dataLayer.getProducts();
    }

    /**
     * Bind event listeners
     */
    bindEvents() {
        // Product search
        document.getElementById('product-search').addEventListener('input', (e) => {
            this.searchProducts(e.target.value);
        });

        // Clear cart
        document.getElementById('clear-cart').addEventListener('click', () => {
            this.clearCart();
        });

        // Apply discount
        document.getElementById('apply-discount').addEventListener('click', () => {
            this.showDiscountModal();
        });

        // Finalize sale
        document.getElementById('finalize-sale').addEventListener('click', () => {
            this.finalizeSale();
        });
    }

    /**
     * Search products
     */
    searchProducts(searchTerm) {
        const term = searchTerm.toLowerCase().trim();
        
        if (!term) {
            this.renderProducts();
            return;
        }

        const filtered = this.products.filter(product => 
            product.name.toLowerCase().includes(term) ||
            product.sku.toLowerCase().includes(term) ||
            product.category.toLowerCase().includes(term)
        );

        this.renderProducts(filtered);
    }

    /**
     * Render products grid
     */
    renderProducts(products = this.products) {
        const grid = document.getElementById('products-grid');
        
        if (products.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <h3>No products found</h3>
                    <p>Try adjusting your search</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = products.map(product => `
            <div class="product-card ${product.stock === 0 ? 'out-of-stock' : ''}" 
                 onclick="billing.addToCart('${product.id}')">
                <div class="product-image">
                    <img src="${product.image || 'assets/img/placeholder.png'}" alt="${product.name}"
                         onerror="this.src='assets/img/placeholder.png'">
                </div>
                <div class="product-info">
                    <h4 class="product-name">${product.name}</h4>
                    <p class="product-sku">SKU: ${product.sku}</p>
                    <p class="product-price">${window.ui.formatCurrency(product.price)}</p>
                    <div class="product-stock ${product.stock === 0 ? 'text-error' : product.stock <= 5 ? 'text-warning' : 'text-success'}">
                        Stock: ${product.stock}
                    </div>
                </div>
            </div>
        `).join('');
    }

    /**
     * Add product to cart
     */
    addToCart(productId) {
        const product = this.products.find(p => p.id === productId);
        if (!product) return;

        if (product.stock === 0) {
            window.ui.showToast('Product is out of stock', 'error');
            return;
        }

        const existingItem = this.cart.find(item => item.productId === productId);
        
        if (existingItem) {
            if (existingItem.quantity >= product.stock) {
                window.ui.showToast(`Only ${product.stock} items available in stock`, 'warning');
                return;
            }
            existingItem.quantity += 1;
            existingItem.total = existingItem.quantity * existingItem.price;
        } else {
            this.cart.push({
                productId: product.id,
                name: product.name,
                sku: product.sku,
                price: product.price,
                quantity: 1,
                total: product.price,
                discount: 0
            });
        }

        this.updateCartDisplay();
        window.ui.showToast(`${product.name} added to cart`, 'success');
    }

    /**
     * Remove item from cart
     */
    removeFromCart(productId) {
        this.cart = this.cart.filter(item => item.productId !== productId);
        this.updateCartDisplay();
    }

    /**
     * Update item quantity in cart
     */
    updateQuantity(productId, newQuantity) {
        const item = this.cart.find(item => item.productId === productId);
        if (!item) return;

        const product = this.products.find(p => p.id === productId);
        if (newQuantity > product.stock) {
            window.ui.showToast(`Only ${product.stock} items available in stock`, 'warning');
            newQuantity = product.stock;
        }

        if (newQuantity < 1) {
            this.removeFromCart(productId);
            return;
        }

        item.quantity = newQuantity;
        item.total = item.quantity * item.price - item.discount;
        this.updateCartDisplay();
    }

    /**
     * Apply discount to cart item
     */
    applyItemDiscount(productId, discountType, discountValue) {
        const item = this.cart.find(item => item.productId === productId);
        if (!item) return;

        let discountAmount = 0;
        
        if (discountType === 'percentage') {
            discountAmount = (item.price * item.quantity * discountValue) / 100;
        } else if (discountType === 'fixed') {
            discountAmount = Math.min(discountValue, item.price * item.quantity);
        }

        item.discount = discountAmount;
        item.total = (item.price * item.quantity) - discountAmount;
        this.updateCartDisplay();
    }

    /**
     * Apply cart-wide discount
     */
    applyCartDiscount(discountType, discountValue) {
        const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        let discountAmount = 0;

        if (discountType === 'percentage') {
            discountAmount = (subtotal * discountValue) / 100;
        } else if (discountType === 'fixed') {
            discountAmount = Math.min(discountValue, subtotal);
        }

        // Store cart discount
        this.cartDiscount = {
            type: discountType,
            value: discountValue,
            amount: discountAmount
        };

        this.updateCartDisplay();
        window.ui.showToast(`Cart discount applied: ${window.ui.formatCurrency(discountAmount)}`, 'success');
    }

    /**
     * Update cart display
     */
    updateCartDisplay() {
        const cartItems = document.getElementById('cart-items');
        const subtotalElement = document.getElementById('subtotal');
        const discountElement = document.getElementById('discount-total');
        const taxElement = document.getElementById('tax-amount');
        const totalElement = document.getElementById('grand-total');

        // Update cart items
        if (this.cart.length === 0) {
            cartItems.innerHTML = `
                <div class="empty-state">
                    <p>Cart is empty</p>
                    <p class="text-muted">Add products by clicking on them</p>
                </div>
            `;
        } else {
            cartItems.innerHTML = this.cart.map(item => `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <div class="cart-item-name">${item.name}</div>
                        <div class="cart-item-sku">SKU: ${item.sku}</div>
                        <div class="cart-item-price">${window.ui.formatCurrency(item.price)} each</div>
                    </div>
                    <div class="cart-item-controls">
                        <div class="quantity-control">
                            <button class="quantity-btn" onclick="billing.updateQuantity('${item.productId}', ${item.quantity - 1})">-</button>
                            <input type="number" class="quantity-input" value="${item.quantity}" 
                                   onchange="billing.updateQuantity('${item.productId}', parseInt(this.value))" min="1">
                            <button class="quantity-btn" onclick="billing.updateQuantity('${item.productId}', ${item.quantity + 1})">+</button>
                        </div>
                        <div class="cart-item-total">${window.ui.formatCurrency(item.total)}</div>
                        <button class="btn btn-sm btn-outline" onclick="billing.removeFromCart('${item.productId}')">Remove</button>
                    </div>
                </div>
            `).join('');
        }

        // Calculate totals
        const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const itemDiscounts = this.cart.reduce((sum, item) => sum + (item.discount || 0), 0);
        const cartDiscount = this.cartDiscount?.amount || 0;
        const totalDiscount = itemDiscounts + cartDiscount;
        const taxableAmount = Math.max(0, subtotal - totalDiscount);
        const tax = (taxableAmount * this.taxRate) / 100;
        const grandTotal = taxableAmount + tax;

        // Update display
        subtotalElement.textContent = window.ui.formatCurrency(subtotal);
        discountElement.textContent = window.ui.formatCurrency(totalDiscount);
        taxElement.textContent = window.ui.formatCurrency(tax);
        totalElement.textContent = window.ui.formatCurrency(grandTotal);

        // Update finalize button state
        document.getElementById('finalize-sale').disabled = this.cart.length === 0;
    }

    /**
     * Show discount modal
     */
    showDiscountModal() {
        const content = `
            <div class="form-group">
                <label class="form-label">Discount Type</label>
                <select id="discount-type" class="form-input">
                    <option value="percentage">Percentage</option>
                    <option value="fixed">Fixed Amount</option>
                </select>
            </div>
            <div class="form-group">
                <label for="discount-value" class="form-label">Discount Value</label>
                <input type="number" id="discount-value" class="form-input" step="0.01" min="0" required>
            </div>
            <div class="form-group">
                <label class="form-label">Apply To</label>
                <select id="discount-scope" class="form-input">
                    <option value="cart">Entire Cart</option>
                    <option value="item">Specific Item</option>
                </select>
            </div>
            <div id="item-select-container" class="form-group" style="display: none;">
                <label for="discount-item" class="form-label">Select Item</label>
                <select id="discount-item" class="form-input">
                    ${this.cart.map(item => `<option value="${item.productId}">${item.name}</option>`).join('')}
                </select>
            </div>
        `;

        const footer = `
            <button class="btn btn-secondary" onclick="ui.closeModal()">Cancel</button>
            <button class="btn btn-primary" onclick="billing.applyDiscount()">Apply Discount</button>
        `;

        window.ui.showModal('Apply Discount', content, footer);

        // Show/hide item selection based on scope
        document.getElementById('discount-scope').addEventListener('change', (e) => {
            const itemContainer = document.getElementById('item-select-container');
            itemContainer.style.display = e.target.value === 'item' ? 'block' : 'none';
        });
    }

    /**
     * Apply discount from modal
     */
    applyDiscount() {
        const type = document.getElementById('discount-type').value;
        const value = parseFloat(document.getElementById('discount-value').value);
        const scope = document.getElementById('discount-scope').value;

        if (isNaN(value) || value <= 0) {
            window.ui.showToast('Please enter a valid discount value', 'error');
            return;
        }

        if (scope === 'item') {
            const productId = document.getElementById('discount-item').value;
            this.applyItemDiscount(productId, type, value);
        } else {
            this.applyCartDiscount(type, value);
        }

        window.ui.closeModal();
    }

    /**
     * Clear cart
     */
    clearCart() {
        if (this.cart.length === 0) return;

        window.ui.showConfirmModal(
            'Clear Cart',
            'Are you sure you want to clear all items from the cart?',
            () => {
                this.cart = [];
                this.cartDiscount = null;
                this.updateCartDisplay();
                window.ui.showToast('Cart cleared', 'success');
            }
        );
    }

    /**
     * Finalize sale and process payment
     */
    finalizeSale() {
        if (this.cart.length === 0) {
            window.ui.showToast('Cart is empty', 'error');
            return;
        }

        // Check stock availability
        for (const item of this.cart) {
            const product = this.products.find(p => p.id === item.productId);
            if (product.stock < item.quantity) {
                window.ui.showToast(`Insufficient stock for ${product.name}. Only ${product.stock} available.`, 'error');
                return;
            }
        }

        const subtotal = this.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const itemDiscounts = this.cart.reduce((sum, item) => sum + (item.discount || 0), 0);
        const cartDiscount = this.cartDiscount?.amount || 0;
        const totalDiscount = itemDiscounts + cartDiscount;
        const taxableAmount = Math.max(0, subtotal - totalDiscount);
        const tax = (taxableAmount * this.taxRate) / 100;
        const grandTotal = taxableAmount + tax;

        // Create transaction
        const transaction = {
            id: window.dataLayer.generateId(),
            date: new Date().toISOString(),
            items: this.cart.map(item => ({
                productId: item.productId,
                name: item.name,
                sku: item.sku,
                price: item.price,
                quantity: item.quantity,
                discount: item.discount || 0,
                total: item.total
            })),
            subtotal: subtotal,
            discount: totalDiscount,
            tax: tax,
            total: grandTotal,
            paymentMethod: 'cash'
        };

        // Process transaction
        try {
            // Update inventory
            this.cart.forEach(item => {
                window.dataLayer.updateProductStock(item.productId, item.quantity);
            });

            // Save sale
            window.dataLayer.addSaleTransaction(transaction);

            // Show receipt
            this.showReceipt(transaction);

            // Clear cart
            this.cart = [];
            this.cartDiscount = null;
            this.updateCartDisplay();

            // Reload products to reflect updated stock
            this.loadProducts();
            this.renderProducts();

            window.ui.showToast('Sale completed successfully', 'success');
        } catch (error) {
            window.ui.showToast('Error processing sale: ' + error.message, 'error');
        }
    }

    /**
     * Show receipt modal
     */
    showReceipt(transaction) {
        const settings = window.dataLayer.getSettings();
        
        const content = `
            <div class="receipt">
                <h2>${settings.receiptHeader || 'Smart Grocery Store'}</h2>
                <p>Date: ${window.ui.formatDate(transaction.date)}</p>
                <p>Transaction ID: ${transaction.id}</p>
                
                <table>
                    ${transaction.items.map(item => `
                        <tr>
                            <td>${item.name} (${item.quantity}x)</td>
                            <td>${window.ui.formatCurrency(item.total)}</td>
                        </tr>
                    `).join('')}
                </table>
                
                <table>
                    <tr>
                        <td>Subtotal:</td>
                        <td>${window.ui.formatCurrency(transaction.subtotal)}</td>
                    </tr>
                    <tr>
                        <td>Discount:</td>
                        <td>-${window.ui.formatCurrency(transaction.discount)}</td>
                    </tr>
                    <tr>
                        <td>Tax (${this.taxRate}%):</td>
                        <td>${window.ui.formatCurrency(transaction.tax)}</td>
                    </tr>
                    <tr>
                        <td><strong>Total:</strong></td>
                        <td><strong>${window.ui.formatCurrency(transaction.total)}</strong></td>
                    </tr>
                </table>
                
                <p style="text-align: center; margin-top: 20px;">
                    Thank you for your purchase!
                </p>
            </div>
        `;

        const footer = `
            <button class="btn btn-secondary" onclick="ui.closeModal()">Close</button>
            <button class="btn btn-primary" onclick="billing.printReceipt()">Print Receipt</button>
        `;

        window.ui.showModal('Sale Receipt', content, footer, 'large');
    }

    /**
     * Print only the receipt content by opening a print window with receipt HTML & styles
     */
    printReceipt() {
        try {
            const receiptEl = document.querySelector('.modal-content .receipt');
            if (!receiptEl) {
                window.ui.showToast('No receipt found to print', 'error');
                return;
            }

            // Collect stylesheet links and style tags to preserve styling in print window
            const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
                .map(node => node.outerHTML)
                .join('\n');

            const printHTML = `<!doctype html>
                <html>
                <head>
                    <meta charset="utf-8">
                    <title>Receipt</title>
                    ${styles}
                    <style>
                        /* Ensure receipt prints nicely */
                        @media print {
                            body { -webkit-print-color-adjust: exact; }
                            .modal-content { box-shadow: none; }
                        }
                        /* Optional small adjustments for the print view */
                        body{margin:20px;}
                    </style>
                </head>
                <body>
                    ${receiptEl.outerHTML}
                </body>
                </html>`;

            const w = window.open('', '_blank', 'toolbar=0,location=0,menubar=0');
            if (!w) {
                window.ui.showToast('Unable to open print window. Please allow popups for this site.', 'error');
                return;
            }

            w.document.open();
            w.document.write(printHTML);
            w.document.close();
            w.focus();

            // Give the new window a moment to render styles, then call print
            setTimeout(() => {
                try {
                    w.print();
                    // Do not auto-close — let user finish print dialog. If desired, uncomment next line:
                    // w.close();
                } catch (err) {
                    console.error('Print failed', err);
                    window.ui.showToast('Print failed: ' + err.message, 'error');
                }
            }, 500);
        } catch (err) {
            console.error('printReceipt error', err);
            window.ui.showToast('Error preparing receipt for print', 'error');
        }
    }
}

// Create global billing instance
window.billing = new BillingSystem();
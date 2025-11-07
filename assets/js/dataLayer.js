/**
 * Data Layer - Handles loading, saving, and managing application data
 * Supports both initial JSON file loading and localStorage persistence
 */

class DataLayer {
    constructor() {
        this.storageKey = 'smartGroceryData';
        this.initialized = false;
    }

    /**
     * Initialize data layer - load from JSON files first, then use localStorage
     */
    async initialize() {
        if (this.initialized) return;

        try {
            // Try to load initial data from JSON files
            await this.loadInitialData();
            this.initialized = true;
        } catch (error) {
            console.warn('Failed to load initial data from JSON files:', error);
            // If JSON loading fails, try to load from localStorage
            this.loadFromLocalStorage();
            this.initialized = true;
        }
    }

    /**
     * Load initial data from JSON files
     */
    async loadInitialData() {
        try {
            const [products, sales, restocks, settings] = await Promise.all([
                this.fetchJSON('data/products.json'),
                this.fetchJSON('data/sales.json'),
                this.fetchJSON('data/restocks.json'),
                this.fetchJSON('data/settings.json')
            ]);

            const data = {
                products: products || [],
                sales: sales || [],
                restocks: restocks || [],
                settings: settings || this.getDefaultSettings(),
                lastUpdated: new Date().toISOString()
            };

            this.saveToLocalStorage(data);
            return data;
        } catch (error) {
            console.error('Error loading initial data:', error);
            throw error;
        }
    }

    /**
     * Fetch JSON file with error handling
     */
    async fetchJSON(url) {
        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            return await response.json();
        } catch (error) {
            console.warn(`Failed to fetch ${url}:`, error);
            return null;
        }
    }

    /**
     * Get default settings
     */
    getDefaultSettings() {
        return {
            taxPercent: 5.0,
            currency: 'INR',
            dateFormat: 'YYYY-MM-DD',
            receiptHeader: 'Smart Grocery Store',
            lowStockSound: false
        };
    }

    /**
     * Load data from localStorage
     */
    loadFromLocalStorage() {
        const stored = localStorage.getItem(this.storageKey);
        if (stored) {
            return JSON.parse(stored);
        }
        
        // If no stored data, create default structure
        const defaultData = {
            products: [],
            sales: [],
            restocks: [],
            settings: this.getDefaultSettings(),
            lastUpdated: new Date().toISOString()
        };
        
        this.saveToLocalStorage(defaultData);
        return defaultData;
    }

    /**
     * Save data to localStorage
     */
    saveToLocalStorage(data) {
        data.lastUpdated = new Date().toISOString();
        localStorage.setItem(this.storageKey, JSON.stringify(data));
    }

    /**
     * Get all data
     */
    getAllData() {
        const stored = localStorage.getItem(this.storageKey);
        return stored ? JSON.parse(stored) : this.loadFromLocalStorage();
    }

    /**
     * Save all data
     */
    saveAllData(data) {
        this.saveToLocalStorage(data);
    }

    // Product methods
    getProducts() {
        const data = this.getAllData();
        return data.products || [];
    }

    saveProducts(products) {
        const data = this.getAllData();
        data.products = products;
        this.saveToLocalStorage(data);
    }

    // Sales methods
    getSales() {
        const data = this.getAllData();
        return data.sales || [];
    }

    saveSales(sales) {
        const data = this.getAllData();
        data.sales = sales;
        this.saveToLocalStorage(data);
    }

    // Restocks methods
    getRestocks() {
        const data = this.getAllData();
        return data.restocks || [];
    }

    saveRestocks(restocks) {
        const data = this.getAllData();
        data.restocks = restocks;
        this.saveToLocalStorage(data);
    }

    // Settings methods
    getSettings() {
        const data = this.getAllData();
        return data.settings || this.getDefaultSettings();
    }

    saveSettings(settings) {
        const data = this.getAllData();
        data.settings = settings;
        this.saveToLocalStorage(data);
    }

    /**
     * Reset to sample data
     */
    async resetToSampleData() {
        await this.loadInitialData();
    }

    /**
     * Add a new sale transaction
     */
    addSaleTransaction(transaction) {
        const sales = this.getSales();
        transaction.id = this.generateId();
        transaction.date = new Date().toISOString();
        sales.push(transaction);
        this.saveSales(sales);
        return transaction;
    }

    /**
     * Add a new restock order
     */
    addRestockOrder(order) {
        const restocks = this.getRestocks();
        order.id = this.generateId();
        order.date = new Date().toISOString();
        order.status = 'completed';
        restocks.push(order);
        this.saveRestocks(restocks);
        return order;
    }

    /**
     * Generate a unique ID
     */
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    /**
     * Update product stock levels after sale
     */
    updateProductStock(productId, quantityChange) {
        const products = this.getProducts();
        const product = products.find(p => p.id === productId);
        
        if (product) {
            product.stock = Math.max(0, product.stock - quantityChange);
            this.saveProducts(products);
            return product;
        }
        return null;
    }

    /**
     * Update product stock after restock
     */
    restockProduct(productId, quantity) {
        const products = this.getProducts();
        const product = products.find(p => p.id === productId);
        
        if (product) {
            product.stock += quantity;
            this.saveProducts(products);
            return product;
        }
        return null;
    }

    /**
     * Get low stock products
     */
    getLowStockProducts() {
        const products = this.getProducts();
        return products.filter(product => 
            product.stock <= product.reorderThreshold && product.stock > 0
        );
    }

    /**
     * Get out of stock products
     */
    getOutOfStockProducts() {
        const products = this.getProducts();
        return products.filter(product => product.stock <= 0);
    }

    /**
     * Get today's sales data
     */
    getTodaysSales() {
        const sales = this.getSales();
        const today = new Date().toDateString();
        
        return sales.filter(sale => {
            const saleDate = new Date(sale.date).toDateString();
            return saleDate === today;
        });
    }

    /**
     * Get sales data for the last N days
     */
    getSalesLastNDays(days = 7) {
        const sales = this.getSales();
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);
        
        return sales.filter(sale => new Date(sale.date) >= cutoffDate);
    }

    /**
     * Get recent activity (sales and restocks)
     */
    getRecentActivity(limit = 10) {
        const sales = this.getSales();
        const restocks = this.getRestocks();
        
        // Combine sales and restocks into activity items
        const activities = [
            ...sales.map(sale => ({
                type: 'sale',
                date: sale.date,
                details: `Sale: ${sale.items.length} items, ${window.ui.formatCurrency(sale.total)}`
            })),
            ...restocks.map(restock => ({
                type: 'restock',
                date: restock.date,
                details: `Restock: ${restock.productName}, ${restock.quantity} units`
            }))
        ];
        
        // Sort by date descending
        return activities
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, limit);
    }

    /**
     * Get top selling products
     */
    getTopSellingProducts(limit = 5) {
        const sales = this.getSales();
        const productSales = {};
        
        sales.forEach(sale => {
            sale.items.forEach(item => {
                if (!productSales[item.productId]) {
                    productSales[item.productId] = {
                        productId: item.productId,
                        name: item.name,
                        totalQuantity: 0,
                        totalRevenue: 0
                    };
                }
                productSales[item.productId].totalQuantity += item.quantity;
                productSales[item.productId].totalRevenue += item.total;
            });
        });
        
        return Object.values(productSales)
            .sort((a, b) => b.totalQuantity - a.totalQuantity)
            .slice(0, limit);
    }
}

// Create global data layer instance
window.dataLayer = new DataLayer();
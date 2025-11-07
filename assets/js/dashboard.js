/**
 * Dashboard - Handles dashboard charts and statistics
 */

class Dashboard {
    constructor() {
        this.salesChart = null;
        this.stockChart = null;
    }

    /**
     * Initialize dashboard
     */
    init() {
        this.updateStats();
        this.renderCharts();
        this.renderTopProducts();
        this.renderRecentActivity();
    }

    /**
     * Update dashboard statistics
     */
    updateStats() {
        const todaySales = window.dataLayer.getTodaysSales();
        const totalSales = todaySales.reduce((sum, sale) => sum + sale.total, 0);
        const transactionCount = todaySales.length;
        const lowStockCount = window.dataLayer.getLowStockProducts().length;

        document.getElementById('today-sales').textContent = window.ui.formatCurrency(totalSales);
        document.getElementById('today-transactions').textContent = transactionCount;
        document.getElementById('low-stock-count').textContent = lowStockCount;
    }

    /**
     * Render sales and stock charts
     */
    renderCharts() {
        this.renderSalesChart();
        this.renderStockChart();
    }

    /**
     * Render sales chart for last 7 days
     */
    renderSalesChart() {
        const canvas = document.getElementById('sales-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const salesData = this.getSalesLast7Days();

        // Clear previous chart
        if (this.salesChart) {
            this.salesChart = null;
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Chart dimensions
        const padding = 40;
        const chartWidth = canvas.width - padding * 2;
        const chartHeight = canvas.height - padding * 2;

        // Find max value for scaling
        const maxSales = Math.max(...salesData.map(day => day.total), 1);

        // Draw axes
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        
        // Y-axis
        ctx.beginPath();
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, canvas.height - padding);
        ctx.stroke();

        // X-axis
        ctx.beginPath();
        ctx.moveTo(padding, canvas.height - padding);
        ctx.lineTo(canvas.width - padding, canvas.height - padding);
        ctx.stroke();

        // Draw grid lines and labels
        ctx.fillStyle = '#64748b';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';

        // Y-axis labels
        const ySteps = 5;
        for (let i = 0; i <= ySteps; i++) {
            const value = (maxSales / ySteps) * i;
            const y = canvas.height - padding - (chartHeight / ySteps) * i;
            
            ctx.beginPath();
            ctx.moveTo(padding - 5, y);
            ctx.lineTo(padding, y);
            ctx.stroke();

            ctx.fillText(window.ui.formatCurrency(value), padding - 10, y);
        }

        // X-axis labels and data points
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        
        const points = [];
        
        salesData.forEach((day, index) => {
            const x = padding + (chartWidth / (salesData.length - 1)) * index;
            const y = canvas.height - padding - (day.total / maxSales) * chartHeight;
            
            points.push({ x, y, total: day.total });

            // Draw label
            ctx.fillText(day.label, x, canvas.height - padding + 10);
        });

        // Draw line
        if (points.length > 1) {
            ctx.strokeStyle = '#2563eb';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(points[0].x, points[0].y);
            
            for (let i = 1; i < points.length; i++) {
                ctx.lineTo(points[i].x, points[i].y);
            }
            ctx.stroke();
        }

        // Draw points
        points.forEach(point => {
            ctx.fillStyle = '#2563eb';
            ctx.beginPath();
            ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
            ctx.fill();
            
            // Draw value above point
            ctx.fillStyle = '#1e293b';
            ctx.fillText(window.ui.formatCurrency(point.total), point.x, point.y - 20);
        });

        this.salesChart = { ctx, data: salesData };
    }

    /**
     * Render stock distribution chart
     */
    renderStockChart() {
        const canvas = document.getElementById('stock-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const stockData = this.getStockDistribution();

        // Clear previous chart
        if (this.stockChart) {
            this.stockChart = null;
        }

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Chart dimensions
        const centerX = canvas.width / 2;
        const centerY = canvas.height / 2;
        const radius = Math.min(centerX, centerY) - 40;

        let startAngle = 0;
        const total = stockData.reduce((sum, item) => sum + item.value, 0);

        // Colors for pie segments
        const colors = ['#2563eb', '#059669', '#d97706', '#dc2626', '#8b5cf6'];

        // Draw pie segments
        stockData.forEach((item, index) => {
            const sliceAngle = (item.value / total) * 2 * Math.PI;
            const endAngle = startAngle + sliceAngle;

            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, radius, startAngle, endAngle);
            ctx.closePath();

            ctx.fillStyle = colors[index % colors.length];
            ctx.fill();

            // Draw label
            const labelAngle = startAngle + sliceAngle / 2;
            const labelX = centerX + (radius * 0.7) * Math.cos(labelAngle);
            const labelY = centerY + (radius * 0.7) * Math.sin(labelAngle);

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 12px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(item.label, labelX, labelY);

            startAngle = endAngle;
        });

        // Draw legend
        const legendX = 20;
        let legendY = 20;

        stockData.forEach((item, index) => {
            ctx.fillStyle = colors[index % colors.length];
            ctx.fillRect(legendX, legendY, 15, 15);

            ctx.fillStyle = '#1e293b';
            ctx.font = '12px sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(`${item.label}: ${item.value} items`, legendX + 25, legendY);

            legendY += 20;
        });

        this.stockChart = { ctx, data: stockData };
    }

    /**
     * Get sales data for last 7 days
     */
    getSalesLast7Days() {
        const sales = window.dataLayer.getSalesLastNDays(7);
        const days = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateString = date.toISOString().split('T')[0];
            
            const daySales = sales.filter(sale => 
                sale.date.startsWith(dateString)
            );
            
            const total = daySales.reduce((sum, sale) => sum + sale.total, 0);
            
            days.push({
                date: dateString,
                label: date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
                total: total
            });
        }
        
        return days;
    }

    /**
     * Get stock distribution data
     */
    getStockDistribution() {
        const products = window.dataLayer.getProducts();
        
        const outOfStock = products.filter(p => p.stock === 0).length;
        const lowStock = products.filter(p => p.stock > 0 && p.stock <= 5).length;
        const mediumStock = products.filter(p => p.stock > 5 && p.stock <= 20).length;
        const highStock = products.filter(p => p.stock > 20).length;
        
        return [
            { label: 'Out of Stock', value: outOfStock },
            { label: 'Low Stock', value: lowStock },
            { label: 'Medium Stock', value: mediumStock },
            { label: 'High Stock', value: highStock }
        ].filter(item => item.value > 0);
    }

    /**
     * Render top selling products
     */
    renderTopProducts() {
        const container = document.getElementById('top-products-list');
        const topProducts = window.dataLayer.getTopSellingProducts(5);
        
        if (topProducts.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>No sales data available</p>
                </div>
            `;
            return;
        }

        container.innerHTML = topProducts.map(product => `
            <div class="top-product-item">
                <div class="product-name">${product.name}</div>
                <div class="product-stats">
                    <span class="quantity">${product.totalQuantity} sold</span>
                    <span class="revenue">${window.ui.formatCurrency(product.totalRevenue)}</span>
                </div>
            </div>
        `).join('');
    }

    /**
     * Render recent activity list
     */
    renderRecentActivity() {
        const container = document.getElementById('recent-activity-list');
        if (!container) return;

        const activities = window.dataLayer.getRecentActivity(10);
        
        if (activities.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <p>No recent activity</p>
                </div>
            `;
            return;
        }

        container.innerHTML = activities.map(activity => `
            <div class="activity-item ${activity.type}">
                <div class="activity-details">${activity.details}</div>
                <div class="activity-time">${window.ui.formatDate(activity.date)}</div>
            </div>
        `).join('');
    }
}

// Create global dashboard instance
window.dashboard = new Dashboard();
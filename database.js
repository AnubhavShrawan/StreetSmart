// Enhanced Database System for StreetsMart
class StreetsMartDatabase {
    constructor() {
        this.inventory = JSON.parse(localStorage.getItem('streetsmart_inventory')) || [];
        this.transactions = JSON.parse(localStorage.getItem('streetsmart_transactions')) || [];
        this.vendors = JSON.parse(localStorage.getItem('streetsmart_vendors')) || [];
        this.analytics = JSON.parse(localStorage.getItem('streetsmart_analytics')) || {};
        this.init();
    }

    init() {
        this.setupDefaultData();
        this.generateAnalytics();
    }

    // Inventory Management
    addInventoryItem(itemData) {
        const newItem = {
            id: this.generateId(),
            name: itemData.name,
            price: parseFloat(itemData.price),
            quantity: parseInt(itemData.quantity),
            category: itemData.category,
            description: itemData.description || '',
            supplier: itemData.supplier || '',
            barcode: itemData.barcode || '',
            minStock: parseInt(itemData.minStock) || 0,
            maxStock: parseInt(itemData.maxStock) || 1000,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            status: 'active'
        };

        this.inventory.push(newItem);
        this.saveInventory();
        this.updateAnalytics('inventory_added', newItem);
        return newItem;
    }

    updateInventoryItem(id, updates) {
        const index = this.inventory.findIndex(item => item.id === id);
        if (index !== -1) {
            this.inventory[index] = {
                ...this.inventory[index],
                ...updates,
                updatedAt: new Date().toISOString()
            };
            this.saveInventory();
            this.updateAnalytics('inventory_updated', this.inventory[index]);
            return this.inventory[index];
        }
        return null;
    }

    deleteInventoryItem(id) {
        const index = this.inventory.findIndex(item => item.id === id);
        if (index !== -1) {
            const deletedItem = this.inventory[index];
            this.inventory.splice(index, 1);
            this.saveInventory();
            this.updateAnalytics('inventory_deleted', deletedItem);
            return deletedItem;
        }
        return null;
    }

    searchInventory(query) {
        const searchTerm = query.toLowerCase();
        return this.inventory.filter(item => 
            item.name.toLowerCase().includes(searchTerm) ||
            item.category.toLowerCase().includes(searchTerm) ||
            item.description.toLowerCase().includes(searchTerm) ||
            item.supplier.toLowerCase().includes(searchTerm)
        );
    }

    getLowStockItems() {
        return this.inventory.filter(item => item.quantity <= item.minStock);
    }

    getInventoryValue() {
        return this.inventory.reduce((total, item) => total + (item.price * item.quantity), 0);
    }

    // Transaction Management
    addTransaction(transactionData) {
        const newTransaction = {
            id: this.generateId(),
            type: transactionData.type, // 'sale', 'purchase', 'payment', 'refund'
            amount: parseFloat(transactionData.amount),
            description: transactionData.description,
            customer: transactionData.customer || '',
            vendor: transactionData.vendor || '',
            paymentMethod: transactionData.paymentMethod || 'cash',
            upiId: transactionData.upiId || '',
            status: transactionData.status || 'pending',
            items: transactionData.items || [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.transactions.unshift(newTransaction);
        this.saveTransactions();
        this.updateAnalytics('transaction_added', newTransaction);
        return newTransaction;
    }

    processUPIPayment(paymentData) {
        const transaction = {
            type: 'payment',
            amount: parseFloat(paymentData.amount),
            description: `UPI Payment to ${paymentData.recipient}`,
            upiId: paymentData.recipient,
            paymentMethod: 'upi',
            status: 'processing'
        };

        // Simulate payment processing
        return new Promise((resolve) => {
            setTimeout(() => {
                const isSuccess = Math.random() > 0.1; // 90% success rate
                transaction.status = isSuccess ? 'completed' : 'failed';
                this.addTransaction(transaction);
                resolve({ success: isSuccess, transaction });
            }, 2000);
        });
    }

    getTransactionsByDateRange(startDate, endDate) {
        return this.transactions.filter(transaction => {
            const transactionDate = new Date(transaction.createdAt);
            return transactionDate >= startDate && transactionDate <= endDate;
        });
    }

    getTotalSales() {
        return this.transactions
            .filter(t => t.type === 'sale' && t.status === 'completed')
            .reduce((total, t) => total + t.amount, 0);
    }

    getTotalPayments() {
        return this.transactions
            .filter(t => t.type === 'payment' && t.status === 'completed')
            .reduce((total, t) => total + t.amount, 0);
    }

    // Analytics
    updateAnalytics(event, data) {
        const today = new Date().toISOString().split('T')[0];
        
        if (!this.analytics[today]) {
            this.analytics[today] = {
                inventoryChanges: 0,
                transactions: 0,
                sales: 0,
                payments: 0,
                newItems: 0,
                updatedItems: 0,
                deletedItems: 0
            };
        }

        switch (event) {
            case 'inventory_added':
                this.analytics[today].inventoryChanges++;
                this.analytics[today].newItems++;
                break;
            case 'inventory_updated':
                this.analytics[today].inventoryChanges++;
                this.analytics[today].updatedItems++;
                break;
            case 'inventory_deleted':
                this.analytics[today].inventoryChanges++;
                this.analytics[today].deletedItems++;
                break;
            case 'transaction_added':
                this.analytics[today].transactions++;
                if (data.type === 'sale') {
                    this.analytics[today].sales += data.amount;
                } else if (data.type === 'payment') {
                    this.analytics[today].payments += data.amount;
                }
                break;
        }

        this.saveAnalytics();
    }

    generateAnalytics() {
        const today = new Date();
        const last7Days = [];
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            const dateStr = date.toISOString().split('T')[0];
            last7Days.push({
                date: dateStr,
                ...this.analytics[dateStr] || {
                    inventoryChanges: 0,
                    transactions: 0,
                    sales: 0,
                    payments: 0
                }
            });
        }

        return last7Days;
    }

    getDashboardStats() {
        return {
            totalInventory: this.inventory.length,
            totalValue: this.getInventoryValue(),
            lowStockItems: this.getLowStockItems().length,
            totalSales: this.getTotalSales(),
            totalPayments: this.getTotalPayments(),
            recentTransactions: this.transactions.slice(0, 5),
            topCategories: this.getTopCategories(),
            salesTrend: this.generateAnalytics()
        };
    }

    getTopCategories() {
        const categoryCount = {};
        this.inventory.forEach(item => {
            categoryCount[item.category] = (categoryCount[item.category] || 0) + 1;
        });
        
        return Object.entries(categoryCount)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 5)
            .map(([category, count]) => ({ category, count }));
    }

    // Voice Command Integration
    processVoiceInventoryCommand(command, data) {
        const cmd = command.toLowerCase();
        
        if (cmd.includes('add') || cmd.includes('create')) {
            return this.addInventoryItem(data);
        } else if (cmd.includes('update') || cmd.includes('modify')) {
            return this.updateInventoryItem(data.id, data);
        } else if (cmd.includes('delete') || cmd.includes('remove')) {
            return this.deleteInventoryItem(data.id);
        } else if (cmd.includes('search') || cmd.includes('find')) {
            return this.searchInventory(data.query);
        } else if (cmd.includes('low stock')) {
            return this.getLowStockItems();
        }
        
        return null;
    }

    processVoiceTransactionCommand(command, data) {
        const cmd = command.toLowerCase();
        
        if (cmd.includes('payment') || cmd.includes('upi')) {
            return this.processUPIPayment(data);
        } else if (cmd.includes('transaction') || cmd.includes('sale')) {
            return this.addTransaction(data);
        } else if (cmd.includes('analytics') || cmd.includes('report')) {
            return this.getDashboardStats();
        }
        
        return null;
    }

    // Utility Methods
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    setupDefaultData() {
        if (this.inventory.length === 0) {
            const sampleItems = [
                { name: 'Laptop', price: 45000, quantity: 5, category: 'electronics', description: 'High-performance laptop', supplier: 'TechCorp' },
                { name: 'Smartphone', price: 25000, quantity: 10, category: 'electronics', description: 'Latest smartphone model', supplier: 'MobileWorld' },
                { name: 'T-Shirt', price: 500, quantity: 50, category: 'clothing', description: 'Cotton t-shirt', supplier: 'FashionStore' },
                { name: 'Book', price: 300, quantity: 25, category: 'books', description: 'Educational book', supplier: 'BookStore' },
                { name: 'Headphones', price: 2000, quantity: 15, category: 'electronics', description: 'Wireless headphones', supplier: 'AudioTech' }
            ];

            sampleItems.forEach(item => this.addInventoryItem(item));
        }
    }

    // Save methods
    saveInventory() {
        localStorage.setItem('streetsmart_inventory', JSON.stringify(this.inventory));
    }

    saveTransactions() {
        localStorage.setItem('streetsmart_transactions', JSON.stringify(this.transactions));
    }

    saveAnalytics() {
        localStorage.setItem('streetsmart_analytics', JSON.stringify(this.analytics));
    }

    // Export/Import functionality
    exportData() {
        return {
            inventory: this.inventory,
            transactions: this.transactions,
            vendors: this.vendors,
            analytics: this.analytics,
            exportDate: new Date().toISOString()
        };
    }

    importData(data) {
        if (data.inventory) this.inventory = data.inventory;
        if (data.transactions) this.transactions = data.transactions;
        if (data.vendors) this.vendors = data.vendors;
        if (data.analytics) this.analytics = data.analytics;
        
        this.saveInventory();
        this.saveTransactions();
        this.saveAnalytics();
    }
}

// Export for global access
window.StreetsMartDatabase = StreetsMartDatabase;

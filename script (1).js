// Enhanced Global state management with Database Integration
class AppState {
    constructor() {
        this.database = new StreetsMartDatabase();
        this.inventory = this.database.inventory;
        this.transactions = this.database.transactions;
        this.isVoiceActive = false;
        this.recognition = null;
        this.synthesis = window.speechSynthesis;
        this.currentTheme = localStorage.getItem('theme') || 'light';
        this.currentLanguage = localStorage.getItem('language') || 'en';
        this.voiceCommands = new Map();
        this.isListening = false;
        this.voiceMode = 'normal'; // 'normal', 'inventory', 'payment', 'analytics'
        
        this.init();
    }

    init() {
        this.setupVoiceRecognition();
        this.setupEventListeners();
        this.applyTheme();
        this.loadInventory();
        this.loadTransactions();
        this.generateSampleData();
    }

    // Enhanced Voice Bot Functionality with Multilingual Support
    setupVoiceRecognition() {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            this.recognition = new SpeechRecognition();
            this.recognition.continuous = false;
            this.recognition.interimResults = false;
            this.recognition.lang = this.getLanguageCode(this.currentLanguage);
            this.recognition.maxAlternatives = 1;

            this.recognition.onstart = () => {
                this.isVoiceActive = true;
                this.isListening = true;
                this.updateVoiceStatus('listening', this.getLocalizedText('listening'));
                this.updateVoiceButton(true);
                this.speak(this.getLocalizedText('voiceActivated'));
                console.log('Voice recognition started');
            };

            this.recognition.onresult = (event) => {
                let transcript = '';
                let confidence = 0;
                
                for (let i = event.resultIndex; i < event.results.length; i++) {
                    const result = event.results[i];
                    transcript += result[0].transcript;
                    confidence = result[0].confidence;
                }
                
                console.log('Voice input:', transcript, 'Confidence:', confidence);
                this.updateVoiceTranscript(transcript);
                
                // Process the command
                this.processVoiceCommand(transcript);
            };

            this.recognition.onerror = (event) => {
                console.error('Speech recognition error:', event.error);
                this.updateVoiceStatus('error', this.getLocalizedText('error') + ': ' + event.error);
                this.updateVoiceButton(false);
                
                // Don't auto-restart, let user click again
                if (event.error === 'not-allowed') {
                    this.speak('Microphone access denied. Please allow microphone access and try again.');
                }
            };

            this.recognition.onend = () => {
                this.isVoiceActive = false;
                this.isListening = false;
                this.updateVoiceStatus('idle', this.getLocalizedText('clickToStart'));
                this.updateVoiceButton(false);
                console.log('Voice recognition ended');
                
                // Auto-restart if user was listening
                if (this.isListening) {
                    setTimeout(() => {
                        this.startVoiceRecognition();
                    }, 1000);
                }
            };

            this.setupVoiceCommands();
        } else {
            console.warn('Speech recognition not supported');
            this.showVoiceNotSupported();
        }
    }

    showVoiceNotSupported() {
        const statusEl = document.getElementById('voiceStatus');
        if (statusEl) {
            statusEl.innerHTML = `
                <i class="fas fa-exclamation-triangle"></i>
                <p>Voice recognition not supported in this browser. Please use Chrome or Edge.</p>
            `;
        }
    }

    // Language support methods
    getLanguageCode(lang) {
        const languageCodes = {
            'en': 'en-US',
            'hi': 'hi-IN',
            'ta': 'ta-IN'
        };
        return languageCodes[lang] || 'en-US';
    }

    getLocalizedText(key) {
        const translations = {
            'en': {
                'listening': 'Listening... Speak now',
                'voiceActivated': 'Voice assistant activated. How can I help you?',
                'error': 'Error',
                'clickToStart': 'Click to start voice interaction',
                'inventoryAdded': 'Item added to inventory',
                'inventoryUpdated': 'Inventory updated',
                'inventoryDeleted': 'Item deleted from inventory',
                'paymentProcessed': 'Payment processed successfully',
                'searchResults': 'Search results found',
                'noResults': 'No results found',
                'voiceCommands': 'Available voice commands: add item, update inventory, delete item, search items, make payment, view analytics, change language',
                'languageChanged': 'Language changed successfully',
                'startVoiceCommands': 'Start Voice Commands',
                'stopVoiceCommands': 'Stop Voice Commands'
            },
            'hi': {
                'listening': 'सुन रहा हूं... बोलिए',
                'voiceActivated': 'आवाज सहायक सक्रिय। मैं आपकी कैसे मदद कर सकता हूं?',
                'error': 'त्रुटि',
                'clickToStart': 'आवाज शुरू करने के लिए क्लिक करें',
                'inventoryAdded': 'आइटम इन्वेंटरी में जोड़ा गया',
                'inventoryUpdated': 'इन्वेंटरी अपडेट की गई',
                'inventoryDeleted': 'आइटम इन्वेंटरी से हटा दिया गया',
                'paymentProcessed': 'भुगतान सफलतापूर्वक संसाधित',
                'searchResults': 'खोज परिणाम मिले',
                'noResults': 'कोई परिणाम नहीं मिला',
                'voiceCommands': 'उपलब्ध आवाज कमांड: आइटम जोड़ें, इन्वेंटरी अपडेट करें, आइटम हटाएं, आइटम खोजें, भुगतान करें, एनालिटिक्स देखें, भाषा बदलें',
                'languageChanged': 'भाषा सफलतापूर्वक बदली गई',
                'startVoiceCommands': 'आवाज़ कमांड शुरू करें',
                'stopVoiceCommands': 'आवाज़ कमांड रोकें'
            },
            'ta': {
                'listening': 'கேட்டுக்கொண்டிருக்கிறேன்... பேசுங்கள்',
                'voiceActivated': 'குரல் உதவியாளர் செயல்படுத்தப்பட்டது. நான் உங்களுக்கு எவ்வாறு உதவ முடியும்?',
                'error': 'பிழை',
                'clickToStart': 'குரலைத் தொடங்க கிளிக் செய்யுங்கள்',
                'inventoryAdded': 'பொருள் சரக்கில் சேர்க்கப்பட்டது',
                'inventoryUpdated': 'சரக்கு புதுப்பிக்கப்பட்டது',
                'inventoryDeleted': 'பொருள் சரக்கிலிருந்து நீக்கப்பட்டது',
                'paymentProcessed': 'கட்டணம் வெற்றிகரமாக செயல்படுத்தப்பட்டது',
                'searchResults': 'தேடல் முடிவுகள் கிடைத்தன',
                'noResults': 'முடிவுகள் எதுவும் கிடைக்கவில்லை',
                'voiceCommands': 'கிடைக்கும் குரல் கட்டளைகள்: பொருள் சேர், சரக்கு புதுப்பி, பொருள் நீக்கு, பொருட்களைத் தேடு, கட்டணம் செலுத்து, பகுப்பாய்வு பார், மொழி மாற்று',
                'languageChanged': 'மொழி வெற்றிகரமாக மாற்றப்பட்டது',
                'startVoiceCommands': 'குரல் கட்டளைகளைத் தொடங்கவும்',
                'stopVoiceCommands': 'குரல் கட்டளைகளை நிறுத்தவும்'
            }
        };
        return translations[this.currentLanguage][key] || translations['en'][key];
    }

    updateUIText() {
        // Update voice button text
        const voiceButtonText = document.getElementById('voiceButtonText');
        if (voiceButtonText) {
            voiceButtonText.textContent = this.getLocalizedText('startVoiceCommands');
        }
        
        // Update any other UI elements that need translation
        console.log('UI text updated for language:', this.currentLanguage);
    }

    // Setup comprehensive voice commands
    setupVoiceCommands() {
        // Inventory Management Commands
        this.voiceCommands.set('add item', () => this.handleAddItem());
        this.voiceCommands.set('add new item', () => this.handleAddItem());
        this.voiceCommands.set('add product', () => this.handleAddItem());
        this.voiceCommands.set('add inventory', () => this.handleAddItem());
        
        this.voiceCommands.set('update inventory', () => this.handleUpdateInventory());
        this.voiceCommands.set('update item', () => this.handleUpdateInventory());
        this.voiceCommands.set('modify inventory', () => this.handleUpdateInventory());
        
        this.voiceCommands.set('delete item', () => this.handleDeleteItem());
        this.voiceCommands.set('remove item', () => this.handleDeleteItem());
        this.voiceCommands.set('delete inventory', () => this.handleDeleteItem());
        
        this.voiceCommands.set('search items', () => this.handleSearchItems());
        this.voiceCommands.set('find item', () => this.handleSearchItems());
        this.voiceCommands.set('search inventory', () => this.handleSearchItems());
        
        // Payment Commands
        this.voiceCommands.set('make payment', () => this.handleMakePayment());
        this.voiceCommands.set('upi payment', () => this.handleMakePayment());
        this.voiceCommands.set('send money', () => this.handleMakePayment());
        this.voiceCommands.set('transfer money', () => this.handleMakePayment());
        
        // Analytics Commands
        this.voiceCommands.set('view analytics', () => this.handleViewAnalytics());
        this.voiceCommands.set('show analytics', () => this.handleViewAnalytics());
        this.voiceCommands.set('analytics dashboard', () => this.handleViewAnalytics());
        this.voiceCommands.set('view reports', () => this.handleViewAnalytics());
        
        // Language Commands
        this.voiceCommands.set('change language', () => this.handleChangeLanguage());
        this.voiceCommands.set('switch language', () => this.handleChangeLanguage());
        this.voiceCommands.set('set language', () => this.handleChangeLanguage());
        
        // Help Commands
        this.voiceCommands.set('help', () => this.handleHelp());
        this.voiceCommands.set('commands', () => this.handleHelp());
        this.voiceCommands.set('what can you do', () => this.handleHelp());
    }

    speak(text) {
        if (this.synthesis) {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 0.9;
            utterance.pitch = 1;
            utterance.lang = this.getLanguageCode(this.currentLanguage);
            this.synthesis.speak(utterance);
        }
    }

    startVoiceRecognition() {
        if (this.recognition) {
            try {
                this.recognition.start();
                this.updateVoiceButton(true);
                console.log('Starting voice recognition...');
            } catch (error) {
                console.error('Error starting voice recognition:', error);
                this.speak('Sorry, I could not start voice recognition. Please try again.');
            }
        } else {
            this.speak('Voice recognition is not available in this browser.');
        }
    }

    stopVoiceRecognition() {
        if (this.recognition && this.isListening) {
            this.recognition.stop();
            this.updateVoiceButton(false);
            console.log('Stopping voice recognition...');
        }
    }

    updateVoiceButton(isListening) {
        const voiceCommandBtn = document.getElementById('voiceCommandBtn');
        const voiceButtonText = document.getElementById('voiceButtonText');
        const voiceStatusIndicator = document.getElementById('voiceStatusIndicator');
        
        if (voiceCommandBtn && voiceButtonText && voiceStatusIndicator) {
            if (isListening) {
                voiceCommandBtn.classList.add('listening');
                voiceButtonText.textContent = this.getLocalizedText('stopVoiceCommands');
                voiceStatusIndicator.style.display = 'flex';
            } else {
                voiceCommandBtn.classList.remove('listening');
                voiceButtonText.textContent = this.getLocalizedText('startVoiceCommands');
                voiceStatusIndicator.style.display = 'none';
            }
        }
    }

    updateVoiceStatus(status, message) {
        const statusEl = document.getElementById('voiceStatus');
        const icon = statusEl.querySelector('i');
        const text = statusEl.querySelector('p');

        statusEl.className = `voice-status ${status}`;
        
        switch (status) {
            case 'listening':
                icon.className = 'fas fa-microphone';
                break;
            case 'error':
                icon.className = 'fas fa-exclamation-triangle';
                break;
            default:
                icon.className = 'fas fa-microphone-slash';
        }
        
        text.textContent = message;
    }

    updateVoiceTranscript(transcript) {
        const transcriptEl = document.getElementById('voiceTranscript');
        transcriptEl.innerHTML = `<p>${transcript}</p>`;
    }

    // Enhanced voice command processing with intelligent matching
    processVoiceCommand(command) {
        const cmd = command.toLowerCase().trim();
        console.log('Processing voice command:', cmd);
        
        // If we're in a guided process, handle the input
        if (this.currentProcess) {
            this.processVoiceGuidedInput(cmd);
            return;
        }
        
        // Check for exact matches first
        for (const [key, handler] of this.voiceCommands) {
            if (cmd.includes(key)) {
                console.log('Exact match found:', key);
                handler();
                return;
            }
        }
        
        // Intelligent command matching with fuzzy logic
        this.intelligentCommandMatching(cmd);
    }

    // Intelligent command matching with fuzzy logic
    intelligentCommandMatching(cmd) {
        const commandPatterns = {
            'add': ['add', 'create', 'new', 'insert'],
            'update': ['update', 'modify', 'change', 'edit'],
            'delete': ['delete', 'remove', 'remove', 'delete'],
            'search': ['search', 'find', 'look', 'seek'],
            'payment': ['payment', 'pay', 'upi', 'transfer', 'send'],
            'analytics': ['analytics', 'report', 'dashboard', 'stats'],
            'language': ['language', 'lang', 'change language', 'switch']
        };

        for (const [action, patterns] of Object.entries(commandPatterns)) {
            if (patterns.some(pattern => cmd.includes(pattern))) {
                this.handleAction(action, cmd);
                return;
            }
        }

        // Fallback to help
        this.speak(this.getLocalizedText('voiceCommands'));
    }

    handleAction(action, cmd) {
        switch (action) {
            case 'add':
                this.handleAddItem();
                break;
            case 'update':
                this.handleUpdateInventory();
                break;
            case 'delete':
                this.handleDeleteItem();
                break;
            case 'search':
                this.handleSearchItems();
                break;
            case 'payment':
                this.handleMakePayment();
                break;
            case 'analytics':
                this.handleViewAnalytics();
                break;
            case 'language':
                this.handleChangeLanguage();
                break;
            default:
                this.speak(this.getLocalizedText('voiceCommands'));
        }
    }

    // Enhanced voice command handlers with database integration
    handleAddItem() {
        this.voiceMode = 'inventory';
        this.speak('Please tell me the item details. What is the item name?');
        this.startVoiceGuidedProcess('add_item');
    }

    handleUpdateInventory() {
        this.voiceMode = 'inventory';
        this.speak('Please tell me which item to update and the new details');
        this.startVoiceGuidedProcess('update_item');
    }

    handleDeleteItem() {
        this.voiceMode = 'inventory';
        this.speak('Please tell me which item to delete');
        this.startVoiceGuidedProcess('delete_item');
    }

    handleSearchItems() {
        this.voiceMode = 'inventory';
        this.speak('What would you like to search for?');
        this.startVoiceGuidedProcess('search_items');
    }

    startVoiceGuidedProcess(processType) {
        this.currentProcess = processType;
        this.processData = {};
        this.processStep = 0;
    }

    processVoiceGuidedInput(transcript) {
        const cmd = transcript.toLowerCase().trim();
        
        switch (this.currentProcess) {
            case 'add_item':
                this.processAddItemVoice(cmd);
                break;
            case 'update_item':
                this.processUpdateItemVoice(cmd);
                break;
            case 'delete_item':
                this.processDeleteItemVoice(cmd);
                break;
            case 'search_items':
                this.processSearchItemsVoice(cmd);
                break;
            case 'make_payment':
                this.processPaymentVoice(cmd);
                break;
        }
    }

    processAddItemVoice(cmd) {
        switch (this.processStep) {
            case 0: // Item name
                this.processData.name = cmd;
                this.speak('What is the price of ' + cmd + '?');
                this.processStep++;
                break;
            case 1: // Price
                const price = parseFloat(cmd.replace(/[^\d.]/g, ''));
                if (!isNaN(price)) {
                    this.processData.price = price;
                    this.speak('How many items do you have?');
                    this.processStep++;
        } else {
                    this.speak('Please tell me a valid price');
                }
                break;
            case 2: // Quantity
                const quantity = parseInt(cmd.replace(/[^\d]/g, ''));
                if (!isNaN(quantity)) {
                    this.processData.quantity = quantity;
                    this.speak('What category is this item?');
                    this.processStep++;
                } else {
                    this.speak('Please tell me a valid quantity');
                }
                break;
            case 3: // Category
                this.processData.category = cmd;
                this.processData.description = 'Added via voice command';
                
                const newItem = this.database.addInventoryItem(this.processData);
                this.speak(this.getLocalizedText('inventoryAdded') + ': ' + newItem.name);
                this.loadInventory();
                this.resetVoiceProcess();
                break;
        }
    }

    processSearchItemsVoice(cmd) {
        const results = this.database.searchInventory(cmd);
        if (results.length > 0) {
            this.speak(this.getLocalizedText('searchResults') + ': ' + results.length + ' items found');
            this.displaySearchResults(results);
        } else {
            this.speak(this.getLocalizedText('noResults'));
        }
        this.resetVoiceProcess();
    }

    processDeleteItemVoice(cmd) {
        const results = this.database.searchInventory(cmd);
        if (results.length === 1) {
            const deletedItem = this.database.deleteInventoryItem(results[0].id);
            this.speak(this.getLocalizedText('inventoryDeleted') + ': ' + deletedItem.name);
            this.loadInventory();
        } else if (results.length > 1) {
            this.speak('Multiple items found. Please be more specific');
        } else {
            this.speak(this.getLocalizedText('noResults'));
        }
        this.resetVoiceProcess();
    }

    processPaymentVoice(cmd) {
        switch (this.processStep) {
            case 0: // UPI ID
                this.processData.recipient = cmd;
                this.speak('How much do you want to send?');
                this.processStep++;
                break;
            case 1: // Amount
                const amount = parseFloat(cmd.replace(/[^\d.]/g, ''));
                if (!isNaN(amount)) {
                    this.processData.amount = amount;
                    this.speak('Processing payment of ₹' + amount + ' to ' + this.processData.recipient);
                    this.processUPIPayment();
                } else {
                    this.speak('Please tell me a valid amount');
                }
                break;
        }
    }

    async processUPIPayment() {
        try {
            const result = await this.database.processUPIPayment(this.processData);
            if (result.success) {
                this.speak(this.getLocalizedText('paymentProcessed'));
            } else {
                this.speak('Payment failed. Please try again');
            }
        } catch (error) {
            this.speak('Payment error occurred');
        }
        this.resetVoiceProcess();
    }

    resetVoiceProcess() {
        this.currentProcess = null;
        this.processData = {};
        this.processStep = 0;
        this.voiceMode = 'normal';
    }

    displaySearchResults(results) {
        const grid = document.getElementById('inventoryGrid');
        if (!grid) return;

        grid.innerHTML = results.map(item => `
            <div class="inventory-item" data-id="${item.id}">
                <div class="item-header">
                    <div class="item-name">${item.name}</div>
                    <div class="item-category">${item.category}</div>
                </div>
                <div class="item-details">
                    <div class="item-detail">
                        <div class="item-detail-label">Price</div>
                        <div class="item-detail-value">₹${item.price.toFixed(2)}</div>
                    </div>
                    <div class="item-detail">
                        <div class="item-detail-label">Quantity</div>
                        <div class="item-detail-value">${item.quantity}</div>
                    </div>
                </div>
                <div class="item-actions">
                    <button class="item-btn edit" data-id="${item.id}">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="item-btn delete" data-id="${item.id}">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `).join('');

        // Add event listeners for edit and delete buttons
        this.attachInventoryItemListeners();
    }

    attachInventoryItemListeners() {
        console.log('Attaching inventory item listeners...');
        
        // Edit buttons
        const editButtons = document.querySelectorAll('.item-btn.edit');
        console.log('Found edit buttons:', editButtons.length);
        editButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const itemId = parseInt(e.target.closest('.item-btn').dataset.id);
                console.log('Edit button clicked for item ID:', itemId);
                this.editItem(itemId);
            });
        });

        // Delete buttons
        const deleteButtons = document.querySelectorAll('.item-btn.delete');
        console.log('Found delete buttons:', deleteButtons.length);
        deleteButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                const itemId = parseInt(e.target.closest('.item-btn').dataset.id);
                console.log('Delete button clicked for item ID:', itemId);
                this.deleteItem(itemId);
            });
        });
    }

    editItem(itemId) {
        const item = this.inventory.find(item => item.id === itemId);
        if (!item) {
            console.error('Item not found:', itemId);
            return;
        }

        console.log('Editing item:', item);
        
        // Pre-fill the add item form with existing data
        const modal = document.getElementById('addItemModal');
        if (modal) {
            modal.classList.add('active');
            
            // Pre-fill form fields
            const nameField = document.getElementById('itemName');
            const priceField = document.getElementById('itemPrice');
            const quantityField = document.getElementById('itemQuantity');
            const categoryField = document.getElementById('itemCategory');
            
            if (nameField) nameField.value = item.name;
            if (priceField) priceField.value = item.price;
            if (quantityField) quantityField.value = item.quantity;
            if (categoryField) categoryField.value = item.category;
            
            // Change form title to indicate editing
            const formTitle = modal.querySelector('h3');
            if (formTitle) {
                formTitle.textContent = 'Edit Item';
            }
            
            // Store the item ID for updating
            modal.dataset.editingId = itemId;
            
            this.speak(`Editing ${item.name}. Please update the details.`);
        }
    }

    deleteItem(itemId) {
        const item = this.inventory.find(item => item.id === itemId);
        if (!item) {
            console.error('Item not found:', itemId);
            return;
        }

        if (confirm(`Are you sure you want to delete "${item.name}"?`)) {
            const deletedItem = this.database.deleteInventoryItem(itemId);
            if (deletedItem) {
                this.inventory = this.database.inventory;
                this.loadInventory();
                this.speak(`${deletedItem.name} has been deleted from inventory.`);
                console.log('Item deleted:', deletedItem);
            } else {
                console.error('Failed to delete item');
                alert('Failed to delete item. Please try again.');
            }
        }
    }

    updateItem(itemId, itemData) {
        const updates = {
            name: itemData.name,
            price: parseFloat(itemData.price),
            quantity: parseInt(itemData.quantity),
            category: itemData.category
        };

        const updatedItem = this.database.updateInventoryItem(itemId, updates);
        if (updatedItem) {
            this.inventory = this.database.inventory;
            this.loadInventory();
            this.speak(`${updatedItem.name} has been updated successfully.`);
            console.log('Item updated:', updatedItem);
        } else {
            console.error('Failed to update item');
            alert('Failed to update item. Please try again.');
        }
    }

    displayInventory() {
        console.log('Displaying inventory...');
        const grid = document.getElementById('inventoryGrid');
        if (!grid) {
            console.error('Inventory grid not found');
            return;
        }

        console.log('Inventory items:', this.inventory.length);

        if (this.inventory.length === 0) {
            grid.innerHTML = `
                <div class="empty-inventory">
                    <i class="fas fa-box-open"></i>
                    <h3>No items in inventory</h3>
                    <p>Click "Add Item" to get started</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = this.inventory.map(item => `
            <div class="inventory-item" data-id="${item.id}">
                <div class="item-header">
                    <div class="item-name">${item.name}</div>
                    <div class="item-category">${item.category}</div>
                </div>
                <div class="item-details">
                    <div class="item-detail">
                        <div class="item-detail-label">Price</div>
                        <div class="item-detail-value">₹${item.price.toFixed(2)}</div>
                    </div>
                    <div class="item-detail">
                        <div class="item-detail-label">Quantity</div>
                        <div class="item-detail-value">${item.quantity}</div>
                    </div>
                </div>
                <div class="item-actions">
                    <button class="item-btn edit" data-id="${item.id}">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="item-btn delete" data-id="${item.id}">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `).join('');

        console.log('Inventory HTML generated, attaching listeners...');
        // Add event listeners for edit and delete buttons
        this.attachInventoryItemListeners();
    }

    handleMakePayment() {
        this.voiceMode = 'payment';
        this.speak('Please tell me the UPI ID to send money to');
        this.startVoiceGuidedProcess('make_payment');
    }

    handleViewAnalytics() {
        this.speak('Showing analytics dashboard');
        document.getElementById('analytics').scrollIntoView({ behavior: 'smooth' });
    }

    handleChangeLanguage() {
        this.speak('Available languages: English, Hindi, Tamil. Which language would you like?');
        // This would trigger a voice-guided language selection
    }

    handleHelp() {
        this.speak(this.getLocalizedText('voiceCommands'));
    }

    searchInventory(term) {
        const results = this.inventory.filter(item => 
            item.name.toLowerCase().includes(term.toLowerCase()) ||
            item.category.toLowerCase().includes(term.toLowerCase())
        );
        
        if (results.length > 0) {
            this.speak(`Found ${results.length} items matching ${term}`);
            this.filterInventoryDisplay(term);
        } else {
            this.speak(`No items found matching ${term}`);
        }
    }

    filterInventoryDisplay(term) {
        const items = document.querySelectorAll('.inventory-item');
        items.forEach(item => {
            const name = item.querySelector('.item-name').textContent.toLowerCase();
            const category = item.querySelector('.item-category').textContent.toLowerCase();
            const matches = name.includes(term.toLowerCase()) || category.includes(term.toLowerCase());
            item.style.display = matches ? 'block' : 'none';
        });
    }

    // UPI Payment Simulation
    async processPayment(paymentData) {
        const statusEl = document.getElementById('paymentStatus');
        const icon = statusEl.querySelector('.status-icon i');
        const title = statusEl.querySelector('h4');
        const description = statusEl.querySelector('p');

        // Simulate payment processing
        statusEl.className = 'payment-status processing';
        icon.className = 'fas fa-spinner fa-spin';
        title.textContent = 'Processing Payment...';
        description.textContent = 'Please wait while we process your payment';

        // Simulate API call delay
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Simulate success/failure (90% success rate)
        const isSuccess = Math.random() > 0.1;
        
        if (isSuccess) {
            statusEl.className = 'payment-status success';
            icon.className = 'fas fa-check-circle';
            title.textContent = 'Payment Successful!';
            description.textContent = `₹${paymentData.amount} sent to ${paymentData.recipient}`;
            
            // Add to transactions
            this.addTransaction({
                id: Date.now(),
                description: paymentData.description || `Payment to ${paymentData.recipient}`,
                amount: parseFloat(paymentData.amount),
                type: 'payment',
                status: 'completed',
                date: new Date().toISOString()
            });

            this.speak('Payment completed successfully');
        } else {
            statusEl.className = 'payment-status error';
            icon.className = 'fas fa-times-circle';
            title.textContent = 'Payment Failed';
            description.textContent = 'Please check your details and try again';
            
            this.speak('Payment failed. Please try again');
        }

        // Reset after 5 seconds
        setTimeout(() => {
            statusEl.className = 'payment-status';
            icon.className = 'fas fa-clock';
            title.textContent = 'Ready to Pay';
            description.textContent = 'Enter payment details to proceed';
        }, 5000);
    }

    // Database Management
    addItem(itemData) {
        const newItem = {
            id: Date.now(),
            name: itemData.name,
            price: parseFloat(itemData.price),
            quantity: parseInt(itemData.quantity),
            category: itemData.category,
            createdAt: new Date().toISOString()
        };

        this.inventory.push(newItem);
        this.saveInventory();
        this.loadInventory();
        this.speak(`Added ${newItem.name} to inventory`);
        console.log('Item added:', newItem);
    }

    updateItem(id, updates) {
        const index = this.inventory.findIndex(item => item.id === id);
        if (index !== -1) {
            this.inventory[index] = { ...this.inventory[index], ...updates };
            this.saveInventory();
            this.loadInventory();
        }
    }

    deleteItem(id) {
        this.inventory = this.inventory.filter(item => item.id !== id);
        this.saveInventory();
        this.loadInventory();
        this.speak('Item deleted from inventory');
    }

    addTransaction(transactionData) {
        this.transactions.unshift(transactionData);
        this.saveTransactions();
        this.loadTransactions();
    }

    saveInventory() {
        localStorage.setItem('inventory', JSON.stringify(this.inventory));
    }

    saveTransactions() {
        localStorage.setItem('transactions', JSON.stringify(this.transactions));
    }

    loadInventory() {
        const grid = document.getElementById('inventoryGrid');
        if (!grid) return;

        if (this.inventory.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-boxes" style="font-size: 3rem; color: var(--text-muted); margin-bottom: 1rem;"></i>
                    <h3>No items in inventory</h3>
                    <p>Add your first item to get started</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = this.inventory.map(item => `
            <div class="inventory-item" data-id="${item.id}">
                <div class="item-header">
                    <div class="item-name">${item.name}</div>
                    <div class="item-category">${item.category}</div>
                </div>
                <div class="item-details">
                    <div class="item-detail">
                        <div class="item-detail-label">Price</div>
                        <div class="item-detail-value">₹${item.price.toFixed(2)}</div>
                    </div>
                    <div class="item-detail">
                        <div class="item-detail-label">Quantity</div>
                        <div class="item-detail-value">${item.quantity}</div>
                    </div>
                </div>
                <div class="item-actions">
                    <button class="item-btn edit" data-id="${item.id}">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="item-btn delete" data-id="${item.id}">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </div>
        `).join('');

        // Add event listeners for edit and delete buttons
        this.attachInventoryItemListeners();
    }

    loadTransactions() {
        const list = document.getElementById('transactionsList');
        if (!list) return;

        if (this.transactions.length === 0) {
            list.innerHTML = `
                <div class="empty-state" style="padding: 2rem; text-align: center;">
                    <i class="fas fa-receipt" style="font-size: 3rem; color: var(--text-muted); margin-bottom: 1rem;"></i>
                    <h3>No transactions yet</h3>
                    <p>Your transactions will appear here</p>
                </div>
            `;
            return;
        }

        list.innerHTML = this.transactions.map(transaction => `
            <div class="transaction-item">
                <div class="transaction-info">
                    <div class="transaction-description">${transaction.description}</div>
                    <div class="transaction-date">${new Date(transaction.date).toLocaleDateString()}</div>
                </div>
                <div class="transaction-amount">₹${transaction.amount.toFixed(2)}</div>
                <div class="transaction-status ${transaction.status}">${transaction.status}</div>
            </div>
        `).join('');
    }

    generateSampleData() {
        if (this.inventory.length === 0) {
            const sampleItems = [
                { name: 'Laptop', price: 45000, quantity: 5, category: 'electronics' },
                { name: 'Smartphone', price: 25000, quantity: 10, category: 'electronics' },
                { name: 'T-Shirt', price: 500, quantity: 50, category: 'clothing' },
                { name: 'Book', price: 300, quantity: 25, category: 'books' },
                { name: 'Headphones', price: 2000, quantity: 15, category: 'electronics' }
            ];

            sampleItems.forEach(item => this.addItem(item));
        }

        if (this.transactions.length === 0) {
            const sampleTransactions = [
                {
                    id: Date.now() - 1000,
                    description: 'Payment to supplier',
                    amount: 50000,
                    type: 'payment',
                    status: 'completed',
                    date: new Date(Date.now() - 86400000).toISOString()
                },
                {
                    id: Date.now() - 2000,
                    description: 'Customer refund',
                    amount: 2500,
                    type: 'refund',
                    status: 'completed',
                    date: new Date(Date.now() - 172800000).toISOString()
                }
            ];

            sampleTransactions.forEach(transaction => this.addTransaction(transaction));
        }
    }

    // Theme Management
    toggleTheme() {
        this.currentTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.applyTheme();
        localStorage.setItem('theme', this.currentTheme);
    }

    applyTheme() {
        document.documentElement.setAttribute('data-theme', this.currentTheme);
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            const themeIcon = themeToggle.querySelector('i');
            if (themeIcon) {
        themeIcon.className = this.currentTheme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
            }
        }
    }

    // Event Listeners
    setupEventListeners() {
        // Voice bot controls
        const voiceBtn = document.getElementById('voiceBtn');
        if (voiceBtn) {
            voiceBtn.addEventListener('click', () => {
            if (this.isVoiceActive) {
                this.recognition.stop();
            } else {
                document.getElementById('voiceBot').classList.add('active');
                this.recognition.start();
            }
        });
        }

        document.getElementById('closeVoice').addEventListener('click', () => {
            document.getElementById('voiceBot').classList.remove('active');
            if (this.isVoiceActive) {
                this.recognition.stop();
            }
        });

        const startVoiceBtn = document.getElementById('startVoice');
        if (startVoiceBtn) {
            startVoiceBtn.addEventListener('click', () => {
            document.getElementById('voiceBot').classList.add('active');
            if (!this.isVoiceActive) {
                this.recognition.start();
            }
        });
        }

        // Theme toggle
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
            this.toggleTheme();
        });
        }

        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
                link.classList.add('active');
                
                const targetId = link.getAttribute('href').substring(1);
                const targetElement = document.getElementById(targetId);
                if (targetElement) {
                    targetElement.scrollIntoView({ behavior: 'smooth' });
                }
            });
        });

        // Login modal
        const loginBtn = document.getElementById('loginBtn');
        if (loginBtn) {
            loginBtn.addEventListener('click', () => {
                const modal = document.getElementById('loginModal');
                if (modal) {
                    modal.classList.add('active');
                    console.log('Login modal opened');
                } else {
                    console.error('Login modal not found');
                }
            });
        }

        // Close login modal button
        const closeLoginModalBtn = document.getElementById('closeLoginModal');
        if (closeLoginModalBtn) {
            closeLoginModalBtn.addEventListener('click', () => {
                const modal = document.getElementById('loginModal');
                if (modal) {
                    modal.classList.remove('active');
                    console.log('Login modal closed');
                }
            });
        }

        // Login form
        const loginForm = document.getElementById('loginForm');
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const email = document.getElementById('email').value;
                const password = document.getElementById('password').value;
                
                // Simple login simulation
                if (email && password) {
                    this.speak('Login successful! Welcome to StreetsMart');
                    const modal = document.getElementById('loginModal');
                    if (modal) {
                        modal.classList.remove('active');
                    }
                    // Reset form
                    e.target.reset();
                } else {
                    alert('Please fill in all fields');
                }
            });
        }

        // Add item modal
        const addItemBtn = document.getElementById('addItem');
        if (addItemBtn) {
            addItemBtn.addEventListener('click', () => {
                const modal = document.getElementById('addItemModal');
                if (modal) {
                    modal.classList.add('active');
                    console.log('Add item modal opened');
                } else {
                    console.error('Add item modal not found');
                }
            });
        }

        const closeModalBtn = document.getElementById('closeModal');
        if (closeModalBtn) {
            closeModalBtn.addEventListener('click', () => {
                const modal = document.getElementById('addItemModal');
                if (modal) {
                    modal.classList.remove('active');
                    console.log('Add item modal closed');
                }
            });
        }

        const cancelAddBtn = document.getElementById('cancelAdd');
        if (cancelAddBtn) {
            cancelAddBtn.addEventListener('click', () => {
                const modal = document.getElementById('addItemModal');
                if (modal) {
                    modal.classList.remove('active');
                    console.log('Add item modal cancelled');
                }
            });
        }

        // Add item form
        const addItemForm = document.getElementById('addItemForm');
        if (addItemForm) {
            addItemForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const itemData = {
                name: formData.get('itemName') || document.getElementById('itemName').value,
                price: formData.get('itemPrice') || document.getElementById('itemPrice').value,
                quantity: formData.get('itemQuantity') || document.getElementById('itemQuantity').value,
                category: formData.get('itemCategory') || document.getElementById('itemCategory').value
            };
            
                const modal = document.getElementById('addItemModal');
                const editingId = modal ? modal.dataset.editingId : null;
                
                if (editingId) {
                    // Update existing item
                    this.updateItem(editingId, itemData);
                    modal.dataset.editingId = '';
                } else {
                    // Add new item
            this.addItem(itemData);
                }
                
                if (modal) {
                    modal.classList.remove('active');
                }
            e.target.reset();
                
                // Reset form title
                const formTitle = modal ? modal.querySelector('h3') : null;
                if (formTitle) {
                    formTitle.textContent = 'Add New Item';
                }
            });
        }

        // Payment form
        document.getElementById('paymentForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const paymentData = {
                recipient: formData.get('recipient') || document.getElementById('recipient').value,
                amount: formData.get('amount') || document.getElementById('amount').value,
                description: formData.get('description') || document.getElementById('description').value
            };
            
            await this.processPayment(paymentData);
            e.target.reset();
        });

        // Transaction filter
        document.getElementById('transactionFilter').addEventListener('change', (e) => {
            this.filterTransactions(e.target.value);
        });

        // Get Started button
        document.getElementById('getStartedBtn').addEventListener('click', () => {
            this.speak('Welcome to StreetsMart! Let\'s get started with your sales management');
            document.getElementById('inventory').scrollIntoView({ behavior: 'smooth' });
        });

        // Learn More button
        document.getElementById('learnMoreBtn').addEventListener('click', () => {
            this.speak('Learn more about our analytics features');
            document.getElementById('analytics').scrollIntoView({ behavior: 'smooth' });
        });

        // Voice Command button
        const voiceCommandBtn = document.getElementById('voiceCommandBtn');
        const voiceButtonText = document.getElementById('voiceButtonText');
        const voiceStatusIndicator = document.getElementById('voiceStatusIndicator');
        
        if (voiceCommandBtn) {
            voiceCommandBtn.addEventListener('click', () => {
                if (this.isListening) {
                    this.stopVoiceRecognition();
                } else {
                    this.startVoiceRecognition();
                }
            });
        }

        // Language selector
        const languageSelect = document.getElementById('languageSelect');
        if (languageSelect) {
            languageSelect.value = this.currentLanguage;
            languageSelect.addEventListener('change', (e) => {
                this.currentLanguage = e.target.value;
                localStorage.setItem('language', this.currentLanguage);
                
                // Update recognition language if it exists
                if (this.recognition) {
                    this.recognition.lang = this.getLanguageCode(this.currentLanguage);
                }
                
                // Update UI text
                this.updateUIText();
                
                // Speak confirmation
                this.speak(this.getLocalizedText('languageChanged'));
                
                console.log('Language changed to:', this.currentLanguage);
            });
        }

        // View inventory button (if exists)
        const viewInventoryBtn = document.getElementById('viewInventory');
        if (viewInventoryBtn) {
            viewInventoryBtn.addEventListener('click', () => {
                document.getElementById('inventory').scrollIntoView({ behavior: 'smooth' });
            });
        }

        // Close modals when clicking outside
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                e.target.classList.remove('active');
                console.log('Modal closed by clicking outside');
            }
        });

        // Close modals with Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const activeModals = document.querySelectorAll('.modal.active');
                activeModals.forEach(modal => {
                    modal.classList.remove('active');
                    console.log('Modal closed with Escape key');
                });
            }
        });
    }

    filterTransactions(filter) {
        let filteredTransactions = this.transactions;
        const now = new Date();
        
        switch (filter) {
            case 'today':
                filteredTransactions = this.transactions.filter(t => {
                    const transactionDate = new Date(t.date);
                    return transactionDate.toDateString() === now.toDateString();
                });
                break;
            case 'week':
                const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                filteredTransactions = this.transactions.filter(t => new Date(t.date) >= weekAgo);
                break;
            case 'month':
                const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                filteredTransactions = this.transactions.filter(t => new Date(t.date) >= monthAgo);
                break;
        }
        
        this.displayFilteredTransactions(filteredTransactions);
    }

    displayFilteredTransactions(transactions) {
        const list = document.getElementById('transactionsList');
        if (!list) return;

        if (transactions.length === 0) {
            list.innerHTML = `
                <div class="empty-state" style="padding: 2rem; text-align: center;">
                    <i class="fas fa-receipt" style="font-size: 3rem; color: var(--text-muted); margin-bottom: 1rem;"></i>
                    <h3>No transactions found</h3>
                    <p>No transactions match the selected filter</p>
                </div>
            `;
            return;
        }

        list.innerHTML = transactions.map(transaction => `
            <div class="transaction-item">
                <div class="transaction-info">
                    <div class="transaction-description">${transaction.description}</div>
                    <div class="transaction-date">${new Date(transaction.date).toLocaleDateString()}</div>
                </div>
                <div class="transaction-amount">₹${transaction.amount.toFixed(2)}</div>
                <div class="transaction-status ${transaction.status}">${transaction.status}</div>
            </div>
        `).join('');
    }

    editItem(id) {
        const item = this.inventory.find(i => i.id === id);
        if (item) {
            const newName = prompt('Enter new name:', item.name);
            const newPrice = prompt('Enter new price:', item.price);
            const newQuantity = prompt('Enter new quantity:', item.quantity);
            
            if (newName && newPrice && newQuantity) {
                this.updateItem(id, {
                    name: newName,
                    price: parseFloat(newPrice),
                    quantity: parseInt(newQuantity)
                });
                this.speak(`Updated ${newName}`);
            }
        }
    }
}

// Initialize the application
const app = new AppState();

// Additional utility functions
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR'
    }).format(amount);
}

function formatDate(date) {
    return new Intl.DateTimeFormat('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    }).format(new Date(date));
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
            case 'k':
                e.preventDefault();
                const voiceBtn = document.getElementById('voiceBtn');
                if (voiceBtn) {
                    voiceBtn.click();
                }
                break;
            case 'n':
                e.preventDefault();
                document.getElementById('addItem').click();
                break;
        }
    }
    
    if (e.key === 'Escape') {
        document.querySelectorAll('.modal.active').forEach(modal => {
            modal.classList.remove('active');
        });
        document.getElementById('voiceBot').classList.remove('active');
    }
});

// Service Worker registration for offline functionality
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}

// Export for global access
window.app = app;

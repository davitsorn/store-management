// Sales Dashboard Script
class SalesDashboard {
    constructor() {
        this.invoices = JSON.parse(localStorage.getItem('invoices')) || [];
        this.quotations = JSON.parse(localStorage.getItem('quotations')) || [];
        this.invoiceCounter = parseInt(localStorage.getItem('invoiceCounter')) || 1000;
        this.quotationCounter = parseInt(localStorage.getItem('quotationCounter')) || 5000;
        this.currentViewId = null;
        this.currentViewType = null;
        this.isEditMode = false;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.displayDate();
        this.renderInvoiceTable();
        this.renderQuotationTable();
        this.renderSaleStatusTable('all');
    }

    setupEventListeners() {
        // Tab Navigation
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.closest('.tab-btn')));
        });

        // Invoice Events
        document.getElementById('newInvoiceBtn').addEventListener('click', () => this.toggleInvoiceForm(true));
        document.getElementById('cancelInvoiceBtn').addEventListener('click', () => this.toggleInvoiceForm(false));
        document.getElementById('submitInvoiceBtn').addEventListener('click', () => this.submitInvoice());
        
        // Invoice Product Management
        document.getElementById('invoiceAddProductBtn').addEventListener('click', () => this.addInvoiceProduct());
        
        // Event delegation for product row actions and calculations
        document.getElementById('invoiceProductsList').addEventListener('input', (e) => {
            if (e.target.classList.contains('product-name') || 
                e.target.classList.contains('product-qty') || 
                e.target.classList.contains('product-price')) {
                this.calculateInvoiceTotals();
            }
        });
        
        document.getElementById('invoiceProductsList').addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-remove-product')) {
                e.target.closest('.product-item').remove();
                this.calculateInvoiceTotals();
            }
        });

        // Quotation Events
        document.getElementById('newQuotationBtn').addEventListener('click', () => this.toggleQuotationForm(true));
        document.getElementById('cancelQuotationBtn').addEventListener('click', () => this.toggleQuotationForm(false));
        document.getElementById('submitQuotationBtn').addEventListener('click', () => this.submitQuotation());

        // Auto-calculate quotation amount
        document.getElementById('quotationQty').addEventListener('input', () => this.calculateQuotationAmount());
        document.getElementById('quotationPrice').addEventListener('input', () => this.calculateQuotationAmount());

        // Sale Status Filter Buttons
        document.querySelectorAll('.status-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.filterSalesByStatus(e.target.closest('.status-btn')));
        });
    }

    displayDate() {
        const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
        const date = new Date().toLocaleDateString('en-US', options);
        document.getElementById('dateDisplay').textContent = date;
    }

    switchTab(btn) {
        // Remove active class from all buttons and contents
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

        // Add active class to clicked button and corresponding content
        btn.classList.add('active');
        const tabName = btn.dataset.tab;
        document.getElementById(tabName).classList.add('active');
    }

    // Invoice Methods
    toggleInvoiceForm(show) {
        const form = document.getElementById('invoiceForm');
        form.style.display = show ? 'block' : 'none';
        if (show) {
            this.setInvoiceDefaults();
        } else {
            this.resetInvoiceForm();
        }
    }

    setInvoiceDefaults() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('invoiceDate').value = today;
        
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 30);
        document.getElementById('invoiceDueDate').value = dueDate.toISOString().split('T')[0];
        
        this.invoiceCounter++;
        document.getElementById('invoiceNumber').value = `INV-${this.invoiceCounter}`;
        document.getElementById('invoicePaymentStatus').value = 'Pending';
        document.getElementById('invoiceSaleStatus').value = 'Pending';
        
        // Clear products list and add one empty row
        document.getElementById('invoiceProductsList').innerHTML = '';
        this.addInvoiceProduct();
    }

    addInvoiceProduct() {
        const productsList = document.getElementById('invoiceProductsList');
        const productItem = document.createElement('div');
        productItem.className = 'product-item';
        productItem.innerHTML = `
            <div class="grid grid-cols-6 gap-2 p-3 bg-gray-50 border rounded items-center">
                <input type="text" class="product-name p-2 border rounded" placeholder="Product Name">
                <input type="number" class="product-qty p-2 border rounded" placeholder="Qty" min="1" value="1">
                <input type="number" class="product-price p-2 border rounded" placeholder="Price" min="0" step="0.01" value="0">
                <input type="number" class="product-cost p-2 border rounded" placeholder="Cost" min="0" step="0.01" value="0">
                <input type="number" class="product-amount p-2 border rounded bg-gray-100" placeholder="Amount" readonly>
                <button type="button" class="btn-remove-product px-3 py-2 bg-red-500 text-white rounded hover:bg-red-600 text-sm">Remove</button>
            </div>
        `;
        productsList.appendChild(productItem);
    }

    calculateInvoiceTotals() {
        let total = 0;
        document.querySelectorAll('.product-item').forEach(item => {
            const qty = parseFloat(item.querySelector('.product-qty').value) || 0;
            const price = parseFloat(item.querySelector('.product-price').value) || 0;
            const amount = (qty * price).toFixed(2);
            item.querySelector('.product-amount').value = amount;
            total += parseFloat(amount);
        });
        document.getElementById('invoiceTotalAmount').value = total.toFixed(2);
    }

    calculateInvoiceAmount() {
        const qty = parseFloat(document.getElementById('invoiceQty').value) || 0;
        const price = parseFloat(document.getElementById('invoicePrice').value) || 0;
        const amount = (qty * price).toFixed(2);
        document.getElementById('invoiceAmount').value = amount;
    }

    resetInvoiceForm() {
        const form = document.getElementById('invoiceForm');
        form.querySelectorAll('input, textarea, select').forEach(field => {
            if (!field.readOnly) field.value = '';
        });
        // Clear product list
        document.getElementById('invoiceProductsList').innerHTML = '';
        document.getElementById('invoiceTotalAmount').value = '0.00';
    }

    submitInvoice() {
        // Collect all products from the form
        const products = [];
        document.querySelectorAll('.product-item').forEach(item => {
            const name = item.querySelector('.product-name').value.trim();
            const qty = parseFloat(item.querySelector('.product-qty').value) || 0;
            const price = parseFloat(item.querySelector('.product-price').value) || 0;
            const cost = parseFloat(item.querySelector('.product-cost').value) || 0;
            const amount = (qty * price).toFixed(2);
            
            if (name && qty >= 0 && price >= 0) {
                products.push({
                    name,
                    quantity: qty,
                    price: parseFloat(price),
                    cost: parseFloat(cost),
                    amount: parseFloat(amount)
                });
            }
        });

        // Validate
        if (!document.getElementById('invoiceCustomer').value) {
            alert('Please enter customer name');
            return;
        }
        if (products.length === 0) {
            alert('Please add at least one product to the invoice');
            return;
        }

        // Calculate total amount
        const totalAmount = products.reduce((sum, p) => sum + p.amount, 0).toFixed(2);

        const invoiceData = {
            id: Date.now(),
            number: document.getElementById('invoiceNumber').value,
            customer: document.getElementById('invoiceCustomer').value,
            email: document.getElementById('invoiceEmail').value,
            products: products,
            totalAmount: parseFloat(totalAmount),
            date: document.getElementById('invoiceDate').value,
            dueDate: document.getElementById('invoiceDueDate').value,
            notes: document.getElementById('invoiceNotes').value,
            status: document.getElementById('invoicePaymentStatus').value,
            saleStatus: document.getElementById('invoiceSaleStatus').value
        };

        this.invoices.unshift(invoiceData);
        localStorage.setItem('invoices', JSON.stringify(this.invoices));
        localStorage.setItem('invoiceCounter', this.invoiceCounter.toString());

        this.renderInvoiceTable();
        this.renderSaleStatusTable('all');
        this.toggleInvoiceForm(false);
        alert('Invoice created successfully!');
    }

    deleteInvoice(id) {
        if (confirm('Are you sure you want to delete this invoice?')) {
            this.invoices = this.invoices.filter(inv => inv.id !== id);
            localStorage.setItem('invoices', JSON.stringify(this.invoices));
            this.renderInvoiceTable();
            this.renderSaleStatusTable('all');
        }
    }

    renderInvoiceTable() {
        const tbody = document.getElementById('invoiceTableBody');
        const emptyState = document.getElementById('invoiceEmpty');
        const table = document.getElementById('invoiceTable');

        if (this.invoices.length === 0) {
            tbody.innerHTML = '';
            table.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        table.style.display = 'table';
        emptyState.style.display = 'none';

        tbody.innerHTML = this.invoices.map(inv => {
            // Handle both old single-product and new multi-product formats
            let productDisplay = '';
            let totalAmount = 0;
            
            if (inv.products && Array.isArray(inv.products)) {
                // New format: multiple products
                const productNames = inv.products.map(p => p.name).join(', ');
                productDisplay = productNames.length > 30 ? productNames.substring(0, 27) + '...' : productNames;
                totalAmount = inv.totalAmount || inv.products.reduce((sum, p) => sum + p.amount, 0);
            } else {
                // Old format: single product (for backward compatibility)
                productDisplay = inv.product || '';
                totalAmount = parseFloat(inv.amount) || 0;
            }
            
            return `
                <tr>
                    <td><strong>${inv.number}</strong></td>
                    <td>${inv.customer}</td>
                    <td>${productDisplay}</td>
                    <td>$${totalAmount.toFixed(2)}</td>
                    <td>${this.formatDate(inv.date)}</td>
                    <td><span class="status-badge status-${inv.status.toLowerCase()}">${inv.status}</span></td>
                    <td><span class="status-badge status-${(inv.saleStatus || 'Pending').toLowerCase()}">${inv.saleStatus || 'Pending'}</span></td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn-view" onclick="dashboard.viewInvoice(${inv.id})">View</button>
                            <button class="btn-edit" onclick="dashboard.printInvoice(${inv.id})">🖨️ Print</button>
                            <button class="btn-delete" onclick="dashboard.deleteInvoice(${inv.id})">Delete</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }

    viewInvoice(id) {
        const invoice = this.invoices.find(inv => inv.id === id);
        if (!invoice) return;
        
        this.currentViewId = id;
        this.currentViewType = 'invoice';
        this.isEditMode = false;
        
        const modal = document.getElementById('detailModal');
        const content = document.getElementById('detailContent');
        document.getElementById('detailModalTitle').textContent = `Invoice #${invoice.number}`;
        
        content.innerHTML = `
            <div class="space-y-4">
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Invoice Number</label>
                        <input type="text" id="detail-number" value="${invoice.number}" readonly class="w-full mt-1 p-2 border rounded bg-gray-100" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Payment Status</label>
                        <select id="detail-status" class="w-full mt-1 p-2 border rounded" disabled style="background-color: #f3f4f6;">
                            <option value="Pending" ${invoice.status === 'Pending' ? 'selected' : ''}>Pending</option>
                            <option value="Paid" ${invoice.status === 'Paid' ? 'selected' : ''}>Paid</option>
                            <option value="Due" ${invoice.status === 'Due' ? 'selected' : ''}>Due</option>
                            <option value="Return" ${invoice.status === 'Return' ? 'selected' : ''}>Return</option>
                        </select>
                    </div>
                </div>

                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Sale Status</label>
                        <select id="detail-saleStatus" class="w-full mt-1 p-2 border rounded" disabled style="background-color: #f3f4f6;">
                            <option value="Pending" ${(invoice.saleStatus || 'Pending') === 'Pending' ? 'selected' : ''}>Pending</option>
                            <option value="Complete" ${(invoice.saleStatus || 'Pending') === 'Complete' ? 'selected' : ''}>Complete</option>
                            <option value="Return" ${(invoice.saleStatus || 'Pending') === 'Return' ? 'selected' : ''}>Return</option>
                        </select>
                    </div>
                    <div></div>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Invoice Date</label>
                        <input type="date" id="detail-date" value="${invoice.date}" class="w-full mt-1 p-2 border rounded" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Due Date</label>
                        <input type="date" id="detail-dueDate" value="${invoice.dueDate}" class="w-full mt-1 p-2 border rounded" />
                    </div>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Customer Name</label>
                        <input type="text" id="detail-customer" value="${invoice.customer}" class="w-full mt-1 p-2 border rounded" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Email</label>
                        <input type="email" id="detail-email" value="${invoice.email}" class="w-full mt-1 p-2 border rounded" />
                    </div>
                </div>
                
                <div class="grid grid-cols-3 gap-4">
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Product</label>
                        <input type="text" id="detail-product" value="${invoice.product || ''}" class="w-full mt-1 p-2 border rounded" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Quantity</label>
                        <input type="number" id="detail-qty" value="${invoice.quantity || ''}" class="w-full mt-1 p-2 border rounded" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Unit Price</label>
                        <input type="number" id="detail-price" value="${
                            invoice.products ? 
                                '' : 
                                (invoice.amount && invoice.quantity ? (invoice.amount / invoice.quantity).toFixed(2) : '')
                        }" class="w-full mt-1 p-2 border rounded" />
                    </div>
                </div>
                
                ${invoice.products && Array.isArray(invoice.products) ? `
                <div>
                    <label class="block text-sm font-semibold text-gray-700 mb-3">Products</label>
                    <div id="detail-products-list" style="max-height: 250px; overflow-y: auto; border: 1px solid #ddd; border-radius: 0.375rem; padding: 12px;">
                        ${invoice.products.map((product, index) => `
                            <div class="detail-product-item" data-index="${index}" style="display: grid; grid-template-columns: 1fr 120px 120px 100px 80px; gap: 8px; padding: 8px; align-items: center; border-bottom: 1px solid #eee;">
                                <input type="text" class="detail-product-name p-2 border rounded" value="${product.name}" style="width: 100%;">
                                <input type="number" class="detail-product-qty p-2 border rounded" value="${product.quantity}" min="1" style="width: 100%;">
                                <input type="number" class="detail-product-price p-2 border rounded" value="${product.price}" min="0" step="0.01" style="width: 100%;">
                                <input type="number" class="detail-product-cost p-2 border rounded" value="${product.cost || 0}" min="0" step="0.01" style="width: 100%;">
                                <button type="button" class="detail-remove-product px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-xs" onclick="dashboard.removeDetailProduct(${index})">Remove</button>
                            </div>
                        `).join('')}
                    </div>
                    <button type="button" id="detail-add-product-btn" class="mt-3 px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm" onclick="dashboard.addDetailProduct()">+ Add Product</button>
                </div>
                ` : ''}
                
                <div>
                    <label class="block text-sm font-semibold text-gray-700">Total Amount</label>
                    <input type="number" id="detail-amount" value="${
                        invoice.products ? 
                            invoice.totalAmount : 
                            (invoice.amount || '')
                    }" readonly class="w-full mt-1 p-2 border rounded bg-gray-100 font-bold" />
                </div>
                
                <div>
                    <label class="block text-sm font-semibold text-gray-700">Notes</label>
                    <textarea id="detail-notes" class="w-full mt-1 p-2 border rounded" rows="3">${invoice.notes}</textarea>
                </div>
            </div>
        `;
        
        this.disableDetailInputs();
        modal.classList.remove('hidden');
    }

    // Quotation Methods
    toggleQuotationForm(show) {
        const form = document.getElementById('quotationForm');
        form.style.display = show ? 'block' : 'none';
        if (show) {
            this.setQuotationDefaults();
        } else {
            this.resetQuotationForm();
        }
    }

    setQuotationDefaults() {
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('quotationDate').value = today;
        
        const validUntil = new Date();
        validUntil.setDate(validUntil.getDate() + 14);
        document.getElementById('quotationValidUntil').value = validUntil.toISOString().split('T')[0];
        
        this.quotationCounter++;
        document.getElementById('quotationNumber').value = `QUOT-${this.quotationCounter}`;
        document.getElementById('quotationStatus').value = 'Pending';
    }

    calculateQuotationAmount() {
        const qty = parseFloat(document.getElementById('quotationQty').value) || 0;
        const price = parseFloat(document.getElementById('quotationPrice').value) || 0;
        const amount = (qty * price).toFixed(2);
        document.getElementById('quotationAmount').value = amount;
    }

    resetQuotationForm() {
        document.getElementById('quotationForm').querySelectorAll('input, textarea').forEach(field => {
            if (!field.readOnly) field.value = '';
        });
    }

    submitQuotation() {
        const quotationData = {
            id: Date.now(),
            number: document.getElementById('quotationNumber').value,
            client: document.getElementById('quotationClient').value,
            email: document.getElementById('quotationEmail').value,
            product: document.getElementById('quotationProduct').value,
            quantity: document.getElementById('quotationQty').value,
            amount: document.getElementById('quotationAmount').value,
            date: document.getElementById('quotationDate').value,
            validUntil: document.getElementById('quotationValidUntil').value,
            description: document.getElementById('quotationDescription').value,
            status: document.getElementById('quotationStatus').value
        };

        // Validate
        if (!quotationData.client || !quotationData.product || !quotationData.amount) {
            alert('Please fill in all required fields');
            return;
        }

        this.quotations.unshift(quotationData);
        localStorage.setItem('quotations', JSON.stringify(this.quotations));
        localStorage.setItem('quotationCounter', this.quotationCounter.toString());

        this.renderQuotationTable();
        this.toggleQuotationForm(false);
        alert('Quotation created successfully!');
    }

    deleteQuotation(id) {
        if (confirm('Are you sure you want to delete this quotation?')) {
            this.quotations = this.quotations.filter(quot => quot.id !== id);
            localStorage.setItem('quotations', JSON.stringify(this.quotations));
            this.renderQuotationTable();
        }
    }

    acceptQuotation(id) {
        const quotation = this.quotations.find(quot => quot.id === id);
        if (quotation) {
            const oldStatus = quotation.status;
            quotation.status = 'Confirmed';
            localStorage.setItem('quotations', JSON.stringify(this.quotations));
            
            // Convert quotation to invoice
            if (oldStatus !== 'Confirmed') {
                this.convertQuotationToInvoice(quotation);
            }
            
            this.renderQuotationTable();
            alert('Quotation confirmed and converted to invoice!');
        }
    }

    convertQuotationToInvoice(quotation) {
        // Generate new invoice number
        this.invoiceCounter++;
        const invoiceNumber = `INV-${this.invoiceCounter}`;
        
        // Create invoice from quotation
        const invoiceData = {
            id: Date.now(),
            number: invoiceNumber,
            customer: quotation.client,
            email: quotation.email,
            products: [{
                name: quotation.product,
                quantity: parseFloat(quotation.quantity),
                price: parseFloat(quotation.amount) / parseFloat(quotation.quantity),
                amount: parseFloat(quotation.amount)
            }],
            totalAmount: parseFloat(quotation.amount),
            date: quotation.date,
            dueDate: quotation.validUntil,
            notes: `Converted from Quotation: ${quotation.number}`,
            status: 'Pending',
            saleStatus: 'Pending',
            quotationReference: quotation.number
        };

        this.invoices.unshift(invoiceData);
        localStorage.setItem('invoices', JSON.stringify(this.invoices));
        localStorage.setItem('invoiceCounter', this.invoiceCounter.toString());

        this.renderInvoiceTable();
        this.renderSaleStatusTable('all');
    }

    renderQuotationTable() {
        const tbody = document.getElementById('quotationTableBody');
        const emptyState = document.getElementById('quotationEmpty');
        const table = document.getElementById('quotationTable');

        if (this.quotations.length === 0) {
            tbody.innerHTML = '';
            table.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        table.style.display = 'table';
        emptyState.style.display = 'none';

        tbody.innerHTML = this.quotations.map(quot => {
            const statusColor = quot.status === 'Pending' ? '#f59e0b' : 
                               quot.status === 'Confirmed' ? '#10b981' : '#ef4444';
            
            return `
            <tr>
                <td><strong>${quot.number}</strong></td>
                <td>${quot.client}</td>
                <td>${quot.product}</td>
                <td>${quot.quantity}</td>
                <td>$${parseFloat(quot.amount).toFixed(2)}</td>
                <td>${this.formatDate(quot.date)}</td>
                <td>${this.formatDate(quot.validUntil)}</td>
                <td><span style="padding: 4px 12px; background: ${statusColor}; color: white; border-radius: 4px; font-weight: 500;">${quot.status === 'Pending' ? '⏳ Pending' : quot.status === 'Confirmed' ? '✓ Confirmed' : '✕ Rejected'}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-view" onclick="dashboard.viewQuotation(${quot.id})">✏️ Edit</button>
                        <button class="btn-edit" onclick="dashboard.printQuotation(${quot.id})">🖨️ Print</button>
                        <button class="btn-delete" onclick="dashboard.deleteQuotation(${quot.id})">Delete</button>
                    </div>
                </td>
            </tr>
        `}).join('');
    }

    viewQuotation(id) {
        const quotation = this.quotations.find(quot => quot.id === id);
        if (!quotation) return;
        
        this.currentViewId = id;
        this.currentViewType = 'quotation';
        this.isEditMode = false;
        
        const modal = document.getElementById('detailModal');
        const content = document.getElementById('detailContent');
        document.getElementById('detailModalTitle').textContent = `Quotation #${quotation.number}`;
        
        content.innerHTML = `
            <div class="space-y-4">
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Quotation Number</label>
                        <input type="text" id="detail-number" value="${quotation.number}" readonly class="w-full mt-1 p-2 border rounded bg-gray-100" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Status</label>
                        <select id="detail-status" class="w-full mt-1 p-2 border rounded" style="font-weight: 500;">
                            <option value="Pending" ${quotation.status === 'Pending' ? 'selected' : ''}>⏳ Pending</option>
                            <option value="Confirmed" ${quotation.status === 'Confirmed' ? 'selected' : ''}>✓ Confirmed</option>
                            <option value="Rejected" ${quotation.status === 'Rejected' ? 'selected' : ''}>✕ Rejected</option>
                        </select>
                    </div>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Quotation Date</label>
                        <input type="date" id="detail-date" value="${quotation.date}" class="w-full mt-1 p-2 border rounded" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Valid Until</label>
                        <input type="date" id="detail-validUntil" value="${quotation.validUntil}" class="w-full mt-1 p-2 border rounded" />
                    </div>
                </div>
                
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Client Name</label>
                        <input type="text" id="detail-client" value="${quotation.client}" class="w-full mt-1 p-2 border rounded" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Email</label>
                        <input type="email" id="detail-email" value="${quotation.email}" class="w-full mt-1 p-2 border rounded" />
                    </div>
                </div>
                
                <div class="grid grid-cols-3 gap-4">
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Product/Service</label>
                        <input type="text" id="detail-product" value="${quotation.product}" class="w-full mt-1 p-2 border rounded" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Quantity</label>
                        <input type="number" id="detail-qty" value="${quotation.quantity}" class="w-full mt-1 p-2 border rounded" />
                    </div>
                    <div>
                        <label class="block text-sm font-semibold text-gray-700">Unit Price</label>
                        <input type="number" id="detail-price" value="${(quotation.amount / quotation.quantity).toFixed(2)}" class="w-full mt-1 p-2 border rounded" />
                    </div>
                </div>
                
                <div>
                    <label class="block text-sm font-semibold text-gray-700">Amount</label>
                    <input type="number" id="detail-amount" value="${quotation.amount}" readonly class="w-full mt-1 p-2 border rounded bg-gray-100 font-bold" />
                </div>
                
                <div>
                    <label class="block text-sm font-semibold text-gray-700">Description</label>
                    <textarea id="detail-description" class="w-full mt-1 p-2 border rounded" rows="3">${quotation.description}</textarea>
                </div>
            </div>
        `;
        
        this.disableDetailInputs();
        modal.classList.remove('hidden');
    }

    // Detail Modal Methods
    disableDetailInputs() {
        const inputs = document.getElementById('detailContent').querySelectorAll('input[type="text"], input[type="email"], input[type="date"], input[type="number"], textarea, select');
        inputs.forEach(input => {
            if (input.id !== 'detail-number' && input.id !== 'detail-amount') {
                input.disabled = true;
                if (input.tagName === 'SELECT') {
                    input.style.backgroundColor = '#f3f4f6';
                } else {
                    input.classList.add('bg-gray-50', 'cursor-not-allowed');
                }
            }
        });
        
        // Hide add product button
        const addBtn = document.getElementById('detail-add-product-btn');
        if (addBtn) addBtn.style.display = 'none';
        
        // Hide remove buttons
        document.querySelectorAll('.detail-remove-product').forEach(btn => {
            btn.style.display = 'none';
        });
    }

    enableDetailInputs() {
        // Enable basic inputs
        const inputs = ['detail-date', 'detail-dueDate', 'detail-customer', 'detail-email', 'detail-notes', 'detail-status', 'detail-saleStatus'];
        inputs.forEach(id => {
            const element = document.getElementById(id);
            if (element) element.disabled = false;
        });
        
        // Enable product inputs if they exist
        document.querySelectorAll('.detail-product-name, .detail-product-qty, .detail-product-price, .detail-product-cost').forEach(input => {
            input.disabled = false;
            input.classList.remove('bg-gray-50', 'cursor-not-allowed');
        });
        
        // Show add product button
        const addBtn = document.getElementById('detail-add-product-btn');
        if (addBtn) addBtn.style.display = 'inline-block';
        
        // Show remove buttons
        document.querySelectorAll('.detail-remove-product').forEach(btn => {
            btn.style.display = 'inline-block';
        });
        
        // Add event listeners for real-time total calculation
        document.querySelectorAll('.detail-product-qty, .detail-product-price').forEach(input => {
            input.addEventListener('input', () => this.updateDetailTotal());
        });
    }

    enterEditMode() {
        this.isEditMode = true;
        this.enableDetailInputs();
        document.getElementById('editBtn').classList.add('hidden');
        document.getElementById('saveBtn').classList.remove('hidden');
        document.getElementById('cancelBtn').classList.remove('hidden');
    }

    cancelEdit() {
        this.isEditMode = false;
        this.disableDetailInputs();
        document.getElementById('editBtn').classList.remove('hidden');
        document.getElementById('saveBtn').classList.add('hidden');
        document.getElementById('cancelBtn').classList.add('hidden');
    }

    addDetailProduct() {
        const productsList = document.getElementById('detail-products-list');
        const productItem = document.createElement('div');
        productItem.className = 'detail-product-item';
        const index = productsList.children.length;
        productItem.innerHTML = `
            <div class="detail-product-item" data-index="${index}" style="display: grid; grid-template-columns: 1fr 120px 120px 100px 80px; gap: 8px; padding: 8px; align-items: center; border-bottom: 1px solid #eee;">
                <input type="text" class="detail-product-name p-2 border rounded" placeholder="Product Name" style="width: 100%;">
                <input type="number" class="detail-product-qty p-2 border rounded" placeholder="Qty" min="1" value="1" style="width: 100%;">
                <input type="number" class="detail-product-price p-2 border rounded" placeholder="Price" min="0" step="0.01" value="0" style="width: 100%;">
                <input type="number" class="detail-product-cost p-2 border rounded" placeholder="Cost" min="0" step="0.01" value="0" style="width: 100%;">
                <button type="button" class="detail-remove-product px-2 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-xs" onclick="dashboard.removeDetailProduct(${index})">Remove</button>
            </div>
        `;
        productsList.appendChild(productItem);
        this.updateDetailTotal();
    }

    removeDetailProduct(index) {
        const productsList = document.getElementById('detail-products-list');
        const productItems = productsList.querySelectorAll('.detail-product-item');
        if (productItems[index]) {
            productItems[index].remove();
            this.updateDetailTotal();
        }
    }

    updateDetailTotal() {
        let total = 0;
        document.querySelectorAll('.detail-product-item').forEach(item => {
            const qty = parseFloat(item.querySelector('.detail-product-qty').value) || 0;
            const price = parseFloat(item.querySelector('.detail-product-price').value) || 0;
            total += (qty * price);
        });
        document.getElementById('detail-amount').value = total.toFixed(2);
    }

    enableDetailInputs() {
        // Enable basic inputs
        const inputs = ['detail-date', 'detail-dueDate', 'detail-customer', 'detail-email', 'detail-notes', 'detail-status', 'detail-saleStatus'];
        inputs.forEach(id => {
            const element = document.getElementById(id);
            if (element) element.disabled = false;
        });
        
        // Enable product inputs if they exist
        document.querySelectorAll('.detail-product-name, .detail-product-qty, .detail-product-price, .detail-product-cost').forEach(input => {
            input.disabled = false;
        });
        
        // Show add product button
        const addBtn = document.getElementById('detail-add-product-btn');
        if (addBtn) addBtn.style.display = 'inline-block';
        
        // Add event listeners for real-time total calculation
        document.querySelectorAll('.detail-product-qty, .detail-product-price').forEach(input => {
            input.addEventListener('input', () => this.updateDetailTotal());
        });
    }

    saveEdit() {
        if (this.currentViewType === 'invoice') {
            const invoice = this.invoices.find(inv => inv.id === this.currentViewId);
            if (!invoice) return;

            invoice.date = document.getElementById('detail-date').value;
            invoice.dueDate = document.getElementById('detail-dueDate').value;
            invoice.customer = document.getElementById('detail-customer').value;
            invoice.email = document.getElementById('detail-email').value;
            
            // Handle products array
            if (invoice.products && Array.isArray(invoice.products)) {
                // Collect updated products from detail view
                const updatedProducts = [];
                document.querySelectorAll('.detail-product-item').forEach(item => {
                    const name = item.querySelector('.detail-product-name').value.trim();
                    const qty = parseFloat(item.querySelector('.detail-product-qty').value) || 0;
                    const price = parseFloat(item.querySelector('.detail-product-price').value) || 0;
                    const cost = parseFloat(item.querySelector('.detail-product-cost').value) || 0;
                    const amount = (qty * price);
                    
                    if (name && qty > 0 && price >= 0) {
                        updatedProducts.push({
                            name,
                            quantity: qty,
                            price: parseFloat(price),
                            cost: parseFloat(cost),
                            amount: parseFloat(amount.toFixed(2))
                        });
                    }
                });
                
                if (updatedProducts.length === 0) {
                    alert('Please add at least one product to the invoice');
                    return;
                }
                
                invoice.products = updatedProducts;
                invoice.totalAmount = updatedProducts.reduce((sum, p) => sum + p.amount, 0);
            } else {
                // For old format invoices (backward compatibility)
                invoice.product = document.getElementById('detail-product').value;
                invoice.quantity = document.getElementById('detail-qty').value;
                invoice.amount = document.getElementById('detail-amount').value;
            }
            
            invoice.notes = document.getElementById('detail-notes').value;
            invoice.status = document.getElementById('detail-status').value;
            invoice.saleStatus = document.getElementById('detail-saleStatus').value;

            localStorage.setItem('invoices', JSON.stringify(this.invoices));
            this.renderInvoiceTable();
            this.renderSaleStatusTable('all');
            alert('Invoice updated successfully!');
        } else if (this.currentViewType === 'quotation') {
            const quotation = this.quotations.find(quot => quot.id === this.currentViewId);
            if (!quotation) return;

            const oldStatus = quotation.status;
            const newStatus = document.getElementById('detail-status').value;
            
            quotation.date = document.getElementById('detail-date').value;
            quotation.validUntil = document.getElementById('detail-validUntil').value;
            quotation.client = document.getElementById('detail-client').value;
            quotation.email = document.getElementById('detail-email').value;
            quotation.product = document.getElementById('detail-product').value;
            quotation.quantity = document.getElementById('detail-qty').value;
            quotation.description = document.getElementById('detail-description').value;
            quotation.status = newStatus;

            localStorage.setItem('quotations', JSON.stringify(this.quotations));
            
            // If status changed to Confirmed, convert to invoice
            if (newStatus === 'Confirmed' && oldStatus !== 'Confirmed') {
                this.convertQuotationToInvoice(quotation);
                alert('Quotation confirmed and converted to invoice!');
            } else if (newStatus !== 'Confirmed' && oldStatus === 'Confirmed') {
                // Remove the associated invoice when changing away from Confirmed
                this.invoices = this.invoices.filter(inv => inv.quotationReference !== quotation.number);
                localStorage.setItem('invoices', JSON.stringify(this.invoices));
                this.renderInvoiceTable();
                this.renderSaleStatusTable('all');
                alert('Quotation status changed - associated invoice removed!');
            } else {
                alert('Quotation updated successfully!');
            }
            
            this.renderQuotationTable();
        }

        this.cancelEdit();
    }

    printFromDetail() {
        if (this.currentViewType === 'invoice') {
            this.printInvoice(this.currentViewId);
        } else if (this.currentViewType === 'quotation') {
            this.printQuotation(this.currentViewId);
        }
    }

    // Print Methods

    printInvoice(id) {
        const invoice = this.invoices.find(inv => inv.id === id);
        if (!invoice) return;

        const printContent = `
            <div style="max-width: 171mm; margin: 0 auto; padding: 0; font-family: Arial, sans-serif; line-height: 1.6; box-sizing: border-box;">
                <!-- Header -->
                <div style="text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px;">
                    <h1 style="margin: 0; font-size: 28px; color: #333;">INVOICE</h1>
                    <p style="margin: 5px 0; color: #666;">Inventory Management System</p>
                </div>

                <!-- Invoice Info -->
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-bottom: 30px;">
                    <div>
                        <h3 style="margin-bottom: 10px; color: #333; font-size: 14px; font-weight: bold;">FROM:</h3>
                        <p style="margin: 5px 0; color: #666;">Inventory Management<br>Business System<br>Email: sorndavit30@inventory.com</p>
                    </div>
                    <div style="text-align: right;">
                        <h3 style="margin-bottom: 10px; color: #333; font-size: 14px; font-weight: bold;">INVOICE DETAILS:</h3>
                        <p style="margin: 5px 0; color: #666;"><strong>Invoice #:</strong> ${invoice.number}</p>
                        <p style="margin: 5px 0; color: #666;"><strong>Date:</strong> ${this.formatDate(invoice.date)}</p>
                        <p style="margin: 5px 0; color: #666;"><strong>Due Date:</strong> ${this.formatDate(invoice.dueDate)}</p>
                    </div>
                </div>

                <!-- Bill To -->
                <div style="margin-bottom: 30px; padding: 15px; background: transparent; border-left: 4px solid #3b82f6;">
                    <h3 style="margin-top: 0; margin-bottom: 10px; color: #333; font-size: 14px; font-weight: bold;">BILL TO:</h3>
                    <p style="margin: 5px 0; color: #333;"><strong>${invoice.customer}</strong></p>
                    <p style="margin: 5px 0; color: #666;">Email: ${invoice.email}</p>
                </div>

                <!-- Items Table -->
                <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
                    <thead>
                        <tr style="background: transparent; color: #333; font-weight: bold;">
                            <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Product</th>
                            <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Quantity</th>
                            <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Unit Price</th>
                            <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${invoice.products && Array.isArray(invoice.products) ? 
                            invoice.products.map(product => `
                                <tr>
                                    <td style="padding: 12px; border: 1px solid #ddd;">${product.name}</td>
                                    <td style="padding: 12px; text-align: center; border: 1px solid #ddd;">${product.quantity}</td>
                                    <td style="padding: 12px; text-align: right; border: 1px solid #ddd;">$${product.price.toFixed(2)}</td>
                                    <td style="padding: 12px; text-align: right; border: 1px solid #ddd; font-weight: bold;">$${product.amount.toFixed(2)}</td>
                                </tr>
                            `).join('')
                            : `<tr>
                                <td style="padding: 12px; border: 1px solid #ddd;">${invoice.product}</td>
                                <td style="padding: 12px; text-align: center; border: 1px solid #ddd;">${invoice.quantity}</td>
                                <td style="padding: 12px; text-align: right; border: 1px solid #ddd;">$${(invoice.amount / invoice.quantity).toFixed(2)}</td>
                                <td style="padding: 12px; text-align: right; border: 1px solid #ddd; font-weight: bold;">$${invoice.amount}</td>
                            </tr>`
                        }
                    </tbody>
                </table>

                <!-- Totals -->
                <div style="text-align: right; margin-bottom: 30px;">
                    <div style="display: inline-block; min-width: 300px;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr>
                                <td style="padding: 10px; text-align: right; color: #666;">Subtotal:</td>
                                <td style="padding: 10px; text-align: right; color: #666; min-width: 100px;">$${
                                    (invoice.products && Array.isArray(invoice.products) ? 
                                        invoice.totalAmount : 
                                        invoice.amount).toFixed(2)
                                }</td>
                            </tr>
                            <tr style="border-top: 1px solid #ddd; border-bottom: 2px solid #333;">
                                <td style="padding: 10px; text-align: right; font-weight: bold; color: #333;">TOTAL:</td>
                                <td style="padding: 10px; text-align: right; font-weight: bold; font-size: 16px; color: #3b82f6;">$${
                                    (invoice.products && Array.isArray(invoice.products) ? 
                                        invoice.totalAmount : 
                                        invoice.amount).toFixed(2)
                                }</td>
                            </tr>
                        </table>
                    </div>
                </div>

                <!-- Notes -->
                ${invoice.notes ? `
                <div style="margin-bottom: 30px; padding: 15px; background: transparent; border-left: 4px solid #10b981;">
                    <h3 style="margin-top: 0; margin-bottom: 10px; color: #333; font-size: 14px; font-weight: bold;">NOTES:</h3>
                    <p style="margin: 0; color: #666;">${invoice.notes}</p>
                </div>
                ` : ''}

                <!-- Footer -->
                <div style="text-align: center; padding-top: 20px; border-top: 1px solid #ddd; color: #999; font-size: 12px;">
                   
                    <p style="margin: 5px 0;">Payment Status: <strong>${invoice.status}</strong></p>
                    <p style="margin: 5px 0;">Sale Status: <strong>${invoice.saleStatus || 'Pending'}</strong></p>
                    <p style="margin: 5px 0; font-size: 10px;">Printed on ${new Date().toLocaleString()}</p>
                </div>
            </div>
        `;

        this.openPrintPreview(printContent);
    }

    printQuotation(id) {
        const quotation = this.quotations.find(quot => quot.id === id);
        if (!quotation) return;

        const printContent = `
            <div style="max-width: 171mm; margin: 0 auto; padding: 0; font-family: Arial, sans-serif; line-height: 1.6; box-sizing: border-box;">
                <!-- Header -->
                <div style="text-align: center; border-bottom: 2px solid #333; padding-bottom: 20px; margin-bottom: 30px;">
                    <h1 style="margin: 0; font-size: 28px; color: #333;">QUOTATION</h1>
                    <p style="margin: 5px 0; color: #666;">Inventory Management System</p>
                </div>

                <!-- Quote Info -->
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 30px; margin-bottom: 30px;">
                    <div>
                        <h3 style="margin-bottom: 10px; color: #333; font-size: 14px; font-weight: bold;">FROM:</h3>
                        <p style="margin: 5px 0; color: #666;">Inventory Management<br>Business System<br>Email: info@inventory.com</p>
                    </div>
                    <div style="text-align: right;">
                        <h3 style="margin-bottom: 10px; color: #333; font-size: 14px; font-weight: bold;">QUOTATION DETAILS:</h3>
                        <p style="margin: 5px 0; color: #666;"><strong>Quote #:</strong> ${quotation.number}</p>
                        <p style="margin: 5px 0; color: #666;"><strong>Date:</strong> ${this.formatDate(quotation.date)}</p>
                        <p style="margin: 5px 0; color: #666;"><strong>Valid Until:</strong> ${this.formatDate(quotation.validUntil)}</p>
                    </div>
                </div>

                <!-- Bill To -->
                <div style="margin-bottom: 30px; padding: 15px; background: transparent; border-left: 4px solid #6366f1;">
                    <h3 style="margin-top: 0; margin-bottom: 10px; color: #333; font-size: 14px; font-weight: bold;">CLIENT:</h3>
                    <p style="margin: 5px 0; color: #333;"><strong>${quotation.client}</strong></p>
                    <p style="margin: 5px 0; color: #666;">Email: ${quotation.email}</p>
                </div>

                <!-- Items Table -->
                <table style="width: 100%; border-collapse: collapse; margin-bottom: 30px;">
                    <thead>
                        <tr style="background: transparent; color: #333; font-weight: bold;">
                            <th style="padding: 12px; text-align: left; border: 1px solid #ddd;">Product/Service</th>
                            <th style="padding: 12px; text-align: center; border: 1px solid #ddd;">Quantity</th>
                            <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Unit Price</th>
                            <th style="padding: 12px; text-align: right; border: 1px solid #ddd;">Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td style="padding: 12px; border: 1px solid #ddd;">${quotation.product}</td>
                            <td style="padding: 12px; text-align: center; border: 1px solid #ddd;">${quotation.quantity}</td>
                            <td style="padding: 12px; text-align: right; border: 1px solid #ddd;">$${(quotation.amount / quotation.quantity).toFixed(2)}</td>
                            <td style="padding: 12px; text-align: right; border: 1px solid #ddd; font-weight: bold;">$${quotation.amount}</td>
                        </tr>
                    </tbody>
                </table>

                <!-- Totals -->
                <div style="text-align: right; margin-bottom: 30px;">
                    <div style="display: inline-block; min-width: 300px;">
                        <table style="width: 100%; border-collapse: collapse;">
                            <tr>
                                <td style="padding: 10px; text-align: right; color: #666;">Subtotal:</td>
                                <td style="padding: 10px; text-align: right; color: #666; min-width: 100px;">$${quotation.amount}</td>
                            </tr>
                            <tr style="border-top: 1px solid #ddd; border-bottom: 2px solid #333;">
                                <td style="padding: 10px; text-align: right; font-weight: bold; color: #333;">TOTAL:</td>
                                <td style="padding: 10px; text-align: right; font-weight: bold; font-size: 16px; color: #6366f1;">$${quotation.amount}</td>
                            </tr>
                        </table>
                    </div>
                </div>

                <!-- Description -->
                ${quotation.description ? `
                <div style="margin-bottom: 30px; padding: 15px; background: transparent; border-left: 4px solid #a78bfa;">
                    <h3 style="margin-top: 0; margin-bottom: 10px; color: #333; font-size: 14px; font-weight: bold;">DESCRIPTION:</h3>
                    <p style="margin: 0; color: #666; white-space: pre-wrap;">${quotation.description}</p>
                </div>
                ` : ''}

                <!-- Footer -->
                <div style="text-align: center; padding-top: 20px; border-top: 1px solid #ddd; color: #999; font-size: 12px;">
                    <p style="margin: 5px 0;">Status: <strong>${quotation.status}</strong></p>
                    <p style="margin: 5px 0;">This quotation is valid until ${this.formatDate(quotation.validUntil)}</p>
                    <p style="margin: 5px 0; font-size: 10px;">Printed on ${new Date().toLocaleString()}</p>
                </div>
            </div>
        `;

        this.openPrintPreview(printContent);
    }

    openPrintPreview(content) {
        const modal = document.getElementById('printModal');
        const printContent = document.getElementById('printContent');
        const paperSizeSelect = document.getElementById('paperSizeSelect');
        
        printContent.innerHTML = content;
        modal.classList.remove('hidden');

        // Set default paper size
        paperSizeSelect.value = 'a4';

        // Handle paper size selection
        paperSizeSelect.onchange = (e) => {
            const pageSize = e.target.value.toLowerCase();
            this.updatePrintPageSize(pageSize);
        };

        // Add print stylesheet
        const style = document.createElement('style');
        style.id = 'printStylesheet';
        style.textContent = this.getPageSizeStyle('a4');
        document.head.appendChild(style);
    }

    updatePrintPageSize(pageSize) {
        let stylesheet = document.getElementById('printStylesheet');
        if (!stylesheet) {
            stylesheet = document.createElement('style');
            stylesheet.id = 'printStylesheet';
            document.head.appendChild(stylesheet);
        }
        stylesheet.textContent = this.getPageSizeStyle(pageSize);
    }

    getPageSizeStyle(size) {
        const sizeMap = {
            'a4': 'A4',
            'a5': 'A5',
            'a6': 'A6',
            'letter': 'letter'
        };

        const pageSize = sizeMap[size] || 'A4';

        return `
            @media print {
                @page {
                    size: ${pageSize};
                    margin: 15mm;
                }

                body * {
                    background: transparent !important;
                    box-shadow: none !important;
                    color: #000 !important;
                }

                #printModal, #printModal > div, #printContent, #printContent * {
                    background: transparent !important;
                    box-shadow: none !important;
                }

                #printModal {
                    position: static !important;
                    border: none !important;
                    box-shadow: none !important;
                    background: white !important;
                    width: auto !important;
                    max-width: 100% !important;
                }

                #printModal .sticky,
                #printModal .flex,
                #printModal button,
                #printModal select {
                    display: none !important;
                }
            }
        `;
    }

    formatDate(dateString) {
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    }

    // Sale Status Methods
    filterSalesByStatus(btn) {
        // Remove active class from all status buttons
        document.querySelectorAll('.status-btn').forEach(b => {
            b.style.background = 'white';
            b.style.color = b.dataset.status === 'Pending' ? '#f59e0b' : 
                            b.dataset.status === 'Complete' ? '#10b981' : 
                            b.dataset.status === 'Return' ? '#ef4444' : '#3b82f6';
        });

        // Set active style on clicked button
        btn.style.background = btn.dataset.status === 'Pending' ? '#f59e0b' : 
                               btn.dataset.status === 'Complete' ? '#10b981' : 
                               btn.dataset.status === 'Return' ? '#ef4444' : '#3b82f6';
        btn.style.color = 'white';

        // Render filtered table
        this.renderSaleStatusTable(btn.dataset.status);
    }

    renderSaleStatusTable(status) {
        const tbody = document.getElementById('saleStatusTableBody');
        const emptyState = document.getElementById('saleStatusEmpty');
        const table = document.getElementById('saleStatusTable');

        // Filter invoices by sale status
        let filteredInvoices = this.invoices;
        if (status !== 'all') {
            filteredInvoices = this.invoices.filter(inv => (inv.saleStatus || 'Pending') === status);
        }

        if (filteredInvoices.length === 0) {
            tbody.innerHTML = '';
            table.style.display = 'none';
            emptyState.style.display = 'block';
            return;
        }

        table.style.display = 'table';
        emptyState.style.display = 'none';


        tbody.innerHTML = filteredInvoices.map(inv => {

            // Handle both old single-product and new multi-product formats
            let productDisplay = '';
            let totalAmount = 0;
            
            if (inv.products && Array.isArray(inv.products)) {
                // New format: multiple products
                const productNames = inv.products.map(p => p.name).join(', ');
                productDisplay = productNames.length >
                30 ? productNames.substring(0, 27) + '...' : productNames;
                totalAmount = inv.totalAmount || inv.products.reduce((sum, p) => sum + p.amount, 0);
            } else {



                // Old format: single product (for backward compatibility)
                productDisplay = inv.product || '';
                totalAmount = parseFloat(inv.amount) || 0;
            }

            const saleStatus = inv.saleStatus || 'Pending';
            const statusColor = saleStatus === 'Pending' ? '#f59e0b' : 
                               saleStatus === 'Complete' ? '#10b981' : '#ef4444';
            
            return `
                <tr>
                    <td><strong>${inv.number}</strong></td>
                    <td>${inv.customer}</td>
                    <td>${productDisplay}</td>
                    <td>$${totalAmount.toFixed(2)}</td>
                    <td>${this.formatDate(inv.date)}</td>
                    
                    <td><span class="status-badge status-${inv.status.toLowerCase()}">
                    ${inv.status}</span></td>
                    <td><span style="padding: 4px 12px;
                     background: ${statusColor}; 
                     color: white; border-radius: 4px; font-weight: 500;">${saleStatus}</span></td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn-view" 
                            onclick="dashboard.viewInvoice(${inv.id})">View</button>

                            <button class="btn-edit" 
                            onclick="dashboard.printInvoice(${inv.id})">🖨️ Print</button>
                            <button class="btn-delete"
                             onclick="dashboard.deleteInvoice(${inv.id})">Delete</button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
    }
}

let dashboard;
document.addEventListener('DOMContentLoaded', () => {
    dashboard = new SalesDashboard();
});
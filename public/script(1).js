// Global Variables
let crops = [];
let cart = [];
let currentUser = 'Farmer'; // Default user
let locations = new Set(); // To store unique locations

// Location-related functions for crop forms
let userLat, userLon;
let locationMap = null;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    updateCartCount();
});

function initializeApp() {
    // Load data from localStorage
    crops = JSON.parse(localStorage.getItem('crops')) || [];
    cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    // Extract unique locations
    crops.forEach(crop => {
        if (crop.location) locations.add(crop.location);
    });
    updateLocationFilter();
    
    // Show dashboard by default
    showSection('dashboardSection');
    displayCrops();
    displayMyCrops();
}

function setupEventListeners() {
    // Dashboard options
    document.querySelectorAll('.option-card').forEach(card => {
        card.addEventListener('click', handleOptionClick);
    });

    // Back buttons
    document.getElementById('backToDashboard').addEventListener('click', () => showSection('dashboardSection'));
    document.getElementById('backToDashboard2').addEventListener('click', () => showSection('dashboardSection'));
    document.getElementById('backToDashboard3').addEventListener('click', () => showSection('dashboardSection'));

    // Form submission
    document.getElementById('cropForm').addEventListener('submit', handleCropSubmission);

    // Image upload
    document.getElementById('cropImage').addEventListener('change', handleImageUpload);

    // Search and filter
    document.getElementById('cropSearch').addEventListener('input', filterCrops);
    document.getElementById('cropCategory').addEventListener('change', filterCrops);
    document.getElementById('cropTypeFilter').addEventListener('change', filterCrops);
    document.getElementById('cropLocationFilter').addEventListener('change', filterCrops);

    // Cart modal events
    setupModalEvents();

    // Payment modal events
    setupPaymentEvents();

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', logout);
}

function handleOptionClick(e) {
    const option = e.currentTarget.dataset.option;
    
    if (option === 'cropSeller') {
        showSection('cropSellerSection');
    } else if (option === 'cropBuyer') {
        showSection('cropBuyerSection');
        displayCrops();
    } else if (option === 'locationTracker') {
    window.open('/location', '_blank');
}
}

function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Show target section
    document.getElementById(sectionId).classList.add('active');
    
    // Update cart count
    updateCartCount();
}

// Store the current uploaded image data for the crop form
let currentCropImageData = null;

function handleCropSubmission(e) {
    e.preventDefault();
    
    const cropData = {
        id: Date.now(),
        name: document.getElementById('cropName').value,
        image: currentCropImageData || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400',
        quantity: parseFloat(document.getElementById('cropQuantity').value),
        price: parseFloat(document.getElementById('cropPrice').value),
        freshness: parseInt(document.getElementById('cropFreshness').value),
        type: document.getElementById('cropType').value,
        description: document.getElementById('cropDescription').value,
        seller: currentUser,
        category: 'vegetables', // Default category
        dateAdded: new Date().toISOString(),
        location: document.getElementById('cropLocation').value // Add location
    };
    
    // Validate data
    if (!cropData.name || !cropData.quantity || !cropData.price || !cropData.freshness || !cropData.type || !cropData.location) {
        showNotification('Please fill in all required fields', 'error');
        return;
    }
    
    // Add crop to array
    crops.push(cropData);
    
    // Add to locations set
    locations.add(cropData.location);
    updateLocationFilter();
    
    // Save to localStorage
    localStorage.setItem('crops', JSON.stringify(crops));
    
    // Reset form
    e.target.reset();
    document.getElementById('imagePreview').innerHTML = '';
    document.getElementById('imagePreview').style.display = 'none';
    document.getElementById('cropImage').value = '';
    currentCropImageData = null;
    
    // Update displays
    displayCrops();
    displayMyCrops();
    
    // Show success message
    showNotification('Crop added successfully!', 'success');
}

function handleImageUpload(e) {
    const file = e.target.files[0];
    const preview = document.getElementById('imagePreview');
    
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            currentCropImageData = e.target.result;
            preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
            preview.style.display = 'block';
        };
        reader.readAsDataURL(file);
    } else {
        currentCropImageData = null;
        preview.innerHTML = '';
        preview.style.display = 'none';
    }
}

function displayCrops() {
    const grid = document.getElementById('cropsGrid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    if (crops.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: #6b8e23;">
                <i class="fas fa-seedling" style="font-size: 4rem; margin-bottom: 1rem; color: #4a7c59;"></i>
                <h3>No crops available</h3>
                <p>Crops will appear here once farmers add them to the marketplace.</p>
            </div>
        `;
        return;
    }
    
    crops.forEach(crop => {
        const card = createCropCard(crop);
        grid.appendChild(card);
    });
}

function displayMyCrops() {
    const grid = document.getElementById('myCropsGrid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    const myCrops = crops.filter(crop => crop.seller === currentUser);
    
    if (myCrops.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: #6b8e23;">
                <i class="fas fa-plus-circle" style="font-size: 4rem; margin-bottom: 1rem; color: #4a7c59;"></i>
                <h3>No crops added yet</h3>
                <p>Add your first crop using the form above!</p>
            </div>
        `;
        return;
    }
    
    myCrops.forEach(crop => {
        const card = createMyCropCard(crop);
        grid.appendChild(card);
    });
}

function createCropCard(crop) {
    const card = document.createElement('div');
    card.className = 'crop-card';
    card.innerHTML = `
        <img src="${crop.image}" alt="${crop.name}" class="crop-image">
        <div class="crop-content">
            <h3 class="crop-title">${crop.name}</h3>
            <p class="crop-price">₹${crop.price}/kg</p>
            <div class="crop-details">
                <span><i class="fas fa-weight"></i> Available: ${crop.quantity} kg</span>
                <span><i class="fas fa-leaf"></i> Fresh for: ${crop.freshness} days</span>
                <span><i class="fas fa-seedling"></i> Type: ${crop.type || 'Not specified'}</span>
                <span><i class="fas fa-user"></i> Seller: ${crop.seller}</span>
                <span><i class="fas fa-map-marker-alt"></i> Location: ${crop.location || 'Not specified'}</span>
            </div>
            <div class="crop-actions">
                <button class="btn btn-primary" onclick="addToCart(${crop.id})">
                    <i class="fas fa-shopping-cart"></i>
                    Add to Cart
                </button>
                <button class="btn btn-secondary" onclick="viewCropDetails(${crop.id})">
                    <i class="fas fa-eye"></i>
                    Details
                </button>
            </div>
        </div>
    `;
    return card;
}

function createMyCropCard(crop) {
    const card = document.createElement('div');
    card.className = 'crop-card';
    card.innerHTML = `
        <img src="${crop.image}" alt="${crop.name}" class="crop-image">
        <div class="crop-content">
            <h3 class="crop-title">${crop.name}</h3>
            <p class="crop-price">₹${crop.price}/kg</p>
            <div class="crop-details">
                <span><i class="fas fa-weight"></i> Stock: ${crop.quantity} kg</span>
                <span><i class="fas fa-leaf"></i> Fresh for: ${crop.freshness} days</span>
                <span><i class="fas fa-seedling"></i> Type: ${crop.type || 'Not specified'}</span>
                <span><i class="fas fa-calendar"></i> Added: ${formatDate(crop.dateAdded)}</span>
                <span><i class="fas fa-map-marker-alt"></i> Location: ${crop.location || 'Not specified'}</span>
            </div>
            <div class="crop-actions">
                <button class="btn btn-secondary" onclick="editCrop(${crop.id})">
                    <i class="fas fa-edit"></i>
                    Edit
                </button>
                <button class="btn btn-secondary" onclick="deleteCrop(${crop.id})">
                    <i class="fas fa-trash"></i>
                    Delete
                </button>
            </div>
        </div>
    `;
    return card;
}

function addToCart(cropId) {
    const crop = crops.find(c => c.id === cropId);
    
    if (!crop) {
        showNotification('Crop not found!', 'error');
        return;
    }
    
    if (crop.quantity <= 0) {
        showNotification('This crop is out of stock!', 'error');
        return;
    }
    
    const existingItem = cart.find(item => item.id === cropId);
    
    if (existingItem) {
        if (existingItem.quantity >= crop.quantity) {
            showNotification('No more stock available!', 'error');
            return;
        }
        existingItem.quantity += 1;
    } else {
        cart.push({
            ...crop,
            quantity: 1
        });
    }
    
    // Update crop quantity
    crop.quantity -= 1;
    
    // Save data
    localStorage.setItem('crops', JSON.stringify(crops));
    localStorage.setItem('cart', JSON.stringify(cart));
    
    // Update displays
    displayCrops();
    displayMyCrops();
    updateCartCount();
    
    showNotification('Crop added to cart!', 'success');
}

function viewCropDetails(cropId) {
    const crop = crops.find(c => c.id === cropId);
    
    if (!crop) return;
    
    const modal = document.getElementById('itemModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalContent = document.getElementById('modalContent');
    
    modalTitle.textContent = crop.name;
    
    modalContent.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; align-items: start;">
            <div>
                <img src="${crop.image}" alt="${crop.name}" style="width: 100%; border-radius: 10px; box-shadow: 0 5px 15px rgba(45, 90, 45, 0.2);">
            </div>
            <div>
                <h3 style="color: #2d5a2d; margin-bottom: 1rem;">${crop.name}</h3>
                <p style="color: #6b8e23; font-size: 1.5rem; font-weight: 700; margin-bottom: 1rem;">₹${crop.price}/kg</p>
                
                <div style="margin-bottom: 1.5rem;">
                    <p style="color: #4a7c59; margin-bottom: 0.5rem;"><i class="fas fa-weight"></i> <strong>Available:</strong> ${crop.quantity} kg</p>
                    <p style="color: #4a7c59; margin-bottom: 0.5rem;"><i class="fas fa-leaf"></i> <strong>Fresh for:</strong> ${crop.freshness} days</p>
                    <p style="color: #4a7c59; margin-bottom: 0.5rem;"><i class="fas fa-seedling"></i> <strong>Type:</strong> ${crop.type || 'Not specified'}</p>
                    <p style="color: #4a7c59; margin-bottom: 0.5rem;"><i class="fas fa-user"></i> <strong>Seller:</strong> ${crop.seller}</p>
                    <p style="color: #4a7c59; margin-bottom: 0.5rem;"><i class="fas fa-map-marker-alt"></i> <strong>Location:</strong> ${crop.location || 'Not specified'}</p>
                    <p style="color: #4a7c59; margin-bottom: 0.5rem;"><i class="fas fa-calendar"></i> <strong>Added:</strong> ${formatDate(crop.dateAdded)}</p>
                </div>
                
                ${crop.description ? `<p style="color: #2d5a2d; margin-bottom: 1.5rem;"><strong>Description:</strong><br>${crop.description}</p>` : ''}
                
                <button class="btn btn-primary" style="width: 100%; padding: 12px;" onclick="addToCart(${crop.id}); closeModal('itemModal');">
                    <i class="fas fa-shopping-cart"></i>
                    Add to Cart
                </button>
            </div>
        </div>
    `;
    
    modal.style.display = 'block';
}

function editCrop(cropId) {
    const crop = crops.find(c => c.id === cropId);
    
    if (!crop) return;
    
    // Populate form with crop data
    document.getElementById('cropName').value = crop.name;
    document.getElementById('cropQuantity').value = crop.quantity;
    document.getElementById('cropPrice').value = crop.price;
    document.getElementById('cropFreshness').value = crop.freshness;
    document.getElementById('cropType').value = crop.type || '';
    document.getElementById('cropDescription').value = crop.description;
    document.getElementById('cropLocation').value = crop.location || '';
    
    // Show image preview
    const preview = document.getElementById('imagePreview');
    preview.innerHTML = `<img src="${crop.image}" alt="Preview">`;
    preview.style.display = 'block';
    
    // Remove old crop
    crops = crops.filter(c => c.id !== cropId);
    localStorage.setItem('crops', JSON.stringify(crops));
    
    // Update displays
    displayCrops();
    displayMyCrops();
    
    // Scroll to form
    document.querySelector('.form-container').scrollIntoView({ behavior: 'smooth' });
    
    showNotification('Crop loaded for editing. Update and submit to save changes.', 'success');
}

function deleteCrop(cropId) {
    if (confirm('Are you sure you want to delete this crop?')) {
        crops = crops.filter(c => c.id !== cropId);
        localStorage.setItem('crops', JSON.stringify(crops));
        
        displayCrops();
        displayMyCrops();
        
        showNotification('Crop deleted successfully!', 'success');
    }
}

function filterCrops() {
    const searchTerm = document.getElementById('cropSearch').value.toLowerCase();
    const category = document.getElementById('cropCategory').value;
    const cropType = document.getElementById('cropTypeFilter').value;
    const location = document.getElementById('cropLocationFilter').value;
    
    const filteredCrops = crops.filter(crop => {
        const matchesSearch = crop.name.toLowerCase().includes(searchTerm);
        const matchesCategory = !category || crop.category === category;
        const matchesType = !cropType || crop.type === cropType;
        const matchesLocation = !location || crop.location === location;
        return matchesSearch && matchesCategory && matchesType && matchesLocation;
    });
    
    const grid = document.getElementById('cropsGrid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    if (filteredCrops.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: #6b8e23;">
                <i class="fas fa-search" style="font-size: 4rem; margin-bottom: 1rem; color: #4a7c59;"></i>
                <h3>No crops found</h3>
                <p>Try adjusting your search criteria.</p>
            </div>
        `;
        return;
    }
    
    filteredCrops.forEach(crop => {
        const card = createCropCard(crop);
        grid.appendChild(card);
    });

    displayCrops();
}

function updateLocationFilter() {
    const locationFilter = document.getElementById('cropLocationFilter');
    if (!locationFilter) return;
    
    // Clear existing options except the first one
    while (locationFilter.options.length > 1) {
        locationFilter.remove(1);
    }
    
    // Add locations
    locations.forEach(location => {
        const option = document.createElement('option');
        option.value = location;
        option.textContent = location;
        locationFilter.appendChild(option);
    });
}

function setupModalEvents() {
    // Close modal when clicking on X
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', function() {
            const modal = this.closest('.modal');
            modal.style.display = 'none';
        });
    });

    // Close modal when clicking outside
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.style.display = 'none';
            }
        });
    });
    
    // Cart action buttons
    document.getElementById('checkoutBtn').addEventListener('click', checkout);
    document.getElementById('clearCartBtn').addEventListener('click', clearCart);
}

function setupPaymentEvents() {
    // Payment method selection
    document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
        radio.addEventListener('change', handlePaymentMethodChange);
    });

    // Payment form inputs
    setupPaymentFormInputs();

    // Payment modal buttons
    document.getElementById('backToCartBtn').addEventListener('click', backToCart);
    document.getElementById('processPaymentBtn').addEventListener('click', processPayment);

    // Close payment modal
    document.querySelector('#paymentModal .close').addEventListener('click', () => {
        closeModal('paymentModal');
    });
}

function setupPaymentFormInputs() {
    // Card number formatting
    document.getElementById('cardNumber').addEventListener('input', function(e) {
        let value = e.target.value.replace(/\s/g, '').replace(/[^0-9]/gi, '');
        let formattedValue = value.replace(/(\d{4})/g, '$1 ').trim();
        e.target.value = formattedValue;
    });

    // Expiry date formatting
    document.getElementById('expiryDate').addEventListener('input', function(e) {
        let value = e.target.value.replace(/\D/g, '');
        if (value.length >= 2) {
            value = value.substring(0, 2) + '/' + value.substring(2, 4);
        }
        e.target.value = value;
    });

    // CVV only numbers
    document.getElementById('cvv').addEventListener('input', function(e) {
        e.target.value = e.target.value.replace(/\D/g, '');
    });

    // Phone number formatting
    document.getElementById('phoneNumber').addEventListener('input', function(e) {
        e.target.value = e.target.value.replace(/\D/g, '');
    });
}

function handlePaymentMethodChange(e) {
    const method = e.target.value;
    const paymentForm = document.getElementById('paymentForm');
    const allForms = document.querySelectorAll('.payment-details');
    
    // Hide all payment forms
    allForms.forEach(form => form.style.display = 'none');
    
    // Show selected payment form
    if (method) {
        paymentForm.style.display = 'block';
        const selectedForm = document.getElementById(method + 'Form');
        if (selectedForm) {
            selectedForm.style.display = 'block';
        }
    } else {
        paymentForm.style.display = 'none';
    }
}

function backToCart() {
    closeModal('paymentModal');
    showCart();
}

function processPayment() {
    const selectedMethod = document.querySelector('input[name="paymentMethod"]:checked');
    
    if (!selectedMethod) {
        showNotification('Please select a payment method', 'error');
        return;
    }

    const method = selectedMethod.value;
    let isValid = true;
    let errorMessage = '';

    // Validate based on payment method
    switch (method) {
        case 'upi':
            const upiId = document.getElementById('upiId').value;
            if (!upiId || !upiId.includes('@')) {
                isValid = false;
                errorMessage = 'Please enter a valid UPI ID';
            }
            break;
            
        case 'card':
            const cardNumber = document.getElementById('cardNumber').value.replace(/\s/g, '');
            const expiryDate = document.getElementById('expiryDate').value;
            const cvv = document.getElementById('cvv').value;
            const cardHolderName = document.getElementById('cardHolderName').value;
            
            if (cardNumber.length !== 16) {
                isValid = false;
                errorMessage = 'Please enter a valid 16-digit card number';
            } else if (!expiryDate || expiryDate.length !== 5) {
                isValid = false;
                errorMessage = 'Please enter a valid expiry date (MM/YY)';
            } else if (cvv.length !== 3) {
                isValid = false;
                errorMessage = 'Please enter a valid 3-digit CVV';
            } else if (!cardHolderName.trim()) {
                isValid = false;
                errorMessage = 'Please enter card holder name';
            }
            break;
            
        case 'netbanking':
            const bankSelect = document.getElementById('bankSelect').value;
            const accountNumber = document.getElementById('accountNumber').value;
            
            if (!bankSelect) {
                isValid = false;
                errorMessage = 'Please select a bank';
            } else if (!accountNumber || accountNumber.length < 8) {
                isValid = false;
                errorMessage = 'Please enter a valid account number';
            }
            break;
            
        case 'cod':
            
            const phoneNumber = document.getElementById('phoneNumber').value;
            
            if (!phoneNumber || phoneNumber.length !== 10) {
                isValid = false;
                errorMessage = 'Please enter a valid 10-digit phone number';
            }
            break;
    }

    if (!isValid) {
        showNotification(errorMessage, 'error');
        return;
    }

    // Simulate payment processing
    const processBtn = document.getElementById('processPaymentBtn');
    const originalText = processBtn.innerHTML;
    processBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
    processBtn.disabled = true;

    setTimeout(() => {
        // Payment successful
        const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        
        // Clear cart
        cart = [];
        localStorage.setItem('cart', JSON.stringify(cart));
        
        // Update displays
        updateCartCount();
        closeModal('paymentModal');
        
        // Show success message
        showNotification(`Payment successful! Order placed for ₹${total}`, 'success');
        
        // Reset payment form
        document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => radio.checked = false);
        document.getElementById('paymentForm').style.display = 'none';
        document.querySelectorAll('.payment-details').forEach(form => form.style.display = 'none');
        
        // Reset button
        processBtn.innerHTML = originalText;
        processBtn.disabled = false;
        
        // Update displays
        displayCrops();
        displayMyCrops();
        
    }, 2000);
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

function updateCartCount() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    
    // Update all cart count elements
    const cartCountElements = [
        'cartCount',
        'buyerCartCount'
    ];
    
    cartCountElements.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.textContent = totalItems;
        }
    });
    
    // Show/hide cart button
    const cartBtn = document.getElementById('cartBtn');
    if (cartBtn) {
        if (totalItems > 0) {
            cartBtn.style.display = 'flex';
        } else {
            cartBtn.style.display = 'none';
        }
    }
}

function showCart() {
    const cartModal = document.getElementById('cartModal');
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    cartItems.innerHTML = '';
    let total = 0;
    
    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: #6b8e23;">
                <i class="fas fa-shopping-cart" style="font-size: 3rem; margin-bottom: 1rem; color: #4a7c59;"></i>
                <h4>Your cart is empty</h4>
                <p>Add some crops to get started!</p>
            </div>
        `;
    } else {
        cart.forEach(item => {
            const itemTotal = item.price * item.quantity;
            total += itemTotal;
            
            const cartItem = document.createElement('div');
            cartItem.className = 'cart-item';
            cartItem.innerHTML = `
                <img src="${item.image}" alt="${item.name}" class="cart-item-image">
                <div class="cart-item-details">
                    <h4 class="cart-item-title">${item.name}</h4>
                    <p class="cart-item-price">₹${item.price}/kg</p>
                </div>
                <div class="cart-item-quantity">
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, ${item.quantity - 1})">-</button>
                    <span>${item.quantity}</span>
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, ${item.quantity + 1})">+</button>
                </div>
            `;
            cartItems.appendChild(cartItem);
        });
    }
    
    cartTotal.textContent = total;
    cartModal.style.display = 'block';
}

function updateQuantity(itemId, newQuantity) {
    if (newQuantity <= 0) {
        // Remove from cart and return to stock
        const cartItem = cart.find(item => item.id === itemId);
        if (cartItem) {
            const crop = crops.find(c => c.id === itemId);
            if (crop) {
                crop.quantity += cartItem.quantity;
            }
        }
        cart = cart.filter(item => item.id !== itemId);
    } else {
        const cartItem = cart.find(item => item.id === itemId);
        const crop = crops.find(c => c.id === itemId);
        
        if (cartItem && crop) {
            const quantityChange = newQuantity - cartItem.quantity;
            if (crop.quantity >= quantityChange) {
                cartItem.quantity = newQuantity;
                crop.quantity -= quantityChange;
            } else {
                showNotification('Not enough stock available!', 'error');
                return;
            }
        }
    }
    
    // Save data
    localStorage.setItem('crops', JSON.stringify(crops));
    localStorage.setItem('cart', JSON.stringify(cart));
    
    // Update displays
    displayCrops();
    displayMyCrops();
    updateCartCount();
    showCart(); // Refresh cart display
}

function clearCart() {
    // Return all items to stock
    cart.forEach(cartItem => {
        const crop = crops.find(c => c.id === cartItem.id);
        if (crop) {
            crop.quantity += cartItem.quantity;
        }
    });
    
    cart = [];
    localStorage.setItem('crops', JSON.stringify(crops));
    localStorage.setItem('cart', JSON.stringify(cart));
    
    displayCrops();
    displayMyCrops();
    updateCartCount();
    closeModal('cartModal');
    
    showNotification('Cart cleared!', 'success');
}

function checkout() {
    if (cart.length === 0) {
        showNotification('Cart is empty!', 'error');
        return;
    }
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Show payment modal
    showPaymentModal(total);
}

function showPaymentModal(total) {
    const paymentModal = document.getElementById('paymentModal');
    const paymentOrderItems = document.getElementById('paymentOrderItems');
    const paymentTotal = document.getElementById('paymentTotal');
    
    // Display order items
    paymentOrderItems.innerHTML = '';
    cart.forEach(item => {
        const orderItem = document.createElement('div');
        orderItem.className = 'payment-order-item';
        orderItem.innerHTML = `
            <span>${item.name} x ${item.quantity} kg</span>
            <span>₹${item.price * item.quantity}</span>
        `;
        paymentOrderItems.appendChild(orderItem);
    });
    
    // Set total
    paymentTotal.textContent = total;
    
    // Set UPI amount
    document.getElementById('upiAmount').value = `₹${total}`;
    
    // Reset payment form
    document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => radio.checked = false);
    document.getElementById('paymentForm').style.display = 'none';
    document.querySelectorAll('.payment-details').forEach(form => form.style.display = 'none');
    
    // Close cart modal and show payment modal
    closeModal('cartModal');
    paymentModal.style.display = 'block';
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        // Clear cart on logout
        cart = [];
        localStorage.setItem('cart', JSON.stringify(cart));
        
        // Redirect to login page (your friend's page)
        alert('Logout successful! Redirecting to login page...');
        // window.location.href = 'loginn.html'; // Uncomment when login page is ready
    }
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Location-related functions for crop forms
function getCurrentLocationForCropForm() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async function (position) {
            userLat = position.coords.latitude;
            userLon = position.coords.longitude;
            
            // Get location name from coordinates
            try {
                const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${userLat}&lon=${userLon}&format=json`);
                const data = await response.json();
                const locationName = data.display_name || `${userLat.toFixed(6)}, ${userLon.toFixed(6)}`;
                
                // Update location input with location name
                document.getElementById('cropLocation').value = locationName;
                
                // Show location info
                document.getElementById('cropFormLocationInfo').style.display = 'block';
                document.getElementById('cropFormLocationText').textContent = locationName;
                document.getElementById('cropFormCoordinatesText').textContent = `Lat: ${userLat.toFixed(6)}, Lng: ${userLon.toFixed(6)}`;
                
                showNotification('Location captured successfully!', 'success');
            } catch (error) {
                // Fallback to coordinates if reverse geocoding fails
                document.getElementById('cropLocation').value = `${userLat.toFixed(6)}, ${userLon.toFixed(6)}`;
                document.getElementById('cropFormLocationInfo').style.display = 'block';
                document.getElementById('cropFormLocationText').textContent = `${userLat.toFixed(6)}, ${userLon.toFixed(6)}`;
                document.getElementById('cropFormCoordinatesText').textContent = `Lat: ${userLat.toFixed(6)}, Lng: ${userLon.toFixed(6)}`;
                showNotification('Location captured successfully!', 'success');
            }
        }, function(error) {
            console.error('Error getting location:', error);
            showNotification('Unable to get your location. Please use map picker or enter manually.', 'error');
        });
    } else {
        showNotification('Geolocation is not supported by this browser.', 'error');
    }
}

function openCropLocationPicker() {
    // Create modal for map picker
    const modal = document.createElement('div');
    modal.id = 'locationPickerModal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.8);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
    `;
    
    modal.innerHTML = `
        <div style="background: white; border-radius: 10px; padding: 20px; width: 90%; height: 80%; display: flex; flex-direction: column;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;">
                <h3>Pick Location on Map</h3>
                <button onclick="closeLocationPicker()" style="background: #dc3545; color: white; border: none; padding: 8px 12px; border-radius: 5px; cursor: pointer;">✕</button>
            </div>
            <div style="display: flex; gap: 10px; margin-bottom: 15px;">
                <input type="text" id="mapDestination" placeholder="Search for a location..." style="flex: 1; padding: 8px; border: 1px solid #ddd; border-radius: 4px;">
                <button onclick="searchLocationOnMap()" style="padding: 8px 12px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer;">Search</button>
            </div>
            <div id="locationMapContainer" style="flex: 1; border: 1px solid #ddd; border-radius: 4px;"></div>
            <div style="margin-top: 15px; display: flex; gap: 10px;">
                <button onclick="confirmLocationSelection()" style="padding: 10px 20px; background: #28a745; color: white; border: none; border-radius: 5px; cursor: pointer;">Confirm Location</button>
                <button onclick="closeLocationPicker()" style="padding: 10px 20px; background: #6c757d; color: white; border: none; border-radius: 5px; cursor: pointer;">Cancel</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Initialize map
    setTimeout(() => {
        initializeLocationMap();
    }, 100);
}

function initializeLocationMap() {
    const mapContainer = document.getElementById('locationMapContainer');
    if (!mapContainer) return;
    
    // Initialize map
    locationMap = L.map('locationMapContainer').setView([20, 78], 5);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(locationMap);
    
    // Get current user location
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async function (position) {
            userLat = position.coords.latitude;
            userLon = position.coords.longitude;
            const userLocation = [userLat, userLon];
            
            locationMap.setView(userLocation, 13);
            
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${userLat}&lon=${userLon}&format=json`);
            const data = await response.json();
            const locationName = data.display_name || "You are here";
            
            L.marker(userLocation).addTo(locationMap)
                .bindPopup("📍 Your Location:<br>" + locationName)
                .openPopup();
        });
    }
    
    // Add click event to map
    locationMap.on('click', async function(e) {
        const lat = e.latlng.lat;
        const lng = e.latlng.lng;
        
        // Clear existing markers and lines
        locationMap.eachLayer((layer) => {
            if (layer instanceof L.Marker || layer instanceof L.Polyline) {
                locationMap.removeLayer(layer);
            }
        });
        
        // Add new marker
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
        const data = await response.json();
        const locationName = data.display_name || `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
        
        L.marker([lat, lng]).addTo(locationMap)
            .bindPopup("🎯 Selected Location:<br>" + locationName)
            .openPopup();
        
        // Draw line between current location and selected location
        if (userLat && userLon) {
            L.polyline([[userLat, userLon], [lat, lng]], {
                color: 'blue',
                weight: 4,
                opacity: 0.7
            }).addTo(locationMap);
        }
        
        // Store selected location
        window.selectedLocation = {
            lat: lat,
            lng: lng,
            name: locationName
        };
    });
}

function searchLocationOnMap() {
    const place = document.getElementById('mapDestination').value;
    if (!place) return alert("Please enter a location to search.");
    
    fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${place}`)
        .then(response => response.json())
        .then(data => {
            if (data.length === 0) return alert("Location not found.");
            
            const destLat = parseFloat(data[0].lat);
            const destLon = parseFloat(data[0].lon);
            const destinationName = data[0].display_name;
            
            // Clear existing markers and lines
            locationMap.eachLayer((layer) => {
                if (layer instanceof L.Marker || layer instanceof L.Polyline) {
                    locationMap.removeLayer(layer);
                }
            });
            
            // Add marker for searched location
            L.marker([destLat, destLon]).addTo(locationMap)
                .bindPopup("🎯 Searched Location:<br>" + destinationName)
                .openPopup();
            
            locationMap.setView([destLat, destLon], 13);
            
            // Draw line between current location and searched location
            if (userLat && userLon) {
                L.polyline([[userLat, userLon], [destLat, destLon]], {
                    color: 'blue',
                    weight: 4,
                    opacity: 0.7
                }).addTo(locationMap);
            }
            
            // Store selected location
            window.selectedLocation = {
                lat: destLat,
                lng: destLon,
                name: destinationName
            };
        })
        .catch(error => {
            console.error('Error searching location:', error);
            alert('Error searching for location.');
        });
}

function confirmLocationSelection() {
    if (!window.selectedLocation) {
        alert('Please select a location on the map first.');
        return;
    }
    
    // Update form fields
    document.getElementById('cropLocation').value = window.selectedLocation.name;
    document.getElementById('cropFormLocationInfo').style.display = 'block';
    document.getElementById('cropFormLocationText').textContent = window.selectedLocation.name;
    document.getElementById('cropFormCoordinatesText').textContent = `Lat: ${window.selectedLocation.lat.toFixed(6)}, Lng: ${window.selectedLocation.lng.toFixed(6)}`;
    
    showNotification('Location selected successfully!', 'success');
    closeLocationPicker();
}

function closeLocationPicker() {
    const modal = document.getElementById('locationPickerModal');
    if (modal) {
        modal.remove();
    }
    if (locationMap) {
        locationMap.remove();
        locationMap = null;
    }
    window.selectedLocation = null;
}

// Location Tracker Section Functions
let locationTrackerMap = null;
let userMarker = null;

function routeToDestination() {
    const destination = document.getElementById('destination').value;
    if (!destination) {
        alert('Please enter a destination.');
        return;
    }
    
    // Get coordinates of destination
    fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${destination}`)
        .then(response => response.json())
        .then(data => {
            if (data.length === 0) {
                alert('Destination not found.');
                return;
            }
            
            const destLat = parseFloat(data[0].lat);
            const destLon = parseFloat(data[0].lon);
            const destinationName = data[0].display_name;
            
            // Add destination marker
            L.marker([destLat, destLon]).addTo(locationTrackerMap)
                .bindPopup("🎯 Destination:<br>" + destinationName)
                .openPopup();
            
            // Draw route line if user location is available
            if (userLat && userLon) {
                L.polyline([[userLat, userLon], [destLat, destLon]], {
                    color: 'blue',
                    weight: 4,
                    opacity: 0.7
                }).addTo(locationTrackerMap);
            }
            
            locationTrackerMap.setView([destLat, destLon], 10);
        })
        .catch(error => {
            console.error('Error routing to destination:', error);
            alert('Error finding destination.');
        });
}

function getCurrentLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async function (position) {
            userLat = position.coords.latitude;
            userLon = position.coords.longitude;
            const userLocation = [userLat, userLon];
            
            // Initialize map if not already done
            if (!locationTrackerMap) {
                locationTrackerMap = L.map('locationMap').setView(userLocation, 13);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '&copy; OpenStreetMap contributors'
                }).addTo(locationTrackerMap);
            } else {
                locationTrackerMap.setView(userLocation, 13);
            }
            
            // Remove existing user marker
            if (userMarker) {
                locationTrackerMap.removeLayer(userMarker);
            }
            
            // Add new user marker
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${userLat}&lon=${userLon}&format=json`);
            const data = await response.json();
            const locationName = data.display_name || "You are here";
            
            userMarker = L.marker(userLocation).addTo(locationTrackerMap)
                .bindPopup("📍 Your Location:<br>" + locationName)
                .openPopup();
            
            // Update location info
            document.getElementById('locationInfo').style.display = 'block';
            document.getElementById('currentLocationText').textContent = locationName;
            document.getElementById('coordinatesText').textContent = `${userLat.toFixed(6)}, ${userLon.toFixed(6)}`;
            document.getElementById('accuracyText').textContent = `${position.coords.accuracy} meters`;
            
        }, function(error) {
            console.error('Error getting location:', error);
            alert('Unable to get your location. Please check your location settings.');
        });
    } else {
        alert('Geolocation is not supported by this browser.');
    }
}

function refineLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(async function (position) {
            userLat = position.coords.latitude;
            userLon = position.coords.longitude;
            const userLocation = [userLat, userLon];
            
            // Update user marker
            if (userMarker) {
                locationTrackerMap.removeLayer(userMarker);
            }
            
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${userLat}&lon=${userLon}&format=json`);
            const data = await response.json();
            const locationName = data.display_name || "You are here";
            
            userMarker = L.marker(userLocation).addTo(locationTrackerMap)
                .bindPopup("📍 Your Location:<br>" + locationName)
                .openPopup();
            
            locationTrackerMap.setView(userLocation, 16);
            
            // Update location info
            document.getElementById('currentLocationText').textContent = locationName;
            document.getElementById('coordinatesText').textContent = `${userLat.toFixed(6)}, ${userLon.toFixed(6)}`;
            document.getElementById('accuracyText').textContent = `${position.coords.accuracy} meters`;
            
            showNotification('Location refined successfully!', 'success');
        }, function(error) {
            console.error('Error refining location:', error);
            showNotification('Unable to refine location.', 'error');
        });
    }
}

function findNearbyDonations() {
    showNotification('Searching for nearby donations...', 'info');
    // This would typically search for nearby food/crop donations
    // For now, just show a notification
}

function shareLocation() {
    if (userLat && userLon) {
        const locationText = `My location: ${userLat.toFixed(6)}, ${userLon.toFixed(6)}`;
        if (navigator.share) {
            navigator.share({
                title: 'My Location',
                text: locationText
            });
        } else {
            // Fallback: copy to clipboard
            navigator.clipboard.writeText(locationText).then(() => {
                showNotification('Location copied to clipboard!', 'success');
            });
        }
    } else {
        showNotification('Please get your location first.', 'error');
    }
}

function saveLocation() {
    if (userLat && userLon) {
        const savedLocations = JSON.parse(localStorage.getItem('savedLocations') || '[]');
        const newLocation = {
            lat: userLat,
            lng: userLon,
            timestamp: new Date().toISOString(),
            name: document.getElementById('currentLocationText').textContent
        };
        savedLocations.push(newLocation);
        localStorage.setItem('savedLocations', JSON.stringify(savedLocations));
        showNotification('Location saved successfully!', 'success');
    } else {
        showNotification('Please get your location first.', 'error');
    }
}

// Back to Login function
function goBack() {
    window.location.href = "loginn.html";
}
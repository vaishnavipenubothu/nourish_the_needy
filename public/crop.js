// Crop Dashboard JavaScript
// Always clear localStorage crops for buyer to avoid showing excess crops
localStorage.removeItem('crops');
let crops = [];
let cart = [];

document.addEventListener('DOMContentLoaded', function() {
    initializeCropApp();
    setupCropEventListeners();
    setupModalEvents();
});

async function initializeCropApp() {
    await loadCropDonations();
    await loadMyCropDonations();
    await loadCart();
    updateCartCount();
}

function setupCropEventListeners() {
    // Dashboard options
    document.querySelectorAll('.option-card').forEach(card => {
        card.addEventListener('click', function() {
            const option = this.dataset.option;
            showSection(option + 'Section');
        });
    });

    // Back buttons
    document.getElementById('backToDashboard')?.addEventListener('click', () => showSection('dashboardSection'));
    document.getElementById('backToDashboard2')?.addEventListener('click', () => showSection('dashboardSection'));
    document.getElementById('backToDashboard3')?.addEventListener('click', () => showSection('dashboardSection'));

    // Form submission
    document.getElementById('cropForm')?.addEventListener('submit', handleCropSubmission);
}

function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    const selectedSection = document.getElementById(sectionId);
    if (selectedSection) {
        selectedSection.classList.add('active');
    }
}

async function handleCropSubmission(e) {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData();
    formData.append('cropName', document.getElementById('cropName').value);
    formData.append('cropQuantity', document.getElementById('cropQuantity').value);
    formData.append('cropPrice', document.getElementById('cropPrice').value);
    formData.append('cropFreshness', document.getElementById('cropFreshness').value);
    formData.append('cropType', document.getElementById('cropType').value);
    formData.append('cropDescription', document.getElementById('cropDescription').value);
    formData.append('cropLocation', document.getElementById('cropLocation').value);
    const imageInput = document.getElementById('cropImage');
    if (imageInput.files.length > 0) {
        formData.append('image', imageInput.files[0]);
    }

    // Validate required fields
    if (!formData.get('cropName') || !formData.get('cropQuantity') || !formData.get('cropPrice') || !formData.get('cropLocation')) {
        showNotification('Please fill in all required fields', 'error');
        return;
    }

    try {
        const response = await fetch('/api/crop-donations', {
            method: 'POST',
            body: formData
        });
        const result = await response.json();
        if (response.ok && result.success) {
            form.reset();
            await loadCropDonations();
            await loadMyCropDonations();
            showNotification('Crop added successfully!', 'success');
        } else {
            showNotification(result.error || 'Failed to add crop', 'error');
        }
    } catch (error) {
        console.error('Error adding crop:', error);
        showNotification('Failed to add crop', 'error');
    }
}

async function loadCropDonations() {
    try {
        const response = await fetch('/api/crop-donations');
        if (response.ok) {
            crops = await response.json();
            displayCrops();
        }
    } catch (error) {
        console.error('Error loading crops:', error);
    }
}

async function loadMyCropDonations() {
    try {
        const response = await fetch('/api/my-crop-donations');
        if (response.ok) {
            const myCrops = await response.json();
            displayMyCrops(myCrops);
        }
    } catch (error) {
        console.error('Error loading my crops:', error);
    }
}

function displayCrops() {
    const grid = document.getElementById('cropsGrid');
    if (!grid) return;
    
    grid.innerHTML = '';
    // Only show crops that are not deleted
    const visibleCrops = crops.filter(crop => crop.status !== 'deleted');
    if (visibleCrops.length === 0) {
        grid.innerHTML = '<div style="text-align: center; padding: 2rem;">No crops available</div>';
        return;
    }
    visibleCrops.forEach(crop => {
        const card = createCropCard(crop);
        grid.appendChild(card);
    });
}

function displayMyCrops(myCrops = []) {
    const grid = document.getElementById('myCropsGrid');
    if (!grid) return;
    
    grid.innerHTML = '';
    // Only show crops that are not deleted
    const visibleMyCrops = myCrops.filter(crop => crop.status !== 'deleted');
    if (visibleMyCrops.length === 0) {
        grid.innerHTML = '<div style="text-align: center; padding: 2rem;">No crops added yet</div>';
        return;
    }
    visibleMyCrops.forEach(crop => {
        const card = createMyCropCard(crop);
        grid.appendChild(card);
    });
}

function createCropCard(crop) {
    const card = document.createElement('div');
    card.className = 'crop-card';
    let statusLabel = '';
    let addToCartDisabled = false;
    let addToCartText = '<i class="fas fa-cart-plus"></i> Add to Cart';

    if (crop.status === 'deleted') {
        statusLabel = '<span class="badge bg-danger" style="margin-bottom: 8px;">Deleted</span>';
        addToCartDisabled = true;
        addToCartText = '<i class="fas fa-ban"></i> Deleted';
    } else if (crop.status === 'sold' || Number(crop.crop_quantity) <= 0) {
        statusLabel = '<span class="badge bg-warning text-dark" style="margin-bottom: 8px;">Sold Out</span>';
        addToCartDisabled = true;
        addToCartText = '<i class="fas fa-ban"></i> Sold Out';
    }

    card.innerHTML = `
        <img src="${crop.image_url || 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=400'}" alt="${crop.crop_name}" class="crop-image">
        <div class="crop-content">
            ${statusLabel}
            <h3>${crop.crop_name}</h3>
            <p><i class="fas fa-weight"></i> Quantity: ${crop.crop_quantity} kg</p>
            <p><i class="fas fa-rupee-sign"></i> Price: ₹${crop.crop_price}/kg</p>
            <p><i class="fas fa-leaf"></i> Type: ${crop.crop_type}</p>
            <p><i class="fas fa-map-marker-alt"></i> Location: ${crop.crop_location}</p>
            <p><i class="fas fa-user"></i> Seller: ${crop.seller_name || 'Anonymous'}</p>
            <div class="crop-actions">
                <button onclick="addToCart(${crop.id})" class="btn btn-primary" ${addToCartDisabled ? 'disabled' : ''}>
                    ${addToCartText}
                </button>
                <button onclick="viewCropDetails(${crop.id})" class="btn btn-secondary">
                    <i class="fas fa-eye"></i> Details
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
        <div class="crop-content">
            <h3>${crop.crop_name}</h3>
            <p>Quantity: ${crop.crop_quantity} kg</p>
            <p>Price: ₹${crop.crop_price}/kg</p>
            <p>Type: ${crop.crop_type}</p>
            <p>Location: ${crop.crop_location}</p>
            <button onclick="deleteCrop(${crop.id})" class="btn btn-danger">Delete</button>
        </div>
    `;
    return card;
}

async function addToCart(cropId) {
    try {
        const response = await fetch('/api/cart', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                crop_id: cropId,
                quantity: 1
            })
        });

        // Try to parse the response as JSON, even for error responses
        let result = {};
        try {
            result = await response.json();
        } catch (e) {
            result = {};
        }

        if (response.status === 401) {
            showNotification('Please log in to add items to your cart.', 'error');
        } else if (response.ok && result.success) {
            showNotification('Item added to cart!', 'success');
            await loadCart();
            updateCartCount();
        } else {
            showNotification(result.error || 'Failed to add to cart', 'error');
        }
    } catch (error) {
        console.error('Error adding to cart:', error);
        showNotification('Failed to add to cart', 'error');
    }
}

async function deleteCrop(cropId) {
    if (confirm('Are you sure you want to delete this crop?')) {
        try {
            const response = await fetch(`/api/crop-donations/${cropId}`, {
                method: 'DELETE'
            });
            const result = await response.json();
            if (response.ok && result.success) {
                await loadCropDonations();
                await loadMyCropDonations();
                showNotification('Crop deleted successfully!', 'success');
            } else {
                console.error('Delete crop error:', result.error);
                showNotification(result.error || 'Failed to delete crop', 'error');
            }
        } catch (error) {
            console.error('Error deleting crop:', error);
            showNotification('Failed to delete crop', 'error');
        }
        // Always refresh seller crop list after attempt
        await loadMyCropDonations();
    }
}

function updateCartCount() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const cartCountElements = document.querySelectorAll('[id*="CartCount"], [id*="floatingCartCount"]');
    cartCountElements.forEach(element => {
        if (element) element.textContent = totalItems;
    });
    // Always show cart button in crop buyer view
    const cartBtn = document.querySelector('.cart-btn');
    if (cartBtn) {
        cartBtn.style.display = 'flex';
    }
}

async function loadCart() {
    try {
        const response = await fetch('/api/cart');
        if (response.ok) {
            cart = await response.json();
        }
    } catch (error) {
        console.error('Error loading cart:', error);
        cart = [];
    }
}

function viewCropDetails(cropId) {
    const crop = crops.find(c => c.id === cropId);
    if (!crop) return;
    
    const modal = document.getElementById('itemModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalContent = document.getElementById('modalContent');
    
    modalTitle.textContent = crop.crop_name;
    
    modalContent.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; align-items: start;">
            <div>
                <img src="${crop.image_url || 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=400'}" alt="${crop.crop_name}" style="width: 100%; border-radius: 10px;">
            </div>
            <div>
                <h3 style="color: #2d5a2d; margin-bottom: 1rem;">${crop.crop_name}</h3>
                <p><i class="fas fa-weight"></i> <strong>Quantity:</strong> ${crop.crop_quantity} kg</p>
                <p><i class="fas fa-rupee-sign"></i> <strong>Price:</strong> ₹${crop.crop_price}/kg</p>
                <p><i class="fas fa-leaf"></i> <strong>Type:</strong> ${crop.crop_type}</p>
                <p><i class="fas fa-clock"></i> <strong>Freshness:</strong> ${crop.crop_freshness} days</p>
                <p><i class="fas fa-map-marker-alt"></i> <strong>Location:</strong> ${crop.crop_location}</p>
                <p><i class="fas fa-user"></i> <strong>Seller:</strong> ${crop.seller_name || 'Anonymous'}</p>
                ${crop.crop_description ? `<p><strong>Description:</strong> ${crop.crop_description}</p>` : ''}
                <button class="btn btn-primary" style="width: 100%; margin-top: 1rem;" onclick="addToCart(${crop.id}); closeModal('itemModal');">
                    <i class="fas fa-cart-plus"></i> Add to Cart
                </button>
            </div>
        </div>
    `;
    
    modal.style.display = 'block';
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
                <i class="fas fa-shopping-cart" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                <h4>Your cart is empty</h4>
                <p>Browse crops and add them to your cart!</p>
            </div>
        `;
    } else {
        cart.forEach(item => {
            const itemTotal = item.quantity * item.crop_price;
            total += itemTotal;
            
            const cartItem = document.createElement('div');
            cartItem.className = 'cart-item';
            cartItem.innerHTML = `
                <img src="${item.image_url || 'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=400'}" alt="${item.crop_name}" class="cart-item-image">
                <div class="cart-item-details">
                    <h4>${item.crop_name}</h4>
                    <p>₹${item.crop_price}/kg</p>
                </div>
                <div class="cart-item-quantity">
                    <button class="quantity-btn" onclick="updateCartQuantity(${item.id}, ${item.quantity - 1})">-</button>
                    <span>${item.quantity} kg</span>
                    <button class="quantity-btn" onclick="updateCartQuantity(${item.id}, ${item.quantity + 1})">+</button>
                </div>
                <div class="cart-item-total">
                    ₹${itemTotal.toFixed(2)}
                </div>
                <button class="remove-btn" onclick="removeFromCart(${item.id})">
                    <i class="fas fa-trash"></i>
                </button>
            `;
            cartItems.appendChild(cartItem);
        });
    }
    
    cartTotal.textContent = total.toFixed(2);
    cartModal.style.display = 'block';
}

async function updateCartQuantity(cartId, newQuantity) {
    try {
        const response = await fetch(`/api/cart/${cartId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ quantity: newQuantity })
        });
        
        const result = await response.json();
        
        if (response.ok && result.success) {
            await loadCart();
            updateCartCount();
            showCart(); // Refresh cart display
        } else {
            showNotification(result.error || 'Failed to update cart', 'error');
        }
    } catch (error) {
        console.error('Error updating cart:', error);
        showNotification('Failed to update cart', 'error');
    }
}

async function removeFromCart(cartId) {
    try {
        const response = await fetch(`/api/cart/${cartId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (response.ok && result.success) {
            await loadCart();
            updateCartCount();
            showCart(); // Refresh cart display
            showNotification('Item removed from cart', 'success');
        } else {
            showNotification(result.error || 'Failed to remove item', 'error');
        }
    } catch (error) {
        console.error('Error removing from cart:', error);
        showNotification('Failed to remove item', 'error');
    }
}

async function clearCart() {
    try {
        const response = await fetch('/api/cart', {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (response.ok && result.success) {
            cart = [];
            updateCartCount();
            closeModal('cartModal');
            showNotification('Cart cleared', 'success');
        } else {
            showNotification(result.error || 'Failed to clear cart', 'error');
        }
    } catch (error) {
        console.error('Error clearing cart:', error);
        showNotification('Failed to clear cart', 'error');
    }
}

async function checkout() {
    if (cart.length === 0) {
        showNotification('Your cart is empty!', 'error');
        return;
    }
    
    const total = cart.reduce((sum, item) => sum + (item.quantity * item.crop_price), 0);
    
    // Prepare order data for payment modal
    const orderData = {
        items: cart.map(item => ({
            crop_id: item.crop_id,
            name: item.crop_name,
            quantity: item.quantity,
            price: item.crop_price
        })),
        total: total
    };
    
    // Place orders for each item in the cart
    for (const item of cart) {
        try {
            const response = await fetch('/api/crop-orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    crop_donation_id: item.crop_id,
                    quantity: item.quantity,
                    total_price: item.quantity * item.crop_price
                })
            });
            const result = await response.json();
            if (!response.ok || !result.success) {
                showNotification(result.error || 'Order failed for ' + item.name, 'error');
            }
        } catch (error) {
            showNotification('Order failed for ' + item.name, 'error');
        }
    }
    // Clear cart after order (backend and frontend)
    try {
        await fetch('/api/cart', { method: 'DELETE' });
    } catch (e) {}
    cart = [];
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
    await loadCropDonations(); // Refresh crop list to show Sold Out
    closeModal('cartModal');
    showNotification('Payment will be received at the time of order receiving', 'info');
    setTimeout(() => {
        showNotification('Order placed successfully!', 'success');
    }, 3200); // Wait for the first popup to disappear (3s + buffer)
    // Optionally, show payment modal or order summary here
}

function setupModalEvents() {
    // Close modal events
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', function() {
            const modal = this.closest('.modal');
            modal.style.display = 'none';
        });
    });
    
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', function(e) {
            if (e.target === this) {
                this.style.display = 'none';
            }
        });
    });
    
    // Cart action buttons
    document.getElementById('checkoutBtn')?.addEventListener('click', checkout);
    document.getElementById('clearCartBtn')?.addEventListener('click', clearCart);
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed; top: 20px; right: 20px; z-index: 10000;
        padding: 15px; border-radius: 5px; color: white;
        background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#007bff'};
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => notification.remove(), 3000);
}
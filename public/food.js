// Global Variables
let foods = [];
let cart = [];
let currentUser = 'Donor'; // Default user
let locations = new Set(); // To store unique locations

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    updateCartCount();
});

async function initializeApp() {
    // Load data from server
    await loadFoodDonations();
    await loadMyFoodDonations();
    
    // Load cart from localStorage
    cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    // Show dashboard by default
    showSection('dashboardSection');
    
    // Setup image URL preview
    document.getElementById('imageUrl')?.addEventListener('input', function() {
        const preview = document.getElementById('imagePreview');
        if (this.value) {
            preview.src = this.value;
            preview.style.display = 'block';
        } else {
            preview.style.display = 'none';
        }
    });
}

// Load food donations from server
async function loadFoodDonations() {
    try {
        const response = await fetch('/api/food-donations');
        if (response.ok) {
            foods = await response.json();
            
            // Extract unique locations
            locations.clear();
            foods.forEach(food => {
                if (food.location) locations.add(food.location);
            });
            updateLocationFilter();
            displayFoods();
        }
    } catch (error) {
        console.error('Error loading food donations:', error);
        foods = [];
        displayFoods();
    }
}

// Load user's food donations
async function loadMyFoodDonations() {
    try {
        const response = await fetch('/api/my-food-donations');
        if (response.ok) {
            const myFoods = await response.json();
            displayMyFoods(myFoods);
        }
    } catch (error) {
        console.error('Error loading my food donations:', error);
    }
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
    document.getElementById('foodForm').addEventListener('submit', handleFoodSubmission);

    // Search and filter
    document.getElementById('foodSearch').addEventListener('input', filterFoods);
    document.getElementById('foodCategory').addEventListener('change', filterFoods);
    document.getElementById('locationFilter').addEventListener('change', filterFoods);

    // Cart modal events
    setupModalEvents();

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', logout);
}

function updateLocationFilter() {
    const locationFilter = document.getElementById('locationFilter');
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

function handleOptionClick(e) {
    const option = e.currentTarget.dataset.option;
    
    if (option === 'foodDonor') {
        showSection('foodDonorSection');
    } else if (option === 'foodReceiver') {
        showSection('foodReceiverSection');
        displayFoods();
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

async function handleFoodSubmission(e) {
    e.preventDefault();
    
    const foodData = {
        foodName: document.getElementById('foodName').value,
        foodQuantity: document.getElementById('foodQuantity').value,
        foodType: document.getElementById('foodType').value,
        preparationTime: document.getElementById('preparationTime').value,
        expiryTime: document.getElementById('expiryTime').value,
        pickupAddress: document.getElementById('pickupAddress').value,
        location: document.getElementById('location').value,
        imageUrl: document.getElementById('imageUrl').value || '',
        additionalNotes: document.getElementById('additionalNotes').value
    };
    
    // Validate data
    if (!foodData.foodName || !foodData.foodQuantity || !foodData.foodType || 
        !foodData.preparationTime || !foodData.expiryTime || 
        !foodData.pickupAddress || !foodData.location) {
        showNotification('Please fill in all required fields', 'error');
        return;
    }
    
    try {
        const response = await fetch('/api/food-donations', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(foodData)
        });
        
        const result = await response.json();
        
        if (response.ok && result.success) {
            // Reset form
            e.target.reset();
            document.getElementById('imagePreview').style.display = 'none';
            
            // Reload data
            await loadFoodDonations();
            await loadMyFoodDonations();
            
            showNotification('Food donation added successfully!', 'success');
        } else {
            showNotification(result.error || 'Failed to add food donation', 'error');
        }
    } catch (error) {
        console.error('Error adding food donation:', error);
        showNotification('Failed to add food donation', 'error');
    }
}

function displayFoods() {
    const grid = document.getElementById('foodsGrid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    if (foods.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: #6b8e23;">
                <i class="fas fa-seedling" style="font-size: 4rem; margin-bottom: 1rem; color: #4a7c59;"></i>
                <h3>No food donations available</h3>
                <p>Food donations will appear here once donors add them.</p>
            </div>
        `;
        return;
    }
    
    // Only show available foods
    foods.filter(food => !food.status || food.status === 'available').forEach(food => {
        const card = createFoodCard(food);
        grid.appendChild(card);
    });
}

function displayMyFoods(myFoods = []) {
    const grid = document.getElementById('myFoodsGrid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    if (myFoods.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: #6b8e23;">
                <i class="fas fa-plus-circle" style="font-size: 4rem; margin-bottom: 1rem; color: #4a7c59;"></i>
                <h3>No food donations added yet</h3>
                <p>Add your first food donation using the form above!</p>
            </div>
        `;
        return;
    }
    
    myFoods.forEach(food => {
        const card = createMyFoodCard(food);
        grid.appendChild(card);
    });
}

function createFoodCard(food) {
    const card = document.createElement('div');
    card.className = 'food-card';
    
    const quantity = food.food_quantity || food.quantity;
    const isOutOfStock = false; // Always show as available for now
    const stockStatus = `${quantity} available`;
    
    card.innerHTML = `
        <img src="${food.image_url || food.image || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400'}" alt="${food.food_name || food.name}" class="food-image">
        <div class="food-content">
            <h3 class="food-title">${food.food_name || food.name}</h3>
            <div class="food-details">
                <span><i class="fas fa-box-open"></i> ${stockStatus}</span>
                <span><i class="fas fa-${getFoodTypeIcon(food.food_type || food.type)}"></i> ${formatFoodType(food.food_type || food.type)}</span>
                <span><i class="fas fa-clock"></i> Prepared: ${formatDateTime(food.preparation_time || food.preparationTime)}</span>
                <span><i class="fas fa-hourglass-end"></i> Expires: ${formatDateTime(food.expiry_time || food.expiryTime)}</span>
                <span><i class="fas fa-location-dot"></i> ${food.location}</span>
                <span><i class="fas fa-user"></i> By: ${food.donor_name || 'Anonymous'}</span>
            </div>
            <div class="food-actions">
                <button class="btn btn-primary" onclick="addToCart(${food.id})">
                    <i class="fas fa-heart"></i>
                    Request Donation
                </button>
                <button class="btn btn-secondary" onclick="viewFoodDetails(${food.id})">
                    <i class="fas fa-eye"></i>
                    Details
                </button>
            </div>
        </div>
    `;
    return card;
}

function createMyFoodCard(food) {
    const card = document.createElement('div');
    card.className = 'food-card';
    card.innerHTML = `
        <img src="${food.image_url || food.image || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400'}" alt="${food.food_name || food.name}" class="food-image">
        <div class="food-content">
            <h3 class="food-title">${food.food_name || food.name}</h3>
            <div class="food-details">
                <span><i class="fas fa-box-open"></i> ${food.food_quantity || food.quantity}</span>
                <span><i class="fas fa-${getFoodTypeIcon(food.food_type || food.type)}"></i> ${formatFoodType(food.food_type || food.type)}</span>
                <span><i class="fas fa-clock"></i> Prepared: ${formatDateTime(food.preparation_time || food.preparationTime)}</span>
                <span><i class="fas fa-hourglass-end"></i> Expires: ${formatDateTime(food.expiry_time || food.expiryTime)}</span>
                <span><i class="fas fa-location-dot"></i> ${food.location}</span>
            </div>
            <div class="food-actions">
                <button class="btn btn-secondary" onclick="deleteFood(${food.id})">
                    <i class="fas fa-trash"></i>
                    Delete
                </button>
            </div>
        </div>
    `;
    return card;
}

function getFoodTypeIcon(type) {
    switch(type) {
        case 'veg': return 'leaf';
        case 'non-veg': return 'drumstick-bite';
        case 'vegan': return 'seedling';
        default: return 'question';
    }
}

function formatFoodType(type) {
    switch(type) {
        case 'veg': return 'Vegetarian';
        case 'non-veg': return 'Non-Vegetarian';
        case 'vegan': return 'Vegan';
        default: return type;
    }
}

function formatDateTime(dateTimeString) {
    if (!dateTimeString) return 'N/A';
    const date = new Date(dateTimeString);
    return date.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}

async function addToCart(foodId) {
    try {
        const response = await fetch('/api/food-requests', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                food_donation_id: foodId,
                request_message: 'I would like to request this food donation'
            })
        });
        
        const result = await response.json();
        
        if (response.ok && result.success) {
            showNotification('Food donation requested successfully!', 'success');
            await updateCartCount();
        } else {
            showNotification(result.error || 'Failed to request food donation', 'error');
        }
    } catch (error) {
        console.error('Error requesting food donation:', error);
        showNotification('Network error. Please try again.', 'error');
    }
}

function viewFoodDetails(foodId) {
    const food = foods.find(c => c.id === foodId);
    
    if (!food) return;
    
    const modal = document.getElementById('itemModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalContent = document.getElementById('modalContent');
    
    modalTitle.textContent = food.name;
    
    // Check if food is out of stock
    const isOutOfStock = food.quantity <= 0;
    const stockStatus = isOutOfStock ? 'Out of Stock' : `${food.quantity} available`;
    const stockClass = isOutOfStock ? 'out-of-stock' : '';
    
    modalContent.innerHTML = `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; align-items: start;">
            <div>
                <img src="${food.image}" alt="${food.name}" style="width: 100%; border-radius: 10px; box-shadow: 0 5px 15px rgba(45, 90, 45, 0.2);">
            </div>
            <div>
                <h3 style="color: #2d5a2d; margin-bottom: 1rem;">${food.name}</h3>
                
                <div style="margin-bottom: 1.5rem;">
                    <p style="color: ${isOutOfStock ? '#ff6b6b' : '#4a7c59'}; margin-bottom: 0.5rem;"><i class="fas fa-box-open"></i> <strong>Quantity:</strong> ${stockStatus}</p>
                    <p style="color: #4a7c59; margin-bottom: 0.5rem;"><i class="fas fa-${getFoodTypeIcon(food.type)}"></i> <strong>Type:</strong> ${formatFoodType(food.type)}</p>
                    <p style="color: #4a7c59; margin-bottom: 0.5rem;"><i class="fas fa-clock"></i> <strong>Prepared:</strong> ${formatDateTime(food.preparationTime)}</p>
                    <p style="color: #4a7c59; margin-bottom: 0.5rem;"><i class="fas fa-hourglass-end"></i> <strong>Expires:</strong> ${formatDateTime(food.expiryTime)}</p>
                    <p style="color: #4a7c59; margin-bottom: 0.5rem;"><i class="fas fa-map-marker-alt"></i> <strong>Pickup Address:</strong> ${food.pickupAddress}</p>
                    <p style="color: #4a7c59; margin-bottom: 0.5rem;"><i class="fas fa-location-dot"></i> <strong>Location:</strong> ${food.location}</p>
                    <p style="color: #4a7c59; margin-bottom: 0.5rem;"><i class="fas fa-user"></i> <strong>Donor:</strong> ${food.donor}</p>
                    <p style="color: #4a7c59; margin-bottom: 0.5rem;"><i class="fas fa-calendar"></i> <strong>Added:</strong> ${formatDate(food.dateAdded)}</p>
                </div>
                
                ${food.additionalNotes ? `<p style="color: #2d5a2d; margin-bottom: 1.5rem;"><strong>Additional Notes:</strong><br>${food.additionalNotes}</p>` : ''}
                
                <button class="btn btn-primary" style="width: 100%; padding: 12px; ${isOutOfStock ? 'background-color: #6c757d; cursor: not-allowed;' : ''}" onclick="addToCart(${food.id}); closeModal('itemModal');" ${isOutOfStock ? 'disabled' : ''}>
                    <i class="fas fa-heart"></i>
                    ${isOutOfStock ? 'Out of Stock' : 'Request Donation'}
                </button>
            </div>
        </div>
    `;
    
    modal.style.display = 'block';
}

function editFood(foodId) {
    const food = foods.find(c => c.id === foodId);
    
    if (!food) return;
    
    // Populate form with food data
    document.getElementById('foodName').value = food.name;
    document.getElementById('foodQuantity').value = food.quantity;
    document.getElementById('foodType').value = food.type || '';
    document.getElementById('preparationTime').value = food.preparationTime;
    document.getElementById('expiryTime').value = food.expiryTime;
    document.getElementById('pickupAddress').value = food.pickupAddress;
    document.getElementById('location').value = food.location;
    document.getElementById('imageUrl').value = food.image;
    document.getElementById('additionalNotes').value = food.additionalNotes;
    
    // Show image preview
    const preview = document.getElementById('imagePreview');
    if (food.image) {
        preview.src = food.image;
        preview.style.display = 'block';
    } else {
        preview.style.display = 'none';
    }
    
    // Remove old food
    foods = foods.filter(c => c.id !== foodId);
    localStorage.setItem('foods', JSON.stringify(foods));
    
    // Update displays
    displayFoods();
    displayMyFoods();
    
    // Scroll to form
    document.querySelector('.form-container').scrollIntoView({ behavior: 'smooth' });
    
    showNotification('Food loaded for editing. Update and submit to save changes.', 'success');
}

async function deleteFood(foodId) {
    if (confirm('Are you sure you want to delete this food donation?')) {
        try {
            const response = await fetch(`/api/food-donations/${foodId}`, {
                method: 'DELETE'
            });
            
            const result = await response.json();
            
            if (response.ok && result.success) {
                // Reload data
                await loadFoodDonations();
                await loadMyFoodDonations();
                
                showNotification('Food donation deleted successfully!', 'success');
            } else {
                showNotification(result.error || 'Failed to delete food donation', 'error');
            }
        } catch (error) {
            console.error('Error deleting food donation:', error);
            showNotification('Failed to delete food donation', 'error');
        }
    }
}

function filterFoods() {
    const searchTerm = document.getElementById('foodSearch').value.toLowerCase();
    const category = document.getElementById('foodCategory').value;
    const location = document.getElementById('locationFilter').value;
    
    const filteredFoods = foods.filter(food => {
        const matchesSearch = food.name.toLowerCase().includes(searchTerm);
        const matchesCategory = !category || food.type === category;
        const matchesLocation = !location || food.location === location;
        return matchesSearch && matchesCategory && matchesLocation;
    });
    
    const grid = document.getElementById('foodsGrid');
    if (!grid) return;
    
    grid.innerHTML = '';
    
    if (filteredFoods.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: #6b8e23;">
                <i class="fas fa-search" style="font-size: 4rem; margin-bottom: 1rem; color: #4a7c59;"></i>
                <h3>No food donations found</h3>
                <p>Try adjusting your search criteria.</p>
            </div>
        `;
        return;
    }
    
    // Only show available foods in filter
    filteredFoods.filter(food => !food.status || food.status === 'available').forEach(food => {
        const card = createFoodCard(food);
        grid.appendChild(card);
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

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

async function updateCartCount() {
    try {
        const response = await fetch('/api/my-food-requests');
        if (response.ok) {
            const requests = await response.json();
            const totalRequests = requests.length;
            
            // Update all cart count elements
            const cartCountElements = [
                'cartCount',
                'buyerCartCount'
            ];
            
            cartCountElements.forEach(id => {
                const element = document.getElementById(id);
                if (element) {
                    element.textContent = totalRequests;
                }
            });
            
            // Show/hide cart button
            const cartBtn = document.querySelector('.cart-btn');
            if (cartBtn) {
                cartBtn.style.display = totalRequests > 0 ? 'flex' : 'none';
            }
        }
    } catch (error) {
        console.error('Error updating cart count:', error);
    }
}

async function showCart() {
    // Load user's food requests
    try {
        const response = await fetch('/api/my-food-requests');
        if (response.ok) {
            const requests = await response.json();
            displayFoodRequests(requests);
        }
    } catch (error) {
        console.error('Error loading food requests:', error);
    }
}

function displayFoodRequests(requests) {
    const cartModal = document.getElementById('cartModal');
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    cartItems.innerHTML = '';
    
    if (requests.length === 0) {
        cartItems.innerHTML = `
            <div style="text-align: center; padding: 2rem; color: #6b8e23;">
                <i class="fas fa-heart" style="font-size: 3rem; margin-bottom: 1rem; color: #4a7c59;"></i>
                <h4>No donation requests yet</h4>
                <p>Browse available food donations and make your requests!</p>
            </div>
        `;
    } else {
        requests.forEach(request => {
            const requestItem = document.createElement('div');
            requestItem.className = 'cart-item';
            requestItem.innerHTML = `
                <img src="${request.image_url || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=400'}" alt="${request.food_name}" class="cart-item-image">
                <div class="cart-item-details">
                    <h4 class="cart-item-title">${request.food_name}</h4>
                    <p class="cart-item-info">Donor: ${request.donor_name}</p>
                    <p class="cart-item-status status-${request.status}">
                        <i class="fas fa-${getStatusIcon(request.status)}"></i>
                        ${request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                    </p>
                </div>
                <div class="cart-item-actions">
                    <small>Requested: ${formatDateTime(request.created_at)}</small>
                </div>
            `;
            cartItems.appendChild(requestItem);
        });
    }
    
    cartTotal.textContent = requests.length;
    cartModal.style.display = 'block';
}

function getStatusIcon(status) {
    switch(status) {
        case 'pending': return 'clock';
        case 'approved': return 'check-circle';
        case 'rejected': return 'times-circle';
        default: return 'question-circle';
    }
}

// Food donations don't need quantity updates since they're requests
// This function is kept for compatibility but doesn't do anything
function updateQuantity(itemId, newQuantity) {
    // Food donation requests don't have quantities to update
    showNotification('Food donation requests cannot be modified. Cancel and create a new request if needed.', 'info');
}

function clearCart() {
    // For food donations, we don't clear requests as they're managed by the server
    closeModal('cartModal');
    showNotification('Food donation requests are managed individually. Contact donors directly.', 'info');
}

function checkout() {
    // For food donations, checkout means viewing requests
    closeModal('cartModal');
    showNotification('Food donation requests are free! Contact donors directly for pickup details.', 'info');
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        // Clear cart on logout
        cart = [];
        localStorage.setItem('cart', JSON.stringify(cart));
        
        // Redirect to login page
        alert('Logout successful! Redirecting to login page...');
        // window.location.href = 'loginn.html'; // Uncomment when login page is ready
    }
}

function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationContainer');
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}" 
               style="color: ${type === 'success' ? '#6b8e23' : type === 'error' ? '#ff6b6b' : '#4a7c59'};"></i>
            <span>${message}</span>
        </div>
    `;
    
    container.appendChild(notification);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Location-related functions for food forms
let userLat, userLon;
let locationMap = null;

function getCurrentLocationForForm() {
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
                document.getElementById('location').value = locationName;
                
                // Show location info
                document.getElementById('formLocationInfo').style.display = 'block';
                document.getElementById('formLocationText').textContent = locationName;
                document.getElementById('formCoordinatesText').textContent = `Lat: ${userLat.toFixed(6)}, Lng: ${userLon.toFixed(6)}`;
                
                showNotification('Location captured successfully!', 'success');
            } catch (error) {
                // Fallback to coordinates if reverse geocoding fails
                document.getElementById('location').value = `${userLat.toFixed(6)}, ${userLon.toFixed(6)}`;
                document.getElementById('formLocationInfo').style.display = 'block';
                document.getElementById('formLocationText').textContent = `${userLat.toFixed(6)}, ${userLon.toFixed(6)}`;
                document.getElementById('formCoordinatesText').textContent = `Lat: ${userLat.toFixed(6)}, Lng: ${userLon.toFixed(6)}`;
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

function openLocationPicker() {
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
    document.getElementById('location').value = window.selectedLocation.name;
    document.getElementById('formLocationInfo').style.display = 'block';
    document.getElementById('formLocationText').textContent = window.selectedLocation.name;
    document.getElementById('formCoordinatesText').textContent = `Lat: ${window.selectedLocation.lat.toFixed(6)}, Lng: ${window.selectedLocation.lng.toFixed(6)}`;
    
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
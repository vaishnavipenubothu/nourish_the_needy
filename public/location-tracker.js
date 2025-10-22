// Google Maps Location Tracker
let map, userMarker, watchId, directionsService, directionsRenderer;
let userLocation = null;
let nearbyDonations = [];
let markers = [];

// Initialize Google Maps
function initMap() {
    // Initialize map
    map = new google.maps.Map(document.getElementById('locationMap'), {
        zoom: 5,
        center: { lat: 20.5937, lng: 78.9629 },
        mapTypeControl: true,
        streetViewControl: true,
        fullscreenControl: true
    });
    
    directionsService = new google.maps.DirectionsService();
    directionsRenderer = new google.maps.DirectionsRenderer();
    directionsRenderer.setMap(map);
    
    // Start location tracking
    startLocationTracking();
    
    // Load nearby donations
    loadNearbyDonations();
    
    // Setup location features
    setupLocationFeatures();
}

function setupLocationFeatures() {
    // Setup geofencing
    setupGeofencing();
    
    // Setup notifications
    requestNotificationPermission();
    
    // Auto-refresh nearby donations every 30 seconds
    setInterval(loadNearbyDonations, 30000);
}

// 1. Real-time location tracking
function startLocationTracking() {
    if (navigator.geolocation) {
        watchId = navigator.geolocation.watchPosition(
            updateUserLocation,
            handleLocationError,
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 60000
            }
        );
    }
}

function updateUserLocation(position) {
    const lat = position.coords.latitude;
    const lng = position.coords.longitude;
    
    userLocation = { lat, lng };
    
    // Update user marker
    if (userMarker) {
        userMarker.setMap(null);
    }
    
    userMarker = new google.maps.Marker({
        position: { lat, lng },
        map: map,
        title: 'Your Location',
        icon: {
            url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23007bff"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3" fill="white"/></svg>'),
            scaledSize: new google.maps.Size(40, 40)
        }
    });
    
    const infoWindow = new google.maps.InfoWindow({
        content: 'Your Current Location'
    });
    
    userMarker.addListener('click', () => {
        infoWindow.open(map, userMarker);
    });
    
    // Center map on user location
    map.setCenter({ lat, lng });
    map.setZoom(12);
    
    // Update location info
    updateLocationInfo(lat, lng, position.coords.accuracy);
    
    // Check geofences
    checkGeofences();
    
    // Find nearby donations
    findNearbyDonations();
}

async function updateLocationInfo(lat, lng, accuracy) {
    try {
        const geocoder = new google.maps.Geocoder();
        geocoder.geocode({ location: { lat, lng } }, (results, status) => {
            if (status === 'OK' && results[0]) {
                document.getElementById('currentLocation').textContent = results[0].formatted_address;
            } else {
                document.getElementById('currentLocation').textContent = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
            }
        });
        
        document.getElementById('coordinates').textContent = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
        document.getElementById('accuracy').textContent = `±${Math.round(accuracy)}m`;
    } catch (error) {
        console.error('Error getting location name:', error);
    }
}

// 2. Find nearby donations
async function loadNearbyDonations() {
    try {
        const [foodResponse, cropResponse] = await Promise.all([
            fetch('/api/food-donations'),
            fetch('/api/crop-donations')
        ]);
        
        const foodDonations = await foodResponse.json();
        const cropDonations = await cropResponse.json();
        
        nearbyDonations = [...foodDonations, ...cropDonations];
        
        if (userLocation) {
            findNearbyDonations();
        }
    } catch (error) {
        console.error('Error loading donations:', error);
    }
}

function findNearbyDonations() {
    if (!userLocation) return;
    
    const nearby = nearbyDonations.filter(donation => {
        const distance = calculateDistance(
            userLocation.lat, userLocation.lng,
            donation.lat || 20.5937, donation.lng || 78.9629
        );
        return distance <= 10; // Within 10km
    });
    
    displayNearbyDonations(nearby);
    showDonationMarkers(nearby);
    
    // Send notification if new donations found
    if (nearby.length > 0) {
        sendNotification(`${nearby.length} donations found nearby!`);
    }
}

function displayNearbyDonations(donations) {
    const container = document.getElementById('nearbyDonations');
    
    if (donations.length === 0) {
        container.innerHTML = '<p>No donations found nearby</p>';
        return;
    }
    
    container.innerHTML = donations.map(donation => `
        <div class="donation-card" onclick="focusOnDonation(${donation.lat || 20.5937}, ${donation.lng || 78.9629})">
            <h4>${donation.food_name || donation.crop_name}</h4>
            <p><i class="fas fa-map-marker-alt"></i> ${donation.location}</p>
            <p><i class="fas fa-route"></i> ${calculateDistance(userLocation.lat, userLocation.lng, donation.lat || 20.5937, donation.lng || 78.9629).toFixed(1)}km away</p>
            <button onclick="navigateTo(${donation.lat || 20.5937}, ${donation.lng || 78.9629})" class="btn btn-primary">
                <i class="fas fa-directions"></i> Navigate
            </button>
        </div>
    `).join('');
}

function showDonationMarkers(donations) {
    // Clear existing markers
    markers.forEach(marker => marker.setMap(null));
    markers = [];
    
    donations.forEach(donation => {
        const marker = new google.maps.Marker({
            position: { lat: donation.lat || 20.5937, lng: donation.lng || 78.9629 },
            map: map,
            title: donation.food_name || donation.crop_name,
            icon: {
                url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23${donation.food_name ? '28a745' : 'ffc107'}"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>`),
                scaledSize: new google.maps.Size(35, 35)
            }
        });
        
        const infoWindow = new google.maps.InfoWindow({
            content: `
                <div>
                    <strong>${donation.food_name || donation.crop_name}</strong><br>
                    ${donation.location}<br>
                    <button onclick="navigateTo(${donation.lat || 20.5937}, ${donation.lng || 78.9629})" class="btn btn-sm btn-primary" style="margin-top: 10px;">Navigate</button>
                </div>
            `
        });
        
        marker.addListener('click', () => {
            infoWindow.open(map, marker);
        });
        
        markers.push(marker);
    });
}

// 3. Route optimization
function optimizeRoute() {
    if (nearbyDonations.length < 2) {
        showNotification('Need at least 2 donations for route optimization', 'info');
        return;
    }
    
    const waypoints = nearbyDonations.slice(0, 8).map(donation => ({
        location: { lat: donation.lat || 20.5937, lng: donation.lng || 78.9629 },
        stopover: true
    }));
    
    const request = {
        origin: userLocation,
        destination: waypoints[waypoints.length - 1].location,
        waypoints: waypoints.slice(0, -1),
        optimizeWaypoints: true,
        travelMode: google.maps.TravelMode.DRIVING
    };
    
    directionsService.route(request, (result, status) => {
        if (status === 'OK') {
            directionsRenderer.setDirections(result);
            showNotification('Optimized route created!', 'success');
        } else {
            showNotification('Could not create route', 'error');
        }
    });
}

// 4. Navigation
function navigateTo(lat, lng) {
    if (!userLocation) {
        showNotification('Location not available', 'error');
        return;
    }
    
    const request = {
        origin: userLocation,
        destination: { lat, lng },
        travelMode: google.maps.TravelMode.DRIVING
    };
    
    directionsService.route(request, (result, status) => {
        if (status === 'OK') {
            directionsRenderer.setDirections(result);
            showNotification('Navigation started!', 'success');
        } else {
            showNotification('Could not create route', 'error');
        }
    });
}

function focusOnDonation(lat, lng) {
    map.setCenter({ lat, lng });
    map.setZoom(15);
}

// 5. Location sharing
async function shareLocation() {
    if (!userLocation) {
        showNotification('Location not available', 'error');
        return;
    }
    
    try {
        const response = await fetch('/api/share-location', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                lat: userLocation.lat,
                lng: userLocation.lng,
                timestamp: new Date().toISOString()
            })
        });
        
        if (response.ok) {
            showNotification('Location shared successfully!', 'success');
        }
    } catch (error) {
        console.error('Error sharing location:', error);
        showNotification('Failed to share location', 'error');
    }
}

// 6. Geofencing
let geofences = [];

function setupGeofencing() {
    // Create geofences around donation locations
    nearbyDonations.forEach(donation => {
        geofences.push({
            lat: donation.lat || 20.5937,
            lng: donation.lng || 78.9629,
            radius: 500, // 500 meters
            name: donation.food_name || donation.crop_name
        });
    });
}

function checkGeofences() {
    if (!userLocation) return;
    
    geofences.forEach(fence => {
        const distance = calculateDistance(
            userLocation.lat, userLocation.lng,
            fence.lat, fence.lng
        ) * 1000; // Convert to meters
        
        if (distance <= fence.radius) {
            sendNotification(`You're near ${fence.name}! Tap to view details.`);
        }
    });
}

// 7. Distance calculator
function calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
}

// 8. Notifications
function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
}

function sendNotification(message) {
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Food Donation Location', {
            body: message,
            icon: '/favicon.ico'
        });
    }
    
    // Also show in-app notification
    showNotification(message, 'info');
}

// Additional functions for the location tracker page
function refreshLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(updateUserLocation, handleLocationError);
    }
}

async function findNearbyUsers() {
    if (!userLocation) {
        showNotification('Location not available', 'error');
        return;
    }
    
    try {
        const response = await fetch(`/api/nearby-users?lat=${userLocation.lat}&lng=${userLocation.lng}&radius=10`);
        const users = await response.json();
        
        if (users.length === 0) {
            showNotification('No users found nearby', 'info');
            return;
        }
        
        // Show nearby users on map
        users.forEach(user => {
            const marker = new google.maps.Marker({
                position: { lat: user.latitude, lng: user.longitude },
                map: map,
                icon: {
                    url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="%23007bff"><path d="M12 2C13.1 2 14 2.9 14 4C14 5.1 13.1 6 12 6C10.9 6 10 5.1 10 4C10 2.9 10.9 2 12 2ZM21 9V7L15 1H5C3.9 1 3 1.9 3 3V21C3 22.1 3.9 23 5 23H19C20.1 23 21 22.1 21 21V9Z"/></svg>'),
                    scaledSize: new google.maps.Size(30, 30)
                }
            });
            
            const infoWindow = new google.maps.InfoWindow({
                content: `
                    <strong>${user.name}</strong><br>
                    Distance: ${user.distance.toFixed(1)}km<br>
                    Last seen: ${new Date(user.timestamp).toLocaleTimeString()}
                `
            });
            
            marker.addListener('click', () => {
                infoWindow.open(map, marker);
            });
        });
        
        showNotification(`Found ${users.length} users nearby`, 'success');
    } catch (error) {
        console.error('Error finding nearby users:', error);
        showNotification('Failed to find nearby users', 'error');
    }
}

// Update location status
function updateLocationStatus(status) {
    const statusElement = document.getElementById('locationStatus');
    const indicator = document.querySelector('.status-indicator');
    
    switch(status) {
        case 'online':
            statusElement.textContent = 'Location Active';
            indicator.className = 'status-indicator status-online';
            break;
        case 'offline':
            statusElement.textContent = 'Location Unavailable';
            indicator.className = 'status-indicator status-offline';
            break;
        case 'searching':
            statusElement.textContent = 'Searching...';
            indicator.className = 'status-indicator status-searching';
            break;
    }
}

// Utility functions
function handleLocationError(error) {
    console.error('Location error:', error);
    showNotification('Unable to get your location', 'error');
    updateLocationStatus('offline');
}

function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed; top: 20px; right: 20px; z-index: 10000;
        padding: 15px; border-radius: 5px; color: white;
        background: ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#007bff'};
    `;
    
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 3000);
}

// Cleanup
window.addEventListener('beforeunload', function() {
    if (watchId) {
        navigator.geolocation.clearWatch(watchId);
    }
});
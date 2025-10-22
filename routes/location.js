const express = require('express');
const router = express.Router();
const db = require('../db');

// Middleware to check if user is logged in
function ensureAuthenticated(req, res, next) {
  if (req.session.user) {
    return next();
  }
  res.status(401).json({ error: 'Please log in' });
}

// Share location
router.post('/api/share-location', ensureAuthenticated, (req, res) => {
  const { lat, lng, timestamp } = req.body;
  
  const query = `
    INSERT INTO user_locations (user_id, latitude, longitude, timestamp)
    VALUES (?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
    latitude = VALUES(latitude),
    longitude = VALUES(longitude),
    timestamp = VALUES(timestamp)
  `;
  
  db.query(query, [req.session.user.id, lat, lng, timestamp], (err) => {
    if (err) {
      console.error('Error sharing location:', err);
      return res.status(500).json({ error: 'Failed to share location' });
    }
    res.json({ success: true });
  });
});

// Get nearby users
router.get('/api/nearby-users', ensureAuthenticated, (req, res) => {
  const { lat, lng, radius = 10 } = req.query;
  
  if (!lat || !lng) {
    return res.status(400).json({ error: 'Latitude and longitude required' });
  }
  
  const query = `
    SELECT u.name, ul.latitude, ul.longitude, ul.timestamp,
           (6371 * acos(cos(radians(?)) * cos(radians(ul.latitude)) * 
           cos(radians(ul.longitude) - radians(?)) + sin(radians(?)) * 
           sin(radians(ul.latitude)))) AS distance
    FROM user_locations ul
    JOIN users u ON ul.user_id = u.id
    WHERE ul.user_id != ?
    AND ul.timestamp > DATE_SUB(NOW(), INTERVAL 1 HOUR)
    HAVING distance < ?
    ORDER BY distance
  `;
  
  db.query(query, [lat, lng, lat, req.session.user.id, radius], (err, results) => {
    if (err) {
      console.error('Error getting nearby users:', err);
      return res.status(500).json({ error: 'Failed to get nearby users' });
    }
    res.json(results);
  });
});

// Get donations with coordinates
router.get('/api/donations-with-location', (req, res) => {
  const { lat, lng, radius = 50 } = req.query;
  
  const foodQuery = `
    SELECT 'food' as type, id, food_name as name, location, 
           pickup_address, image_url, created_at,
           COALESCE(latitude, ?) as lat,
           COALESCE(longitude, ?) as lng
    FROM food_donations 
    WHERE status = 'available'
  `;
  
  const cropQuery = `
    SELECT 'crop' as type, id, crop_name as name, crop_location as location,
           crop_location as pickup_address, image_url, created_at,
           COALESCE(latitude, ?) as lat,
           COALESCE(longitude, ?) as lng
    FROM crop_donations 
    WHERE status = 'available'
  `;
  
  // Default coordinates (center of India) if not provided
  const defaultLat = lat || 20.5937;
  const defaultLng = lng || 78.9629;
  
  Promise.all([
    new Promise((resolve, reject) => {
      db.query(foodQuery, [defaultLat, defaultLng], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    }),
    new Promise((resolve, reject) => {
      db.query(cropQuery, [defaultLat, defaultLng], (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    })
  ]).then(([foodResults, cropResults]) => {
    const allDonations = [...foodResults, ...cropResults];
    
    // Filter by distance if user location provided
    if (lat && lng) {
      const nearbyDonations = allDonations.filter(donation => {
        const distance = calculateDistance(lat, lng, donation.lat, donation.lng);
        return distance <= radius;
      }).map(donation => ({
        ...donation,
        distance: calculateDistance(lat, lng, donation.lat, donation.lng)
      })).sort((a, b) => a.distance - b.distance);
      
      res.json(nearbyDonations);
    } else {
      res.json(allDonations);
    }
  }).catch(err => {
    console.error('Error getting donations with location:', err);
    res.status(500).json({ error: 'Failed to get donations' });
  });
});

// Save geofence alert
router.post('/api/geofence-alert', ensureAuthenticated, (req, res) => {
  const { donation_id, donation_type, message } = req.body;
  
  const query = `
    INSERT INTO geofence_alerts (user_id, donation_id, donation_type, message, created_at)
    VALUES (?, ?, ?, ?, NOW())
  `;
  
  db.query(query, [req.session.user.id, donation_id, donation_type, message], (err) => {
    if (err) {
      console.error('Error saving geofence alert:', err);
      return res.status(500).json({ error: 'Failed to save alert' });
    }
    res.json({ success: true });
  });
});

// Get user's location history
router.get('/api/location-history', ensureAuthenticated, (req, res) => {
  const query = `
    SELECT latitude, longitude, timestamp
    FROM user_locations
    WHERE user_id = ?
    ORDER BY timestamp DESC
    LIMIT 100
  `;
  
  db.query(query, [req.session.user.id], (err, results) => {
    if (err) {
      console.error('Error getting location history:', err);
      return res.status(500).json({ error: 'Failed to get location history' });
    }
    res.json(results);
  });
});



// Calculate distance between two points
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
module.exports = router;
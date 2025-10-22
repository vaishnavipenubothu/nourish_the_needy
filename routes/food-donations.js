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

// Add food donation
router.post('/api/food-donations', ensureAuthenticated, (req, res) => {
  const {
    foodName,
    foodQuantity,
    foodType,
    preparationTime,
    expiryTime,
    pickupAddress,
    location,
    imageUrl,
    additionalNotes
  } = req.body;

  const query = `
    INSERT INTO food_donations 
    (user_id, food_name, food_quantity, food_type, preparation_time, expiry_time, pickup_address, location, image_url, additional_notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(query, [
    req.session.user.id,
    foodName,
    foodQuantity,
    foodType,
    preparationTime,
    expiryTime,
    pickupAddress,
    location,
    imageUrl,
    additionalNotes
  ], (err, result) => {
    if (err) {
      console.error('Error adding food donation:', err);
      return res.status(500).json({ error: 'Failed to add food donation' });
    }
    res.json({ success: true, id: result.insertId });
  });
});

// Get all food donations
router.get('/api/food-donations', (req, res) => {
  const query = `
    SELECT fd.*, u.name as donor_name 
    FROM food_donations fd 
    JOIN users u ON fd.user_id = u.id 
    WHERE fd.status = 'available'
    ORDER BY fd.created_at DESC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('Error fetching food donations:', err);
      return res.status(500).json({ error: 'Failed to fetch food donations' });
    }
    res.json(results);
  });
});

// Get user's food donations
router.get('/api/my-food-donations', ensureAuthenticated, (req, res) => {
  const query = `
    SELECT * FROM food_donations 
    WHERE user_id = ? 
    ORDER BY created_at DESC
  `;

  db.query(query, [req.session.user.id], (err, results) => {
    if (err) {
      console.error('Error fetching user food donations:', err);
      return res.status(500).json({ error: 'Failed to fetch your food donations' });
    }
    res.json(results);
  });
});

// Delete food donation
router.delete('/api/food-donations/:id', ensureAuthenticated, (req, res) => {
  const donationId = req.params.id;
  
  // First check if the donation belongs to the user
  const checkQuery = 'SELECT user_id FROM food_donations WHERE id = ?';
  
  db.query(checkQuery, [donationId], (err, results) => {
    if (err) {
      console.error('Error checking donation ownership:', err);
      return res.status(500).json({ error: 'Failed to delete donation' });
    }
    
    if (results.length === 0) {
      return res.status(404).json({ error: 'Donation not found' });
    }
    
    if (results[0].user_id !== req.session.user.id) {
      return res.status(403).json({ error: 'You can only delete your own donations' });
    }
    
    // First delete related food requests
    const deleteRequestsQuery = 'DELETE FROM food_requests WHERE food_donation_id = ?';
    
    db.query(deleteRequestsQuery, [donationId], (err) => {
      if (err) {
        console.error('Error deleting food requests:', err);
        return res.status(500).json({ error: 'Failed to delete donation' });
      }
      
      // Then delete the donation
      const deleteQuery = 'DELETE FROM food_donations WHERE id = ? AND user_id = ?';
      
      db.query(deleteQuery, [donationId, req.session.user.id], (err, result) => {
        if (err) {
          console.error('Error deleting food donation:', err);
          return res.status(500).json({ error: 'Failed to delete donation' });
        }
        
        if (result.affectedRows === 0) {
          return res.status(404).json({ error: 'Donation not found' });
        }
        
        res.json({ success: true, message: 'Donation deleted successfully' });
      });
    });
  });
});

// Add food request
router.post('/api/food-requests', ensureAuthenticated, (req, res) => {
  const { food_donation_id, request_message } = req.body;
  
  if (!food_donation_id) {
    return res.status(400).json({ error: 'Food donation ID is required' });
  }
  
  // Check if user already requested this food
  const checkQuery = 'SELECT id FROM food_requests WHERE user_id = ? AND food_donation_id = ?';
  
  db.query(checkQuery, [req.session.user.id, food_donation_id], (err, existing) => {
    if (err) {
      console.error('Error checking existing request:', err);
      return res.status(500).json({ error: 'Failed to process request' });
    }
    
    if (existing.length > 0) {
      return res.status(400).json({ error: 'You have already requested this food donation' });
    }
    
    // Add new request
    const insertQuery = `
      INSERT INTO food_requests (user_id, food_donation_id, request_message)
      VALUES (?, ?, ?)
    `;
    
    db.query(insertQuery, [req.session.user.id, food_donation_id, request_message || 'Food donation request'], (err, result) => {
      if (err) {
        console.error('Error adding food request:', err);
        return res.status(500).json({ error: 'Failed to add food request' });
      }
      res.json({ success: true, id: result.insertId, message: 'Food request submitted successfully' });
    });
  });
});

// Get user's food requests
router.get('/api/my-food-requests', ensureAuthenticated, (req, res) => {
  const query = `
    SELECT fr.*, fd.food_name, fd.image_url, u.name as donor_name
    FROM food_requests fr
    JOIN food_donations fd ON fr.food_donation_id = fd.id
    JOIN users u ON fd.user_id = u.id
    WHERE fr.user_id = ?
    ORDER BY fr.created_at DESC
  `;
  
  db.query(query, [req.session.user.id], (err, results) => {
    if (err) {
      console.error('Error fetching food requests:', err);
      return res.status(500).json({ error: 'Failed to fetch food requests' });
    }
    res.json(results);
  });
});

// Get requests received for user's donations
router.get('/api/received-requests', ensureAuthenticated, (req, res) => {
  const query = `
    SELECT fr.*, fd.food_name, u.name as requester_name
    FROM food_requests fr
    JOIN food_donations fd ON fr.food_donation_id = fd.id
    JOIN users u ON fr.user_id = u.id
    WHERE fd.user_id = ?
    ORDER BY fr.created_at DESC
  `;
  
  db.query(query, [req.session.user.id], (err, results) => {
    if (err) {
      console.error('Error fetching received requests:', err);
      return res.status(500).json({ error: 'Failed to fetch received requests' });
    }
    res.json(results);
  });
});

// Update request status
router.put('/api/food-requests/:id/status', ensureAuthenticated, (req, res) => {
  const requestId = req.params.id;
  const { status } = req.body;
  
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  
  // Check if the request is for user's donation
  const checkQuery = `
    SELECT fr.id FROM food_requests fr
    JOIN food_donations fd ON fr.food_donation_id = fd.id
    WHERE fr.id = ? AND fd.user_id = ?
  `;
  
  db.query(checkQuery, [requestId, req.session.user.id], (err, results) => {
    if (err || results.length === 0) {
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    const updateQuery = 'UPDATE food_requests SET status = ? WHERE id = ?';
    
    db.query(updateQuery, [status, requestId], (err, result) => {
      if (err) {
        console.error('Error updating request status:', err);
        return res.status(500).json({ error: 'Failed to update status' });
      }
      if (status === 'approved') {
        // Set the food donation as unavailable and reject all other requests
        const getDonationIdQuery = 'SELECT food_donation_id FROM food_requests WHERE id = ?';
        db.query(getDonationIdQuery, [requestId], (err, donationResults) => {
          if (!err && donationResults.length > 0) {
            const donationId = donationResults[0].food_donation_id;
            // 1. Mark the donation as unavailable
            const updateDonationQuery = 'UPDATE food_donations SET status = ? WHERE id = ?';
            db.query(updateDonationQuery, ['sold', donationId], (err) => {
              if (err) {
                console.error('Error updating food donation status:', err);
              }
              // 2. Reject all other pending requests for this donation
              const rejectOthersQuery = 'UPDATE food_requests SET status = ? WHERE food_donation_id = ? AND id != ? AND status = ?';
              db.query(rejectOthersQuery, ['rejected', donationId, requestId, 'pending'], (err) => {
                if (err) {
                  console.error('Error rejecting other requests:', err);
                }
                res.json({ success: true });
              });
            });
          } else {
            res.json({ success: true });
          }
        });
      } else {
        res.json({ success: true });
      }
    });
  });
});

module.exports = router;
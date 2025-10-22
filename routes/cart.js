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

// Get cart items
router.get('/api/cart', ensureAuthenticated, (req, res) => {
  const query = `
    SELECT c.*, cd.crop_name, cd.crop_price, cd.image_url, u.name as seller_name
    FROM cart c
    JOIN crop_listings cd ON c.crop_id = cd.id
    JOIN users u ON cd.user_id = u.id
    WHERE c.user_id = ?
  `;
  
  db.query(query, [req.session.user.id], (err, results) => {
    if (err) {
      console.error('Error fetching cart:', err);
      return res.status(500).json({ error: 'Failed to fetch cart' });
    }
    res.json(results);
  });
});

// Add item to cart
router.post('/api/cart', ensureAuthenticated, (req, res) => {
  const { crop_id, quantity } = req.body;
  const parsedQuantity = parseFloat(quantity);

  if (!crop_id || isNaN(parsedQuantity) || parsedQuantity <= 0) {
    return res.status(400).json({ error: 'Crop ID and a positive quantity are required' });
  }

  // Check crop availability and status
  const cropQuery = 'SELECT crop_quantity, status FROM crop_listings WHERE id = ?';
  db.query(cropQuery, [crop_id], (err, cropResults) => {
    if (err) {
      console.error('Error checking crop:', err);
      return res.status(500).json({ error: 'Failed to add to cart' });
    }
    if (cropResults.length === 0) {
      return res.status(404).json({ error: 'Crop not found' });
    }
    const crop = cropResults[0];
    if (crop.status === 'deleted' || crop.status === 'sold' || parseFloat(crop.crop_quantity) <= 0) {
      return res.status(400).json({ error: 'This crop is not available.' });
    }
    // Get current user's cart quantity for this crop
    const userCartQuery = 'SELECT quantity FROM cart WHERE user_id = ? AND crop_id = ?';
    db.query(userCartQuery, [req.session.user.id, crop_id], (err, userCartResults) => {
      if (err) {
        console.error('Error checking user cart:', err);
        return res.status(500).json({ error: 'Failed to add to cart' });
      }
      let userCartQuantity = 0;
      if (userCartResults.length > 0) {
        userCartQuantity = parseFloat(userCartResults[0].quantity);
      }
      const userNewTotal = userCartQuantity + parsedQuantity;
      if (userNewTotal > parseFloat(crop.crop_quantity)) {
        return res.status(400).json({ error: 'Not enough stock available.' });
      }
      if (userCartResults.length > 0) {
        // Update quantity
        const updateQuery = 'UPDATE cart SET quantity = quantity + ? WHERE user_id = ? AND crop_id = ?';
        db.query(updateQuery, [parsedQuantity, req.session.user.id, crop_id], (err) => {
          if (err) {
            console.error('Error updating cart:', err);
            return res.status(500).json({ error: 'Failed to update cart' });
          }
          res.json({ success: true, message: 'Cart updated successfully' });
        });
      } else {
        // Add new item
        const insertQuery = 'INSERT INTO cart (user_id, crop_id, quantity) VALUES (?, ?, ?)';
        db.query(insertQuery, [req.session.user.id, crop_id, parsedQuantity], (err) => {
          if (err) {
            // Handle duplicate key error gracefully
            if (err.code === 'ER_DUP_ENTRY') {
              return res.status(409).json({ error: 'Item already in cart. Please update quantity.' });
            }
            console.error('Error adding to cart:', err);
            return res.status(500).json({ error: 'Failed to add to cart' });
          }
          res.json({ success: true, message: 'Item added to cart' });
        });
      }
    });
  });
});

// Update cart item quantity
router.put('/api/cart/:id', ensureAuthenticated, (req, res) => {
  const { quantity } = req.body;
  const cartId = req.params.id;
  
  if (quantity <= 0) {
    // Remove item if quantity is 0 or less
    const deleteQuery = 'DELETE FROM cart WHERE id = ? AND user_id = ?';
    db.query(deleteQuery, [cartId, req.session.user.id], (err) => {
      if (err) {
        console.error('Error removing from cart:', err);
        return res.status(500).json({ error: 'Failed to remove from cart' });
      }
      res.json({ success: true, message: 'Item removed from cart' });
    });
  } else {
    // Update quantity
    const updateQuery = 'UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?';
    db.query(updateQuery, [quantity, cartId, req.session.user.id], (err) => {
      if (err) {
        console.error('Error updating cart:', err);
        return res.status(500).json({ error: 'Failed to update cart' });
      }
      res.json({ success: true, message: 'Cart updated successfully' });
    });
  }
});

// Remove item from cart
router.delete('/api/cart/:id', ensureAuthenticated, (req, res) => {
  const cartId = req.params.id;
  
  const deleteQuery = 'DELETE FROM cart WHERE id = ? AND user_id = ?';
  db.query(deleteQuery, [cartId, req.session.user.id], (err) => {
    if (err) {
      console.error('Error removing from cart:', err);
      return res.status(500).json({ error: 'Failed to remove from cart' });
    }
    res.json({ success: true, message: 'Item removed from cart' });
  });
});

// Clear cart
router.delete('/api/cart', ensureAuthenticated, (req, res) => {
  const deleteQuery = 'DELETE FROM cart WHERE user_id = ?';
  db.query(deleteQuery, [req.session.user.id], (err) => {
    if (err) {
      console.error('Error clearing cart:', err);
      return res.status(500).json({ error: 'Failed to clear cart' });
    }
    res.json({ success: true, message: 'Cart cleared successfully' });
  });
});

module.exports = router;
const express = require('express');
const router = express.Router();
const db = require('../db');
const multer = require('multer');
const path = require('path');

// Multer setup for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../uploads'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

// Middleware to check if user is logged in
function ensureAuthenticated(req, res, next) {
  if (req.session.user) {
    return next();
  }
  res.status(401).json({ error: 'Please log in' });
}

// Add crop donation (with image upload)
router.post('/api/crop-donations', ensureAuthenticated, upload.single('image'), (req, res) => {
  const {
    cropName,
    cropQuantity,
    cropPrice,
    cropFreshness,
    cropType,
    cropDescription,
    cropLocation
  } = req.body;

  let imageUrl = '';
  if (req.file) {
    imageUrl = '/uploads/' + req.file.filename;
  }

  const query = `
    INSERT INTO crop_listings 
    (user_id, crop_name, crop_quantity, crop_price, crop_freshness, crop_type, crop_description, crop_location, image_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  db.query(query, [
    req.session.user.id,
    cropName,
    cropQuantity,
    cropPrice,
    cropFreshness,
    cropType,
    cropDescription,
    cropLocation,
    imageUrl
  ], (err, result) => {
    if (err) {
      console.error('Error adding crop donation:', err);
      return res.status(500).json({ error: 'Failed to add crop donation' });
    }
    res.json({ success: true, id: result.insertId });
  });
});

// Get all crop donations
router.get('/api/crop-donations', (req, res) => {
  const query = `
    SELECT cd.*, u.name as seller_name 
    FROM crop_listings cd 
    JOIN users u ON cd.user_id = u.id 
    ORDER BY cd.created_at DESC
  `;

  db.query(query, (err, results) => {
    if (err) {
      console.error('Error fetching crop donations:', err);
      return res.status(500).json({ error: 'Failed to fetch crop donations' });
    }
    res.json(results);
  });
});

// Get user's crop donations
router.get('/api/my-crop-donations', ensureAuthenticated, (req, res) => {
  const query = `
    SELECT * FROM crop_listings 
    WHERE user_id = ? 
    ORDER BY created_at DESC
  `;

  db.query(query, [req.session.user.id], (err, results) => {
    if (err) {
      console.error('Error fetching user crop donations:', err);
      return res.status(500).json({ error: 'Failed to fetch your crop donations' });
    }
    res.json(results);
  });
});

// Delete crop donation
router.delete('/api/crop-donations/:id', ensureAuthenticated, (req, res) => {
  const cropId = req.params.id;
  
  const query = 'UPDATE crop_listings SET status = ? WHERE id = ? AND user_id = ?';
  
  db.query(query, ['deleted', cropId, req.session.user.id], (err, result) => {
    if (err) {
      console.error('Error soft-deleting crop:', err);
      return res.status(500).json({ error: 'Failed to delete crop' });
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Crop not found' });
    }
    // Also remove this crop from all buyers' carts
    const deleteCartQuery = 'DELETE FROM cart WHERE crop_id = ?';
    db.query(deleteCartQuery, [cropId], (cartErr) => {
      if (cartErr) {
        console.error('Error deleting crop from buyers\' carts:', cartErr);
        // Still return success for crop deletion, but log cart error
      }
      res.json({ success: true });
    });
  });
});

// Add crop order
router.post('/api/crop-orders', ensureAuthenticated, (req, res) => {
  const { crop_donation_id, quantity, total_price } = req.body;

  // First, check and update crop quantity
  const getCropQuery = 'SELECT crop_quantity, status FROM crop_listings WHERE id = ?';
  db.query(getCropQuery, [crop_donation_id], (err, cropResults) => {
    if (err) {
      console.error('Error checking crop:', err);
      return res.status(500).json({ error: 'Failed to place order' });
    }
    if (cropResults.length === 0) {
      return res.status(404).json({ error: 'Crop not found' });
    }
    const crop = cropResults[0];
    if (crop.status === 'deleted' || parseFloat(crop.crop_quantity) < quantity) {
      return res.status(400).json({ error: 'Crop is not available or out of stock.' });
    }
    const newQuantity = parseFloat(crop.crop_quantity) - parseFloat(quantity);
    let updateCropQuery = 'UPDATE crop_listings SET crop_quantity = ?';
    let updateParams = [newQuantity];
    if (newQuantity === 0) {
      updateCropQuery += ', status = ?';
      updateParams.push('sold');
    }
    updateCropQuery += ' WHERE id = ?';
    updateParams.push(crop_donation_id);
    db.query(updateCropQuery, updateParams, (err) => {
      if (err) {
        console.error('Error updating crop quantity:', err);
        return res.status(500).json({ error: 'Failed to update crop quantity' });
      }
      // Place the order
      const orderQuery = `
        INSERT INTO crop_orders (user_id, crop_donation_id, quantity, total_price)
        VALUES (?, ?, ?, ?)
      `;
      db.query(orderQuery, [req.session.user.id, crop_donation_id, quantity, total_price], (err, result) => {
        if (err) {
          console.error('Error adding crop order:', err);
          return res.status(500).json({ error: 'Failed to place order' });
        }
        res.json({ success: true, id: result.insertId });
      });
    });
  });
});

module.exports = router;

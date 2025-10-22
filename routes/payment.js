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

// Create payment intent (mock implementation)
router.post('/api/create-payment-intent', ensureAuthenticated, async (req, res) => {
  try {
    const { amount, currency = 'inr' } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'Invalid amount' });
    }
    
    // Mock payment intent - in production, use Stripe or other payment gateway
    const paymentIntent = {
      id: 'pi_' + Math.random().toString(36).substr(2, 9),
      client_secret: 'pi_' + Math.random().toString(36).substr(2, 9) + '_secret',
      amount: amount,
      currency: currency,
      status: 'requires_payment_method'
    };
    
    res.json({
      success: true,
      paymentIntent: paymentIntent
    });
  } catch (error) {
    console.error('Error creating payment intent:', error);
    res.status(500).json({ error: 'Failed to create payment intent' });
  }
});

// Process payment and create order
router.post('/api/process-payment', ensureAuthenticated, async (req, res) => {
  try {
    const { payment_intent_id, cart_items, total_amount, payment_method } = req.body;
    
    if (!payment_intent_id || !cart_items || !total_amount) {
      return res.status(400).json({ error: 'Missing required fields' });
    }
    
    // Start transaction
    db.beginTransaction((err) => {
      if (err) {
        console.error('Transaction error:', err);
        return res.status(500).json({ error: 'Payment processing failed' });
      }
      
      // Create order
      const orderQuery = `
        INSERT INTO orders (user_id, total_amount, payment_intent_id, status)
        VALUES (?, ?, ?, 'completed')
      `;
      
      // Log payment method for mock purposes
      console.log(`Mock payment processed via ${payment_method || 'unknown'} for amount: ₹${total_amount}`);
      
      db.query(orderQuery, [req.session.user.id, total_amount, payment_intent_id], (err, orderResult) => {
        if (err) {
          return db.rollback(() => {
            console.error('Error creating order:', err);
            res.status(500).json({ error: 'Payment processing failed' });
          });
        }
        
        const orderId = orderResult.insertId;
        
        // Create order items
        const orderItemsQuery = `
          INSERT INTO order_items (order_id, crop_id, quantity, price)
          VALUES ?
        `;
        
        const orderItemsData = cart_items.map(item => [
          orderId,
          item.crop_id,
          item.quantity,
          item.price
        ]);
        
        db.query(orderItemsQuery, [orderItemsData], (err) => {
          if (err) {
            return db.rollback(() => {
              console.error('Error creating order items:', err);
              res.status(500).json({ error: 'Payment processing failed' });
            });
          }
          
          // Clear user's cart
          const clearCartQuery = 'DELETE FROM cart WHERE user_id = ?';
          
          db.query(clearCartQuery, [req.session.user.id], (err) => {
            if (err) {
              return db.rollback(() => {
                console.error('Error clearing cart:', err);
                res.status(500).json({ error: 'Payment processing failed' });
              });
            }
            
            // Commit transaction
            db.commit((err) => {
              if (err) {
                return db.rollback(() => {
                  console.error('Transaction commit error:', err);
                  res.status(500).json({ error: 'Payment processing failed' });
                });
              }
              
              res.json({
                success: true,
                message: 'Payment processed successfully',
                order_id: orderId
              });
            });
          });
        });
      });
    });
  } catch (error) {
    console.error('Error processing payment:', error);
    res.status(500).json({ error: 'Payment processing failed' });
  }
});

// Get user orders
router.get('/api/orders', ensureAuthenticated, (req, res) => {
  const query = `
    SELECT o.*, 
           GROUP_CONCAT(CONCAT(cd.crop_name, ' (', oi.quantity, 'kg)') SEPARATOR ', ') as items
    FROM orders o
    LEFT JOIN order_items oi ON o.id = oi.order_id
    LEFT JOIN crop_donations cd ON oi.crop_id = cd.id
    WHERE o.user_id = ?
    GROUP BY o.id
    ORDER BY o.created_at DESC
  `;
  
  db.query(query, [req.session.user.id], (err, results) => {
    if (err) {
      console.error('Error fetching orders:', err);
      return res.status(500).json({ error: 'Failed to fetch orders' });
    }
    res.json(results);
  });
});

module.exports = router;
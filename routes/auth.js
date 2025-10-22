const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();

// Get the MySQL connection from the main app
const db = require('../db');

// Redirect authenticated users away from login/register
function forwardAuthenticated(req, res, next) {
  if (!req.session.user) {
    return next();
  }
  res.redirect('/category-selection');
}

// Register page
router.get('/register', forwardAuthenticated, (req, res) => {
  res.render('register');
});

// Register handle
router.post('/register', async (req, res) => {
  const { name, email, password, password2 } = req.body;
  let errors = [];

  if (!name || !email || !password || !password2) {
    errors.push({ msg: 'Please enter all fields' });
  }
  if (password !== password2) {
    errors.push({ msg: 'Passwords do not match' });
  }
  if (password.length < 6) {
    errors.push({ msg: 'Password must be at least 6 characters' });
  }

  if (errors.length > 0) {
    return res.render('register', { errors, name, email, password, password2 });
  }

  db.query('SELECT * FROM users WHERE email = ?', [email], async (err, results) => {
    if (results && results.length > 0) {
      errors.push({ msg: 'Email already registered' });
      return res.render('register', { errors, name, email, password, password2 });
    } else {
      const hashedPassword = await bcrypt.hash(password, 10);
      db.query('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', [name, email, hashedPassword], (err, result) => {
        if (err) throw err;
        req.flash('success_msg', 'You are now registered and can log in');
        res.redirect('/login');
      });
    }
  });
});

// Login page
router.get('/login', forwardAuthenticated, (req, res) => {
  res.render('login');
});

// Login handle
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  db.query('SELECT * FROM users WHERE email = ?', [email], async (err, results) => {
    if (err) throw err;
    if (!results || results.length === 0) {
      req.flash('error_msg', 'No user found with that email');
      return res.redirect('/login');
    }
    const user = results[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (isMatch) {
      req.session.user = { id: user.id, name: user.name, email: user.email };
      req.flash('success_msg', 'You are now logged in');
      res.redirect('/category-selection');
    } else {
      req.flash('error_msg', 'Incorrect password');
      res.redirect('/login');
    }
  });
});

// Logout handle
router.get('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      console.error('Session destroy error:', err);
    }
    res.clearCookie('connect.sid'); // Clear session cookie
    res.redirect('/login');
  });
});

module.exports = router;

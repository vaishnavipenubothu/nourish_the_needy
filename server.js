const express = require('express');
const path = require('path');
const mysql = require('mysql2');
const session = require('express-session');
const MySQLStore = require('express-mysql-session')(session);
const flash = require('connect-flash');
const bodyParser = require('body-parser');
const dotenv = require('dotenv');

dotenv.config();

const app = express();


const db = mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || 'Gmanideep1802$',
  database: process.env.DB_NAME || 'food_donation',
});

db.connect((err) => {
  if (err) {
    console.error('MySQL connection error:', err);
  } else {
    console.log('Connected to MySQL');
  }
});


app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Static files
app.use(express.static(path.join(__dirname, 'public')));
// Serve uploaded images
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Body parser
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// Session
const sessionStore = new MySQLStore({}, db.promise());
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'secret',
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: { maxAge: 1000 * 60 * 60 * 24 },
  })
);

// Flash messages
app.use(flash());

// Global variables for flash
app.use((req, res, next) => {
  res.locals.success_msg = req.flash('success_msg');
  res.locals.error_msg = req.flash('error_msg');
  res.locals.error = req.flash('error');
  res.locals.user = req.session.user || null;
  next();
});

// Authentication middleware
function ensureAuthenticated(req, res, next) {
  if (req.session.user) {
    return next();
  }
  req.flash('error_msg', 'Please log in to view that resource');
  res.redirect('/login');
}

// Redirect authenticated users away from login/register
function forwardAuthenticated(req, res, next) {
  if (!req.session.user) {
    return next();
  }
  res.redirect('/category-selection');
}

// Auth routes
const authRoutes = require('./routes/auth');
app.use('/', authRoutes);



// Food donation routes
const foodDonationRoutes = require('./routes/food-donations');
app.use('/', foodDonationRoutes);

// Crop donation routes
const cropDonationRoutes = require('./routes/crop-donations');
app.use('/', cropDonationRoutes);

// Cart routes
const cartRoutes = require('./routes/cart');
app.use('/', cartRoutes);

// Payment routes
const paymentRoutes = require('./routes/payment');
app.use('/', paymentRoutes);

// Location routes
const locationRoutes = require('./routes/location');
app.use('/', locationRoutes);


// Category selection route (protected)
app.get('/category-selection', ensureAuthenticated, (req, res) => {
  res.render('category-selection', { user: req.session.user });
});

// Food Dashboard route (protected)
app.get('/food-dashboard', ensureAuthenticated, (req, res) => {
  res.render('food-dashboard', { user: req.session.user });
});

// Crop Dashboard route (protected)
app.get('/crop-dashboard', ensureAuthenticated, (req, res) => {
  res.render('crop-dashboard', { user: req.session.user });
});

// User Dashboard route (protected)
app.get('/user-dashboard', ensureAuthenticated, (req, res) => {
  res.render('user-dashboard', { user: req.session.user });
});

// Legacy dashboard route - redirect to category selection
app.get('/dashboard', ensureAuthenticated, (req, res) => {
  res.redirect('/category-selection');
});

// Location route (protected) - serves the location page
app.get('/location', ensureAuthenticated, (req, res) => {
  res.render('location', { user: req.session.user });
});

// Home route - always redirect to login
app.get('/', (req, res) => {
  res.redirect('/login');
});

// 404 handler
app.use((req, res) => {
  res.status(404).render('404');
});

const PORT = process.env.PORT || 3004;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

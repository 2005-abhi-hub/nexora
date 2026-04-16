const express = require('express');
const bodyParser = require('body-parser');
const session = require('express-session');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Data file path (local storage via JSON)
const DATA_FILE = path.join(__dirname, 'data', 'users.json');

// Initialize data file if not exists
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2));
}

// Helper: read users
function getUsers() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
  } catch { return []; }
}

// Helper: save users
function saveUsers(users) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(users, null, 2));
}

// Middleware
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(session({
  secret: 'nexora-secret-key-2025',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 1000 * 60 * 60 } // 1 hour
}));

// ── ROUTES ──

// Landing page
app.get('/', (req, res) => {
  res.render('index', { user: req.session.user || null });
});

// Login page
app.get('/login', (req, res) => {
  if (req.session.user) return res.redirect('/dashboard');
  res.render('login', { error: null, success: null });
});

// Signup page
app.get('/signup', (req, res) => {
  if (req.session.user) return res.redirect('/dashboard');
  res.render('signup', { error: null });
});

// Dashboard (protected)
app.get('/dashboard', (req, res) => {
  if (!req.session.user) return res.redirect('/login');
  res.render('dashboard', { user: req.session.user });
});

// Logout
app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

// ── POST: Signup ──
app.post('/signup', (req, res) => {
  const { fullname, email, password, confirmPassword } = req.body;
  const users = getUsers();

  if (!fullname || !email || !password || !confirmPassword) {
    return res.render('signup', { error: 'All fields are required.' });
  }
  if (password !== confirmPassword) {
    return res.render('signup', { error: 'Passwords do not match.' });
  }
  if (password.length < 6) {
    return res.render('signup', { error: 'Password must be at least 6 characters.' });
  }
  if (users.find(u => u.email === email.toLowerCase())) {
    return res.render('signup', { error: 'An account with this email already exists.' });
  }

  const newUser = {
    id: Date.now().toString(),
    fullname: fullname.trim(),
    email: email.toLowerCase().trim(),
    password, // In production, use bcrypt hashing
    createdAt: new Date().toISOString()
  };

  users.push(newUser);
  saveUsers(users);

  // Auto-login after signup
  req.session.user = { id: newUser.id, fullname: newUser.fullname, email: newUser.email };
  res.redirect('/dashboard');
});

// ── POST: Login ──
app.post('/login', (req, res) => {
  const { email, password } = req.body;
  const users = getUsers();

  if (!email || !password) {
    return res.render('login', { error: 'Please fill in all fields.', success: null });
  }

  const user = users.find(u => u.email === email.toLowerCase() && u.password === password);
  if (!user) {
    return res.render('login', { error: 'Invalid email or password.', success: null });
  }

  req.session.user = { id: user.id, fullname: user.fullname, email: user.email };
  res.redirect('/dashboard');
});

// Start server
app.listen(PORT, () => {
  console.log(`\n✦ Nexora server running at http://localhost:${PORT}\n`);
});

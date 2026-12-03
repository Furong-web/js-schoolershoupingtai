require('dotenv').config();
const express = require('express');
const app = express();

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const session = require('express-session');
const path = require('path');





app.use('/css', express.static(path.join(__dirname, 'public', 'css'), {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.css')) {
      res.setHeader('Content-Type', 'text/css; charset=utf-8');
    }
  }
}));

app.use('/js', express.static(path.join(__dirname, 'public', 'js')));
app.use('/images', express.static(path.join(__dirname, 'public', 'images')));
app.use('/uploads', express.static(path.join(__dirname, 'public', 'uploads')));

app.use(session({
  secret: process.env.SESSION_SECRET || 'your_session_secret_change_me',
  resave: false,
  saveUninitialized: true,
  cookie: { maxAge: 1000 * 60 * 60 * 24 * 15 }
}));

const { checkLogin, checkGuest, securityHeaders } = require('./utils/auth');
app.use(securityHeaders);

const userRoutes = require('./routes/user');
const noteRoutes = require('./routes/note');

app.use('/api/user', userRoutes);
app.use('/api/note', noteRoutes);

app.get('/', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.get('/login', checkGuest, (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

app.get('/register', checkGuest, (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'register.html'));
});

app.get('/add', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'add.html'));
});

app.get('/edit', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'add.html'));
});

app.get('/detail', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'detail.html'));
});

app.get('/profile', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'profile.html'));
});

app.get('/draw', checkLogin, (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'draw.html'));
});

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});

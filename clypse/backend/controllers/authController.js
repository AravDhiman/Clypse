const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !name.trim()) throw new ApiError(400, 'Please enter your name.');
  if (!email || !EMAIL_RE.test(email)) throw new ApiError(400, 'Please enter a valid email address.');
  if (!password || password.length < 6) throw new ApiError(400, 'Password must be at least 6 characters.');

  const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
  if (existing.length > 0) {
    throw new ApiError(409, 'An account with that email already exists.');
  }

  const hashed = await bcrypt.hash(password, 10);
  const [result] = await pool.query(
    'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
    [name.trim(), email.toLowerCase(), hashed]
  );

  const user = { id: result.insertId, name: name.trim(), email: email.toLowerCase() };
  const token = signToken(user);

  res.status(201).json({ success: true, message: 'Account created.', token, user });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) throw new ApiError(400, 'Please enter your email and password.');

  const [rows] = await pool.query(
    'SELECT id, name, email, password FROM users WHERE email = ?',
    [email.toLowerCase()]
  );

  if (rows.length === 0) throw new ApiError(401, 'Invalid email or password.');

  const dbUser = rows[0];
  const match = await bcrypt.compare(password, dbUser.password);
  if (!match) throw new ApiError(401, 'Invalid email or password.');

  const user = { id: dbUser.id, name: dbUser.name, email: dbUser.email };
  const token = signToken(user);

  res.json({ success: true, message: 'Welcome back.', token, user });
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    'SELECT id, name, email, created_at FROM users WHERE id = ?',
    [req.user.id]
  );
  if (rows.length === 0) throw new ApiError(404, 'User not found.');
  res.json({ success: true, user: rows[0] });
});

// PUT /api/auth/profile
const updateProfile = asyncHandler(async (req, res) => {
  const name = (req.body.name || '').trim();

  if (name.length < 2) throw new ApiError(400, 'Name must be at least 2 characters.');
  if (name.length > 100) throw new ApiError(400, 'Name must be 100 characters or fewer.');

  await pool.query('UPDATE users SET name = ? WHERE id = ?', [name, req.user.id]);

  const [rows] = await pool.query('SELECT id, name, email FROM users WHERE id = ?', [req.user.id]);
  if (rows.length === 0) throw new ApiError(404, 'User not found.');

  // Re-issue the token so the name embedded in it stays current
  res.json({ success: true, message: 'Profile updated.', token: signToken(rows[0]), user: rows[0] });
});

// PUT /api/auth/password
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) throw new ApiError(400, 'Please fill in all fields.');
  if (newPassword.length < 6) throw new ApiError(400, 'New password must be at least 6 characters.');
  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must be different from your current one.');
  }

  const [rows] = await pool.query('SELECT password FROM users WHERE id = ?', [req.user.id]);
  if (rows.length === 0) throw new ApiError(404, 'User not found.');

  const match = await bcrypt.compare(currentPassword, rows[0].password);
  if (!match) throw new ApiError(400, 'Your current password is incorrect.');

  const hashed = await bcrypt.hash(newPassword, 10);
  await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashed, req.user.id]);

  res.json({ success: true, message: 'Password updated.' });
});

module.exports = { register, login, getMe, updateProfile, changePassword };

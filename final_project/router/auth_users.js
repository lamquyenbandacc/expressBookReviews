const express = require('express');
const jwt = require('jsonwebtoken');
const { scryptSync, timingSafeEqual, randomBytes } = require('node:crypto');
const books = require('./booksdb.js');
const regd_users = express.Router();
const users = [];
const JWT_SECRET = process.env.JWT_SECRET || 'book-review-course-secret';
const isValid = (username) => typeof username === 'string' && /^[A-Za-z0-9._-]{3,32}$/.test(username);
const authenticatedUser = (username, password) => {
  const user = users.find((entry) => entry.username === username);
  if (!user || typeof password !== 'string') return false;
  return timingSafeEqual(scryptSync(password, user.salt, 64), user.passwordHash);
};
const registerUser = (username, password) => {
  if (!isValid(username) || typeof password !== 'string' || password.length < 8 || users.some((user) => user.username === username)) return false;
  const salt = randomBytes(16).toString('hex');
  users.push({ username, salt, passwordHash: scryptSync(password, salt, 64) });
  return true;
};
regd_users.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!authenticatedUser(username, password)) return res.status(401).json({ message: 'Invalid username or password.' });
  const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '2h' });
  req.session.user = username;
  return res.json({ message: 'Login successful.', token });
});
regd_users.put('/auth/review/:isbn', (req, res) => {
  const username = req.session.user;
  const book = books[req.params.isbn];
  if (!username) return res.status(401).json({ message: 'Authentication required.' });
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  if (typeof req.body?.review !== 'string' || !req.body.review.trim()) return res.status(400).json({ message: 'A review is required.' });
  book.reviews[username] = req.body.review.trim();
  return res.json({ message: 'Review added or updated successfully.', reviews: book.reviews });
});
regd_users.delete('/auth/review/:isbn', (req, res) => {
  const username = req.session.user;
  const book = books[req.params.isbn];
  if (!username) return res.status(401).json({ message: 'Authentication required.' });
  if (!book) return res.status(404).json({ message: 'Book not found.' });
  if (!Object.prototype.hasOwnProperty.call(book.reviews, username)) return res.status(404).json({ message: 'Review not found.' });
  delete book.reviews[username];
  return res.json({ message: 'Review deleted successfully.', reviews: book.reviews });
});
module.exports = { authenticated: regd_users, isValid, authenticatedUser, registerUser, users, JWT_SECRET };

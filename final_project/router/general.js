const express = require('express');
const axios = require('axios');
const books = require('./booksdb.js');
const { isValid, registerUser } = require('./auth_users.js');
const public_users = express.Router();

const clone = (value) => JSON.parse(JSON.stringify(value));
const apiBaseUrl = () => process.env.BOOKS_API_BASE_URL || 'http://localhost:5000';
const findByField = (field, value) => Object.fromEntries(
  Object.entries(books).filter(([, book]) => book[field].toLocaleLowerCase() === String(value).trim().toLocaleLowerCase())
);

// Promise based Axios helpers required by the assignment.
const getAllBooks = async () => (await axios.get('/', { baseURL: apiBaseUrl() })).data;
const getBookByISBN = async (isbn) => (await axios.get(`/isbn/${encodeURIComponent(isbn)}`, { baseURL: apiBaseUrl() })).data;
const getBooksByAuthor = async (author) => (await axios.get(`/author/${encodeURIComponent(author)}`, { baseURL: apiBaseUrl() })).data;
const getBooksByTitle = async (title) => (await axios.get(`/title/${encodeURIComponent(title)}`, { baseURL: apiBaseUrl() })).data;
const getBookReview = async (isbn) => (await axios.get(`/review/${encodeURIComponent(isbn)}`, { baseURL: apiBaseUrl() })).data;

public_users.post('/register', (req, res, next) => {
  try {
    const { username, password } = req.body || {};
    if (!isValid(username) || typeof password !== 'string' || password.length < 8) return res.status(400).json({ message: 'Username and password are required.' });
    if (!registerUser(username, password)) return res.status(409).json({ message: 'Username is already registered.' });
    return res.status(201).json({ message: 'User registered successfully.' });
  } catch (error) { return next(error); }
});
public_users.get('/', (req, res) => res.json(clone(books)));
public_users.get('/isbn/:isbn', (req, res) => {
  const book = books[req.params.isbn];
  return book ? res.json(clone(book)) : res.status(404).json({ message: 'Book not found.' });
});
public_users.get('/author/:author', (req, res) => res.json(clone(findByField('author', req.params.author))));
public_users.get('/title/:title', (req, res) => res.json(clone(findByField('title', req.params.title))));
public_users.get('/review/:isbn', (req, res) => {
  const book = books[req.params.isbn];
  return book ? res.json(clone(book.reviews)) : res.status(404).json({ message: 'Book not found.' });
});

module.exports = { general: public_users, getAllBooks, getBookByISBN, getBooksByAuthor, getBooksByTitle, getBookReview };

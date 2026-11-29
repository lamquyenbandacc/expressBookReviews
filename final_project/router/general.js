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

const requestJson = async (path, allowEmpty = false) => {
  try {
    const response = await axios.get(path, { baseURL: apiBaseUrl(), timeout: 5000 });
    if (response.data == null || (!allowEmpty && typeof response.data === 'object' && Object.keys(response.data).length === 0)) throw new Error('No matching books were returned.');
    return response.data;
  } catch (error) {
    const status = error.response?.status;
    const detail = status ? `Request failed with status ${status}.` : error.message;
    const wrapped = new Error(`Book API request failed: ${detail}`);
    wrapped.cause = error;
    throw wrapped;
  }
};

// Promise based Axios helpers required by the assignment. Each helper reports failures explicitly.
const getAllBooks = async () => {
  try { return await requestJson('/'); }
  catch (error) { throw new Error(`Unable to retrieve all books: ${error.message}`, { cause: error }); }
};
const getBookByISBN = async (isbn) => {
  try { return await requestJson(`/isbn/${encodeURIComponent(isbn)}`); }
  catch (error) { throw new Error(`Unable to retrieve ISBN ${isbn}: ${error.message}`, { cause: error }); }
};
const getBooksByAuthor = async (author) => {
  try { return await requestJson(`/author/${encodeURIComponent(author)}`); }
  catch (error) { throw new Error(`Unable to retrieve books by author: ${error.message}`, { cause: error }); }
};
const getBooksByTitle = async (title) => {
  try { return await requestJson(`/title/${encodeURIComponent(title)}`); }
  catch (error) { throw new Error(`Unable to retrieve books by title: ${error.message}`, { cause: error }); }
};
const getBookReview = async (isbn) => {
  try { return await requestJson(`/review/${encodeURIComponent(isbn)}`, true); }
  catch (error) { throw new Error(`Unable to retrieve review for ISBN ${isbn}: ${error.message}`, { cause: error }); }
};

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

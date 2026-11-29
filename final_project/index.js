const express = require('express');
const jwt = require('jsonwebtoken');
const session = require('express-session');
const customer_routes = require('./router/auth_users.js').authenticated;
const { JWT_SECRET } = require('./router/auth_users.js');
const genl_routes = require('./router/general.js').general;
const app = express();
app.use(express.json());
app.use('/customer', session({ secret: 'fingerprint_customer', resave: false, saveUninitialized: false }));
app.use('/customer/auth', (req, res, next) => {
  const header = req.get('Authorization');
  if (header && header.startsWith('Bearer ')) {
    try { req.session.user = jwt.verify(header.slice(7), JWT_SECRET).username; }
    catch (error) { return res.status(401).json({ message: 'Invalid or expired token.' }); }
  }
  return next();
});
const PORT = process.env.PORT || 5000;
app.use('/customer', customer_routes);
app.use('/', genl_routes);
if (require.main === module) app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
module.exports = app;

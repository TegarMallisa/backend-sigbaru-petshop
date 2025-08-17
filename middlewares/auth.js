const jwt = require('jsonwebtoken');
require('dotenv').config();

// Middleware untuk autentikasi (memeriksa token)
const authenticate = (req, res, next) => {
  const token = req.headers['authorization'];

  if (!token) {
    return res.status(403).json({ message: 'Token is required' });
  }

  const actualToken = token.split(' ')[1];

  jwt.verify(actualToken, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).json({ message: 'Unauthorized - Token is invalid or expired' });
    }
    req.user = decoded;
    next();
  });
};

module.exports = authenticate;
require('dotenv').config();

module.exports = {
  secret: process.env.JWT_SECRET || 'internal_mall_jwt_secret_key_2026',
  expiresIn: process.env.JWT_EXPIRES_IN || '24h'
};

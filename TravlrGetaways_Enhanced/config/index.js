/**
 * Centralized configuration for Travlr Getaways.
 * Keeps environment-dependent values in one place for portability and maintainability.
 */
require('dotenv').config();

const config = {
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:4200',
  apiBaseUrl: process.env.API_BASE_URL || 'http://localhost:3000',
  jwtSecret: process.env.JWT_SECRET || '',
  nodeEnv: process.env.NODE_ENV || 'development'
};

module.exports = config;

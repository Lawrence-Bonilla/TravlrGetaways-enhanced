const express = require('express');
const router = express.Router();

const tripsController = require('../controllers/trips');
const bookingsController = require('../controllers/bookings');
const authController = require('../controllers/authentication');
const { authenticateJWT } = require('../middleware/auth');

router.route('/login')
  .post(authController.login);

router.route('/register')
  .post(authController.register);

router.route('/trips')
  .get(tripsController.tripsList)
  .post(authenticateJWT, tripsController.tripsAdd);

router.route('/trips/:tripCode')
  .get(tripsController.tripsFindByCode)
  .put(authenticateJWT, tripsController.tripsUpdateTrip);

// Database enhancement: bookings
router.route('/bookings')
  .get(authenticateJWT, bookingsController.bookingsListMine)
  .post(authenticateJWT, bookingsController.bookingsCreate);

router.route('/bookings/stats/top-trips')
  .get(authenticateJWT, bookingsController.bookingsTopTrips);

module.exports = router;

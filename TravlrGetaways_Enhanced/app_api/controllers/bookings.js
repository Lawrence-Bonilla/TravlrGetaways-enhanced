const mongoose = require('mongoose');

const Trip = mongoose.model('trips');
const Booking = mongoose.model('bookings');

function sendJSONResponse(res, status, content) {
  return res.status(status).json(content);
}

function parseISODate(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function parsePositiveInt(value, fallback) {
  const n = parseInt(String(value), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function nightsBetween(start, end) {
  const ms = end.getTime() - start.getTime();
  const days = Math.ceil(ms / (1000 * 60 * 60 * 24));
  return Math.max(1, days);
}

function priceToNumber(perPerson) {
  const n = Number.parseFloat(String(perPerson).trim());
  return Number.isFinite(n) ? n : 0;
}

/**
 * POST /api/bookings
 * Creates a booking for the authenticated user.
 *
 * Demonstrates safe state changes:
 * - Prefer MongoDB transaction when available
 * - Fallback to compensating strategy (delete booking on failed counter update)
 */
const bookingsCreate = async (req, res) => {
  try {
    if (!req.auth || !req.auth._id) {
      return sendJSONResponse(res, 401, { message: 'Authentication required' });
    }

    const { tripCode, startDate, endDate, guests } = req.body || {};

    if (!tripCode) {
      return sendJSONResponse(res, 400, { message: 'tripCode is required' });
    }

    const start = parseISODate(startDate);
    const end = parseISODate(endDate);
    if (!start || !end) {
      return sendJSONResponse(res, 400, { message: 'startDate and endDate must be valid dates' });
    }
    if (end <= start) {
      return sendJSONResponse(res, 400, { message: 'endDate must be after startDate' });
    }

    const guestCount = parsePositiveInt(guests, 1);

    const normalizedCode = String(tripCode).trim().toUpperCase();
    const trip = await Trip.findOne({ code: normalizedCode }).exec();
    if (!trip) {
      return sendJSONResponse(res, 404, { message: 'Trip not found' });
    }

    // Inventory guard (lightweight, demonstrative)
    // Uses atomic increment in the write step below.
    const perPerson = priceToNumber(trip.perPerson);
    const nights = nightsBetween(start, end);
    const totalPrice = Number((perPerson * nights * guestCount).toFixed(2));

    const bookingDoc = {
      userId: new mongoose.Types.ObjectId(req.auth._id),
      tripCode: normalizedCode,
      tripSnapshot: {
        name: trip.name,
        resort: trip.resort,
        perPerson: String(trip.perPerson)
      },
      startDate: start,
      endDate: end,
      guests: guestCount,
      totalPrice
    };

    // Try transaction first (requires replica set / mongos). If unavailable, fall back safely.
    let session;
    try {
      session = await mongoose.startSession();
      session.startTransaction();

      // Increment bookingsCount only if under maxBookings
      const updatedTrip = await Trip.findOneAndUpdate(
        {
          code: normalizedCode,
          $expr: {
            $lt: [
              { $ifNull: ['$bookingsCount', 0] },
              { $ifNull: ['$maxBookings', 50] }
            ]
          }
        },
        { $inc: { bookingsCount: 1 } },
        { new: true, session }
      ).exec();

      if (!updatedTrip) {
        await session.abortTransaction();
        return sendJSONResponse(res, 409, { message: 'Trip is fully booked' });
      }

      const created = await Booking.create([bookingDoc], { session });
      await session.commitTransaction();
      return sendJSONResponse(res, 201, created[0]);
    } catch (txErr) {
      // Transaction not supported or failed; use compensation strategy.
      if (session) {
        try { await session.endSession(); } catch (_) {}
      }

      // Compensating strategy:
      // 1) Create booking
      // 2) Atomically increment bookingsCount if capacity allows
      // 3) If step 2 fails, delete booking to avoid inconsistent state
      const created = await Booking.create(bookingDoc);

      const updatedTrip = await Trip.findOneAndUpdate(
        {
          code: normalizedCode,
          $expr: {
            $lt: [
              { $ifNull: ['$bookingsCount', 0] },
              { $ifNull: ['$maxBookings', 50] }
            ]
          }
        },
        { $inc: { bookingsCount: 1 } },
        { new: true }
      ).exec();

      if (!updatedTrip) {
        await Booking.deleteOne({ _id: created._id }).exec();
        return sendJSONResponse(res, 409, { message: 'Trip is fully booked' });
      }

      return sendJSONResponse(res, 201, created);
    } finally {
      if (session) {
        try { await session.endSession(); } catch (_) {}
      }
    }
  } catch (err) {
    return sendJSONResponse(res, 500, {
      message: 'Failed to create booking',
      details: String(err)
    });
  }
};

/**
 * GET /api/bookings
 * Lists the authenticated user's bookings (most recent first).
 */
const bookingsListMine = async (req, res) => {
  try {
    if (!req.auth || !req.auth._id) {
      return sendJSONResponse(res, 401, { message: 'Authentication required' });
    }

    const items = await Booking.find({ userId: req.auth._id })
      .sort({ createdAt: -1 })
      .limit(100)
      .exec();

    return sendJSONResponse(res, 200, items);
  } catch (err) {
    return sendJSONResponse(res, 500, {
      message: 'Failed to retrieve bookings',
      details: String(err)
    });
  }
};

/**
 * GET /api/bookings/stats/top-trips
 * Demonstrates an aggregation pipeline (database skill).
 */
const bookingsTopTrips = async (req, res) => {
  try {
    const limit = Math.min(parsePositiveInt(req.query.limit, 5), 20);

    const results = await Booking.aggregate([
      { $match: { status: 'confirmed' } },
      {
        $group: {
          _id: '$tripCode',
          bookings: { $sum: 1 },
          revenue: { $sum: '$totalPrice' },
          name: { $first: '$tripSnapshot.name' },
          resort: { $first: '$tripSnapshot.resort' }
        }
      },
      { $sort: { bookings: -1, revenue: -1 } },
      { $limit: limit },
      {
        $project: {
          _id: 0,
          tripCode: '$_id',
          name: 1,
          resort: 1,
          bookings: 1,
          revenue: 1
        }
      }
    ]).exec();

    return sendJSONResponse(res, 200, { limit, results });
  } catch (err) {
    return sendJSONResponse(res, 500, {
      message: 'Failed to compute stats',
      details: String(err)
    });
  }
};

module.exports = {
  bookingsCreate,
  bookingsListMine,
  bookingsTopTrips
};

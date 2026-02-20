const mongoose = require('mongoose');
const { LRUCache } = require('../utils/lruCache');

const Trip = mongoose.model('trips');
const Model = mongoose.model('trips');

/**
 * Standardized JSON response helper to keep controller logic consistent.
 */
function sendJSONResponse(res, status, content) {
  return res.status(status).json(content);
}

/**
 * Algorithms/Data Structures enhancement:
 * - Server-side pagination, sorting, and filtering to avoid full-collection reads.
 * - LRU cache to reduce repeated database reads for common list queries.
 *
 * Cache key includes the query-shaping parameters so each distinct query has its own entry.
 */
const tripsListCache = new LRUCache({ maxSize: 50, ttlMs: 60_000 });

function buildCacheKey(params) {
  // Stable stringify: sort keys for consistent cache keys
  const ordered = {};
  Object.keys(params).sort().forEach((k) => { ordered[k] = params[k]; });
  return JSON.stringify(ordered);
}

function parsePositiveInt(value, fallback) {
  const n = parseInt(String(value), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

function buildTripFilter(query) {
  const filter = {};

  // Simple filter example: /api/trips?resort=Hawaii
  if (query.resort) {
    // Case-insensitive "contains" match for usability; safe because it's a controlled field.
    filter.resort = { $regex: String(query.resort), $options: 'i' };
  }

  // Optional filter: /api/trips?name=beach
  if (query.name) {
    filter.name = { $regex: String(query.name), $options: 'i' };
  }

  return filter;
}

function buildSort(sortParam) {
  // Allowlist sort fields to avoid arbitrary sorting keys.
  const allowed = new Set(['name', 'start', 'length', 'resort', 'code']);
  if (!sortParam) return { name: 1 };

  const raw = String(sortParam);
  const desc = raw.startsWith('-');
  const field = desc ? raw.slice(1) : raw;

  if (!allowed.has(field)) return { name: 1 };
  return { [field]: desc ? -1 : 1 };
}

/**
 * GET: /api/trips
 * Lists trips.
 *
 * Backward compatible behavior:
 * - If no pagination params are provided, returns the full array (legacy client behavior).
 * - If `page` and `limit` are provided, returns a paginated object:
 *     { items, page, limit, total, pages, sort, filters }
 */
const tripsList = async (req, res) => {
  try {
    const hasPaging = req.query.page !== undefined || req.query.limit !== undefined;

    const filter = buildTripFilter(req.query);
    const sort = buildSort(req.query.sort);

    // Legacy behavior: return all trips if no paging requested (keeps older UI working).
    if (!hasPaging) {
      const trips = await Model.find(filter).sort(sort).exec();
      return sendJSONResponse(res, 200, trips);
    }

    const page = parsePositiveInt(req.query.page, 1);
    const limit = parsePositiveInt(req.query.limit, 6);

    // Enforce a reasonable upper bound to prevent excessive payloads
    const safeLimit = Math.min(limit, 100);

    const cacheKey = buildCacheKey({
      page,
      limit: safeLimit,
      sort: req.query.sort || 'name',
      resort: req.query.resort || '',
      name: req.query.name || ''
    });

    const cached = tripsListCache.get(cacheKey);
    if (cached) {
      res.set('X-Cache', 'HIT');
      return sendJSONResponse(res, 200, cached);
    }

    const skip = (page - 1) * safeLimit;

    const [total, items] = await Promise.all([
      Model.countDocuments(filter).exec(),
      Model.find(filter).sort(sort).skip(skip).limit(safeLimit).exec()
    ]);

    const pages = Math.max(1, Math.ceil(total / safeLimit));
    const response = {
      items,
      page,
      limit: safeLimit,
      total,
      pages,
      sort: req.query.sort || 'name',
      filters: {
        resort: req.query.resort || null,
        name: req.query.name || null
      }
    };

    tripsListCache.set(cacheKey, response);
    res.set('X-Cache', 'MISS');
    return sendJSONResponse(res, 200, response);
  } catch (err) {
    return sendJSONResponse(res, 500, {
      message: 'Failed to retrieve trips',
      details: String(err)
    });
  }
};

/**
 * GET: /api/trips/:tripCode
 * Returns a single trip by code (single-object response).
 */
const tripsFindByCode = async (req, res) => {
  try {
    const trip = await Model.findOne({ code: req.params.tripCode }).exec();

    if (!trip) {
      return sendJSONResponse(res, 404, { message: 'Trip not found' });
    }

    return sendJSONResponse(res, 200, trip);
  } catch (err) {
    return sendJSONResponse(res, 500, {
      message: 'Failed to retrieve trip',
      details: String(err)
    });
  }
};

/**
 * POST: /api/trips
 * Adds a new trip.
 */
const tripsAdd = async (req, res) => {
  try {
    const { code, name, length, start, resort, perPerson, image, description } = req.body || {};

    // Basic validation to prevent empty records
    if (!code || !name) {
      return sendJSONResponse(res, 400, { message: 'Trip code and name are required' });
    }

    const newTrip = new Trip({
      code,
      name,
      length,
      start,
      resort,
      perPerson,
      image,
      description
    });

    const saved = await newTrip.save();

    // Invalidate cached list queries to avoid stale results
    tripsListCache.clear();

    return sendJSONResponse(res, 201, saved);
  } catch (err) {
    return sendJSONResponse(res, 400, {
      message: 'Failed to create trip',
      details: String(err)
    });
  }
};

/**
 * PUT: /api/trips/:tripCode
 * Updates an existing trip.
 */
const tripsUpdateTrip = async (req, res) => {
  try {
    const update = {
      code: req.body.code,
      name: req.body.name,
      length: req.body.length,
      start: req.body.start,
      resort: req.body.resort,
      perPerson: req.body.perPerson,
      image: req.body.image,
      description: req.body.description
    };

    const updated = await Model.findOneAndUpdate(
      { code: req.params.tripCode },
      update,
      { new: true, runValidators: true }
    ).exec();

    if (!updated) {
      return sendJSONResponse(res, 404, { message: 'Trip not found for update' });
    }

    // Invalidate cached list queries to avoid stale results
    tripsListCache.clear();

    // 200 OK for update with updated record
    return sendJSONResponse(res, 200, updated);
  } catch (err) {
    return sendJSONResponse(res, 400, {
      message: 'Failed to update trip',
      details: String(err)
    });
  }
};

module.exports = {
  tripsList,
  tripsFindByCode,
  tripsAdd,
  tripsUpdateTrip
};

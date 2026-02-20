const mongoose = require('mongoose');

/**
 * Database enhancement (Milestone Four): schema hardening + indexing.
 *
 * Goals:
 * - Stronger validation rules to prevent bad writes (required fields, trimming, bounds checks).
 * - Indexes aligned to common query patterns (code lookup, name/resort filtering, start sorting).
 * - Lightweight inventory fields to support a safe booking workflow (maxBookings/bookingsCount).
 */

function normalizeCode(v) {
  return String(v || '').trim().toUpperCase();
}

function isNumericString(v) {
  if (v === undefined || v === null) return false;
  const s = String(v).trim();
  return /^\d+(?:\.\d{1,2})?$/.test(s);
}

const tripSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      trim: true,
      set: normalizeCode,
      validate: {
        validator: (v) => /^[A-Z0-9]{6,12}$/.test(String(v || '').trim().toUpperCase()),
        message: 'Trip code must be 6–12 alphanumeric characters'
      }
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100
    },
    length: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40
    },
    start: {
      type: Date,
      required: true,
      index: true
    },
    resort: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
      index: true
    },
    perPerson: {
      // Stored as a string for backward compatibility with the legacy CS465 client.
      // Validation ensures it behaves like a price.
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: isNumericString,
        message: 'perPerson must be a numeric string (e.g., "799.00")'
      }
    },
    image: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000
    },

    // Booking workflow support
    maxBookings: {
      type: Number,
      default: 50,
      min: 0
    },
    bookingsCount: {
      type: Number,
      default: 0,
      min: 0
    }
  },
  {
    timestamps: true,
    strict: true
  }
);

// Indexes aligned to common queries:
// - /api/trips/:tripCode
tripSchema.index({ code: 1 }, { unique: true });
// - filtering by name/resort (regex searches benefit somewhat; text index helps broader search)
tripSchema.index({ name: 'text', resort: 'text', description: 'text' });

const Trip = mongoose.model('trips', tripSchema);
module.exports = Trip;

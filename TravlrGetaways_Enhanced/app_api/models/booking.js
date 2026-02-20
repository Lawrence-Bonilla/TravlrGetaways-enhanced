const mongoose = require('mongoose');

/**
 * Database enhancement (Milestone Four): booking collection.
 *
 * The Booking model demonstrates:
 * - Schema validation and constraints
 * - Indexing aligned with application access patterns
 * - A workflow that can be executed in a transaction (or compensated if transactions aren't available)
 */

function isPositiveInt(v) {
  const n = Number(v);
  return Number.isInteger(n) && n > 0;
}

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'users',
      required: true,
      index: true
    },
    tripCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true
    },
    // Store a small snapshot for historical accuracy and simpler UI rendering
    tripSnapshot: {
      name: { type: String, required: true, trim: true, maxlength: 100 },
      resort: { type: String, required: true, trim: true, maxlength: 120 },
      perPerson: { type: String, required: true, trim: true }
    },
    startDate: {
      type: Date,
      required: true,
      index: true
    },
    endDate: {
      type: Date,
      required: true,
      index: true
    },
    guests: {
      type: Number,
      required: true,
      validate: {
        validator: isPositiveInt,
        message: 'guests must be a positive integer'
      }
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0
    },
    status: {
      type: String,
      required: true,
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed'
    }
  },
  {
    timestamps: true,
    strict: true
  }
);

// Indexes aligned with typical usage patterns:
// - List “my bookings” in reverse chronological order
bookingSchema.index({ userId: 1, createdAt: -1 });
// - Admin/analytics views by trip and date window
bookingSchema.index({ tripCode: 1, startDate: 1 });

const Booking = mongoose.model('bookings', bookingSchema);
module.exports = Booking;

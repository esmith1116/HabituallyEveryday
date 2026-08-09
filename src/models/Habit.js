const mongoose = require('mongoose');

const habitSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    frequency: { type: String, enum: ['daily', 'weekly', 'custom'] },
    targetDays: { type: [String] },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Habit', habitSchema);

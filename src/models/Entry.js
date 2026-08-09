const mongoose = require('mongoose');

const entrySchema = new mongoose.Schema(
  {
    habitId: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit' },
    date: { type: Date, required: true },
    completed: { type: Boolean },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Entry', entrySchema);

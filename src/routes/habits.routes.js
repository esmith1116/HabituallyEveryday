const express = require('express');

const requireAuth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const Habit = require('../models/Habit');
const Entry = require('../models/Entry');

const router = express.Router();

router.use(requireAuth);

// POST /api/habits · protected · body: name, frequency, targetDays · returns 201 + created habit
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, frequency, targetDays } = req.body;
    const habit = await Habit.create({ name, frequency, targetDays, userId: req.user.id });
    res.status(201).json(habit);
  })
);

// GET /api/habits · protected · returns 200 + [habits] owned by req.user.id
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const habits = await Habit.find({ userId: req.user.id });
    res.status(200).json(habits);
  })
);

// GET /api/habits/:id · protected · returns 200 + habit, 404 if not found or not owned
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const habit = await Habit.findOne({ _id: req.params.id, userId: req.user.id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });
    res.status(200).json(habit);
  })
);

// PUT /api/habits/:id · protected · body: name?, frequency?, targetDays? · returns 200 + updated habit
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const habit = await Habit.findOne({ _id: req.params.id, userId: req.user.id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const { name, frequency, targetDays } = req.body;
    if (name !== undefined) habit.name = name;
    if (frequency !== undefined) habit.frequency = frequency;
    if (targetDays !== undefined) habit.targetDays = targetDays;

    await habit.save();
    res.status(200).json(habit);
  })
);

// DELETE /api/habits/:id · protected · returns 204, 404 if not found or not owned
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const habit = await Habit.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });
    res.status(204).send();
  })
);

// GET /api/habits/:id/entries · protected · returns 200 + [entries] for this habit
router.get(
  '/:id/entries',
  asyncHandler(async (req, res) => {
    const habit = await Habit.findOne({ _id: req.params.id, userId: req.user.id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const entries = await Entry.find({ habitId: req.params.id, userId: req.user.id });
    res.status(200).json(entries);
  })
);

// POST /api/habits/:id/entries · protected · body: date, completed · returns 201 + created entry
router.post(
  '/:id/entries',
  asyncHandler(async (req, res) => {
    const habit = await Habit.findOne({ _id: req.params.id, userId: req.user.id });
    if (!habit) return res.status(404).json({ error: 'Habit not found' });

    const { date, completed } = req.body;
    const entry = await Entry.create({ habitId: req.params.id, date, completed, userId: req.user.id });
    res.status(201).json(entry);
  })
);

module.exports = router;

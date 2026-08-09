const express = require('express');

const requireAuth = require('../middleware/auth');
const asyncHandler = require('../utils/asyncHandler');
const Entry = require('../models/Entry');

const router = express.Router();

router.use(requireAuth);

// PUT /api/entries/:id · protected · body: date?, completed? · returns 200 + updated entry
router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const entry = await Entry.findOne({ _id: req.params.id, userId: req.user.id });
    if (!entry) return res.status(404).json({ error: 'Entry not found' });

    const { date, completed } = req.body;
    if (date !== undefined) entry.date = date;
    if (completed !== undefined) entry.completed = completed;

    await entry.save();
    res.status(200).json(entry);
  })
);

// DELETE /api/entries/:id · protected · returns 204, 404 if not found or not owned
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const entry = await Entry.findOneAndDelete({ _id: req.params.id, userId: req.user.id });
    if (!entry) return res.status(404).json({ error: 'Entry not found' });
    res.status(204).send();
  })
);

module.exports = router;

const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/auth.routes');
const habitRoutes = require('./routes/habits.routes');
const entryRoutes = require('./routes/entries.routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

if (!process.env.CORS_ORIGIN) {
  throw new Error('CORS_ORIGIN environment variable is required');
}

app.use(cors({ origin: process.env.CORS_ORIGIN }));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/habits', habitRoutes);
app.use('/api/entries', entryRoutes);

app.use(errorHandler);

module.exports = app;

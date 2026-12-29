// Vercel entry point: runs the same Express app as server.js, but as a
// serverless function. vercel.json sends every /api/* request here.
const app = require('../src/app');
const connectDB = require('../src/config/db');

// Reused while the function instance stays warm, so requests share one connection.
let connection;

module.exports = async (req, res) => {
  try {
    connection ??= connectDB();
    await connection;
  } catch (err) {
    connection = undefined; // let the next request retry
    console.error('Database connection failed:', err.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ error: 'service temporarily unavailable' }));
  }
  return app(req, res);
};

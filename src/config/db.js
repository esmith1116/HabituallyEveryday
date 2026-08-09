const dns = require('dns');
const mongoose = require('mongoose');

// Some networks leave Node's default resolver unable to do the SRV lookup
// mongodb+srv:// needs, even though the OS resolver works fine. Force a
// public resolver so the Atlas connection string can resolve.
dns.setServers(['8.8.8.8', '1.1.1.1']);

async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected');
}

module.exports = connectDB;

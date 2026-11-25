const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '../.env') });

const app = require('./app');
const db = require('./config/db');

const PORT = process.env.PORT || 5000;

async function startServer() {
  console.log('⚡ Starting StreamMetrics Backend Server...');

  // Test Database Connection
  const isDbConnected = await db.testConnection();
  if (!isDbConnected) {
    console.error('⚠️ Warning: Database connection failed. Please ensure MySQL is running on 127.0.0.1:3306');
  }

  app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🎬 StreamMetrics Server running on http://localhost:${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📡 Client Allowed Origin: ${process.env.CLIENT_URL || 'http://localhost:5173'}`);
    console.log(`====================================================`);
  });
}

startServer();

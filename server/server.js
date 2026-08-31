require('dotenv').config();

const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const { initSocket } = require('./socket');
const { initTripReminderScheduler } = require('./services/tripReminderService');

const PORT = parseInt(process.env.PORT, 10) || 5000;
const HOST = '0.0.0.0';

const startServer = async () => {
  await connectDB();

  const server = http.createServer(app);
  initSocket(server);

  server.listen(PORT, HOST, () => {
    console.log(`[SafeRoute Production] Server listening on http://${HOST}:${PORT}`);
    console.log(`[SafeRoute Real-Time] Socket.IO server active on port ${PORT}`);
    initTripReminderScheduler();
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use`);
      process.exit(1);
    }

    console.error(`Server failed to start: ${error.message}`);
    process.exit(1);
  });
};

startServer();

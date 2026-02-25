// Import các thư viện cần thiết
require('dotenv').config();  // Load biến môi trường từ file .env
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');

// Import các module tự viết
const connectDB = require('./config/database');
const initializeChatSocket = require('./sockets/chatSocket');

/**
 * KHỞI TẠO SERVER
 */

// Tạo Express app
const app = express();

// Tạo HTTP server từ Express app
const server = http.createServer(app);

// Tạo Socket.IO server
const io = new Server(server, {
  cors: {
    origin: '*',  // Cho phép mọi origin (dev only, production nên giới hạn)
    methods: ['GET', 'POST']
  }
});

/**
 * MIDDLEWARE
 */

// Enable CORS cho Express routes
app.use(cors());

// Parse JSON request body
app.use(express.json());

// Serve static files (test client HTML, assets...)
app.use(express.static(path.join(__dirname, '../public')));

// Logging middleware đơn giản
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

/**
 * ROUTES
 */

// Health check route
app.get('/', (req, res) => {
  res.json({ 
    message: '✅ Chat Room Server is running',
    timestamp: new Date().toISOString()
  });
});

// API kiểm tra kết nối DB
app.get('/health', (req, res) => {
  const dbStatus = require('mongoose').connection.readyState;
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  const statusMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting'
  };
  
  res.json({
    server: 'ok',
    database: statusMap[dbStatus] || 'unknown',
    timestamp: new Date().toISOString()
  });
});

/**
 * ERROR HANDLING
 */

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

/**
 * KHỞI ĐỘNG SERVER
 */

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    // Bước 1: Kết nối MongoDB
    await connectDB();
    
    // Bước 2: Khởi tạo Socket.IO handlers
    initializeChatSocket(io);
    console.log('✅ Socket.IO initialized');
    
    // Bước 3: Start HTTP server
    server.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log(`📡 Socket.IO ready for connections`);
    });
    
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Bắt đầu server
startServer();

/**
 * GRACEFUL SHUTDOWN
 * Xử lý khi tắt server (Ctrl+C)
 */
process.on('SIGINT', async () => {
  console.log('\n⚠️ Shutting down server...');
  
  try {
    // Đóng Socket.IO connections
    io.close();
    
    // Đóng kết nối MongoDB
    await require('mongoose').connection.close();
    
    // Đóng HTTP server
    server.close(() => {
      console.log('✅ Server shut down gracefully');
      process.exit(0);
    });
  } catch (error) {
    console.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
});

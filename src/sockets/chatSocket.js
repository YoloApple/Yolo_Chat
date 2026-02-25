// Import service xử lý message
const messageService = require('../services/messageService');

/**
 * Khởi tạo các socket event handlers
 * @param {Object} io - Socket.IO server instance
 */
const initializeChatSocket = (io) => {
  
  // Lắng nghe event khi có client kết nối
  io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.id}`);

    /**
     * EVENT 1: join_room
     * Client emit khi muốn join vào 1 phòng chat
     * 
     * Payload: { roomId, userId }
     */
    socket.on('join_room', async (data, callback) => {
      try {
        const { roomId, userId } = data;

        // Validate dữ liệu
        if (!roomId || !userId) {
          const error = { message: 'roomId and userId are required' };
          console.error('❌ Join room failed:', error.message);
          
          // Trả lỗi về client qua callback (nếu có)
          if (callback) callback({ success: false, error });
          return;
        }

        // Join vào room (socket.io room)
        socket.join(roomId);
        
        // Lưu thông tin user vào socket để dùng sau
        socket.userId = userId;
        socket.roomId = roomId;

        console.log(`✅ User ${userId} joined room: ${roomId}`);

        // Load lịch sử tin nhắn của phòng
        const messages = await messageService.loadMessages(roomId);

        // Gửi lịch sử tin nhắn cho user vừa join (chỉ gửi cho socket này)
        socket.emit('load_messages', { messages });

        // Thông báo cho các user khác trong phòng biết có người mới vào
        socket.to(roomId).emit('user_joined', {
          userId,
          message: `${userId} has joined the room`
        });

        // Xác nhận join thành công về client (nếu có callback)
        if (callback) {
          callback({ 
            success: true, 
            roomId,
            messageCount: messages.length 
          });
        }

      } catch (error) {
        console.error('❌ Error in join_room:', error.message);
        if (callback) {
          callback({ success: false, error: { message: error.message } });
        }
      }
    });

    /**
     * EVENT 2: send_message
     * Client emit khi gửi tin nhắn
     * 
     * Payload: { roomId, senderId, content }
     */
    socket.on('send_message', async (data, callback) => {
      try {
        const { roomId, senderId, content } = data;

        // Validate dữ liệu
        if (!roomId || !senderId || !content) {
          const error = { message: 'roomId, senderId, and content are required' };
          console.error('❌ Send message failed:', error.message);
          
          if (callback) callback({ success: false, error });
          return;
        }

        // Lưu message vào database
        const savedMessage = await messageService.saveMessage({
          roomId,
          senderId,
          content
        });

        // Chuyển message thành plain object để emit
        const messageToEmit = {
          _id: savedMessage._id.toString(),
          roomId: savedMessage.roomId,
          senderId: savedMessage.senderId,
          content: savedMessage.content,
          createdAt: savedMessage.createdAt
        };

        // Emit tin nhắn cho chính người gửi
        socket.emit('receive_message', messageToEmit);

        // Broadcast tin nhắn cho tất cả user khác trong phòng
        socket.to(roomId).emit('receive_message', messageToEmit);

        console.log(`📤 Message sent to room ${roomId} by ${senderId}`);

        // Xác nhận gửi thành công
        if (callback) {
          callback({ 
            success: true, 
            messageId: savedMessage._id.toString() 
          });
        }

      } catch (error) {
        console.error('❌ Error in send_message:', error.message);
        if (callback) {
          callback({ success: false, error: { message: error.message } });
        }
      }
    });

    /**
     * EVENT 3: disconnect
     * Tự động trigger khi client ngắt kết nối
     */
    socket.on('disconnect', () => {
      console.log(`🔌 User disconnected: ${socket.id}`);
      
      // Nếu user đang ở trong room, thông báo cho các user khác
      if (socket.roomId && socket.userId) {
        socket.to(socket.roomId).emit('user_left', {
          userId: socket.userId,
          message: `${socket.userId} has left the room`
        });
      }
    });

  });
};

// Export hàm khởi tạo
module.exports = initializeChatSocket;

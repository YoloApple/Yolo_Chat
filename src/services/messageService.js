// Import model Message
const Message = require('../models/Message');

/**
 * Service xử lý logic liên quan đến message
 * Tách biệt logic khỏi socket để dễ test và maintain
 */
const messageService = {
  
  /**
   * Lưu tin nhắn vào database
   * @param {Object} messageData - Dữ liệu tin nhắn {roomId, senderId, content}
   * @returns {Promise<Object>} - Message đã lưu
   */
  async saveMessage(messageData) {
    try {
      // Validate dữ liệu đầu vào
      if (!messageData.roomId || !messageData.senderId || !messageData.content) {
        throw new Error('Missing required fields: roomId, senderId, content');
      }

      // Trim nội dung để loại bỏ khoảng trắng thừa
      const trimmedContent = messageData.content.trim();
      
      // Kiểm tra tin nhắn rỗng
      if (trimmedContent.length === 0) {
        throw new Error('Message content cannot be empty');
      }

      // Tạo document mới
      const message = new Message({
        roomId: messageData.roomId,
        senderId: messageData.senderId,
        content: trimmedContent
      });

      // Lưu vào DB
      await message.save();
      
      console.log(`💾 Message saved: Room=${messageData.roomId}, Sender=${messageData.senderId}`);
      
      return message;
    } catch (error) {
      console.error('❌ Error saving message:', error.message);
      throw error;
    }
  },

  /**
   * Load lịch sử tin nhắn của 1 phòng
   * @param {String} roomId - ID của phòng
   * @param {Number} limit - Số lượng tin nhắn tối đa (mặc định 50)
   * @returns {Promise<Array>} - Mảng messages
   */
  async loadMessages(roomId, limit = 50) {
    try {
      // Validate roomId
      if (!roomId) {
        throw new Error('roomId is required');
      }

      // Query messages theo roomId
      // Sort tăng dần theo thời gian (tin nhắn cũ nhất lên trước)
      // Giới hạn số lượng
      const messages = await Message.find({ roomId })
        .sort({ createdAt: 1 })  // 1 = ascending (tăng dần)
        .limit(limit)
        .lean();  // lean() để trả về plain object, nhanh hơn

      console.log(`📖 Loaded ${messages.length} messages for room: ${roomId}`);
      
      return messages;
    } catch (error) {
      console.error('❌ Error loading messages:', error.message);
      throw error;
    }
  }
};

// Export service
module.exports = messageService;

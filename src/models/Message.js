const mongoose = require('mongoose');

/**
 * Schema định nghĩa cấu trúc của 1 tin nhắn trong DB
 * 
 * Các trường:
 * - roomId: ID của phòng chat (bắt buộc)
 * - senderId: ID của người gửi (bắt buộc)
 * - content: Nội dung tin nhắn (bắt buộc, tối đa 1000 ký tự)
 * - createdAt: Thời gian tạo (tự động)
 */

const messageSchema = new mongoose.Schema({
    roomId: {
        type: String,
        required: true,    // Bắt buộc phải có roomId để xác định phòng chat
        index: true // Tạo index để tăng tốc truy vấn theo roomId
    },
    senderId: {
        type: String,
        required: true   // Bắt buộc phải có senderId để biết ai gửi tin nhắn
    },
    content: {
        type: String,
        required: true,  //Bắt buộc phải có content để đảm bảo tin nhắn không rỗng
        maxlength: 1000 // Giới hạn độ dài nội dung tin nhắn để tránh spam và lỗi hiển thị  
    },
    createdAt: {
        type: Date,
        default: Date.now // Tự động gán thời gian hiện tại khi tạo tin nhắn mới
    }
});

messageSchema.index({ roomId: 1, createdAt: 1 }); // Tạo compound index để truy vấn nhanh theo roomId và sắp xếp theo thời gian

module.exports = mongoose.model('Message', messageSchema);

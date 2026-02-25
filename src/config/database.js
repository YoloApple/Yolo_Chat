const moongoose = require('mongoose');
/**
 * Hàm kết nối MongoDB
 * @returns {Promise} - Promise resolve khi kết nối thành công
 */

const   connectDB = async () => {
    try {
        await moongoose.connect(process.env.MONGO_URI);
        console.log('✅ MongoDB connected successfully');
    }catch (error) {
        console.error('❌ MongoDB connection error:', error.message);
        process.exit(1); // Thoát ứng dụng nếu kết nối thất bại
    }
};
module.exports = connectDB;

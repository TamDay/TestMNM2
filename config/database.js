const mongoose = require('mongoose');

// Kết nối MongoDB
const connectDB = async () => {
    try {
        // Thay đổi connection string theo MongoDB của bạn
        // Ví dụ: mongodb://localhost:27017/meetingroom
        // Hoặc MongoDB Atlas: mongodb+srv://username:password@cluster.mongodb.net/meetingroom
        const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/meetingroom', {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error('MongoDB connection error:', error);
        process.exit(1);
    }
};

module.exports = connectDB;








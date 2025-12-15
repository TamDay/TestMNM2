const mongoose = require('mongoose');
const User = require('../models/User');
const connectDB = require('../config/database');

// Kết nối database
connectDB();

async function checkUsers() {
    try {
        // Lấy tất cả users
        const allUsers = await User.find({}).select('-password');
        console.log('\n=== TẤT CẢ USERS TRONG DATABASE ===');
        console.log(`Tổng số: ${allUsers.length}`);
        allUsers.forEach((user, index) => {
            console.log(`${index + 1}. ${user.name} - ${user.email} - Role: ${user.role || 'không có'}`);
        });

        // Lấy chỉ users (không phải admin)
        const regularUsers = await User.find({ 
            $or: [
                { role: 'user' },
                { role: { $exists: false } },
                { role: null }
            ]
        }).select('-password');
        
        console.log('\n=== USERS (KHÔNG PHẢI ADMIN) ===');
        console.log(`Tổng số: ${regularUsers.length}`);
        regularUsers.forEach((user, index) => {
            console.log(`${index + 1}. ${user.name} - ${user.email} - Role: ${user.role || 'không có'}`);
        });

        // Lấy chỉ admin
        const admins = await User.find({ role: 'admin' }).select('-password');
        console.log('\n=== ADMINS ===');
        console.log(`Tổng số: ${admins.length}`);
        admins.forEach((admin, index) => {
            console.log(`${index + 1}. ${admin.name} - ${admin.email}`);
        });

        process.exit(0);
    } catch (error) {
        console.error('❌ Lỗi:', error);
        process.exit(1);
    }
}

// Chạy script
checkUsers();








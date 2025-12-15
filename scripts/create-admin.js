const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const connectDB = require('../config/database');

// Kết nối database
connectDB();

async function createAdmin() {
    try {
        // Lấy param hoặc dùng mặc định
        const email = (process.argv[2] || 'admin@123').toLowerCase();
        const password = process.argv[3] || 'tamdz2508';
        const name = process.argv[4] || 'Admin Tam';

        console.log('📧 Email:', email);
        console.log('🔑 Đang tạo/cập nhật tài khoản admin...\n');

        // Kiểm tra admin tồn tại
        const existingAdmin = await User.findOne({ email });

        if (existingAdmin) {
            console.log('⚠️  Tài khoản tồn tại! Đang cập nhật...');

            // ❗ Không hash trước — để pre-save tự hash
            existingAdmin.name = name;
            existingAdmin.role = 'admin';
            existingAdmin.password = password;
            existingAdmin.markModified('password');

            await existingAdmin.save();

            console.log('✅ Cập nhật admin thành công!');
            console.log('Email:', email);
            console.log('Mật khẩu:', password);
            console.log('Role: admin');
            return process.exit(0);
        }

        // Tạo mới admin
        const admin = new User({
            name,
            email,
            password, // pre-save sẽ tự hash
            role: 'admin'
        });

        await admin.save();

        console.log('✅ Tạo tài khoản admin thành công!');
        console.log('Email:', email);
        console.log('Mật khẩu:', password);
        console.log('Role: admin');

        console.log('\n💡 Cách chạy script:');
        console.log('   node scripts/create-admin.js <email> <password> <name>');

        process.exit(0);
    } catch (error) {
        console.error('❌ Lỗi tạo admin:', error);
        if (error.code === 11000) {
            console.error('⚠️  Email đã tồn tại!');
        }
        process.exit(1);
    }
}

createAdmin();

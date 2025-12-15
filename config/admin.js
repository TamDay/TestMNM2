// Cấu hình mật khẩu admin mặc định
// Mật khẩu này chỉ dùng để tạo tài khoản admin đầu tiên
// Sau khi tạo tài khoản admin đầu tiên, chỉ admin mới có quyền tạo admin khác

module.exports = {
    // Mật khẩu admin mặc định - nên thay đổi trong môi trường production
    ADMIN_SECRET_PASSWORD: process.env.ADMIN_SECRET_PASSWORD || 'admin123456',
    
    // Email admin mặc định (tùy chọn)
    DEFAULT_ADMIN_EMAIL: process.env.DEFAULT_ADMIN_EMAIL || 'admin@meetingroom.com'
};








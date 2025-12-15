const User = require('../models/User');

// Middleware kiểm tra quyền admin
const requireAdmin = async (req, res, next) => {
    try {
        const userEmail = req.cookies.userEmail;
        const userRole = req.cookies.userRole;
        
        // Kiểm tra cookie có tồn tại không
        if (!userEmail || !userRole) {
            // Xóa cookie không hợp lệ
            res.clearCookie('userEmail');
            res.clearCookie('userName');
            res.clearCookie('userRole');
            return res.redirect('/admin/login');
        }

        // Kiểm tra role trong cookie trước
        if (userRole !== 'admin') {
            // Xóa cookie không hợp lệ
            res.clearCookie('userEmail');
            res.clearCookie('userName');
            res.clearCookie('userRole');
            return res.status(403).render('error', { 
                message: 'Bạn không có quyền truy cập trang admin. Chỉ admin mới được phép truy cập.',
                error: { status: 403 }
            });
        }

        // Kiểm tra trong database để đảm bảo user vẫn là admin
        const user = await User.findOne({ email: userEmail });
        
        if (!user) {
            // Xóa cookie nếu user không tồn tại
            res.clearCookie('userEmail');
            res.clearCookie('userName');
            res.clearCookie('userRole');
            return res.redirect('/admin/login');
        }

        if (user.role !== 'admin') {
            // Xóa cookie nếu user không còn là admin
            res.clearCookie('userEmail');
            res.clearCookie('userName');
            res.clearCookie('userRole');
            return res.status(403).render('error', { 
                message: 'Bạn không có quyền truy cập trang admin. Chỉ admin mới được phép truy cập.',
                error: { status: 403 }
            });
        }

        // Lưu thông tin user vào request để sử dụng trong các route
        req.user = user;
        next();
    } catch (error) {
        console.error('Admin auth error:', error);
        // Xóa cookie khi có lỗi
        res.clearCookie('userEmail');
        res.clearCookie('userName');
        res.clearCookie('userRole');
        return res.status(500).render('error', { 
            message: 'Có lỗi xảy ra khi xác thực',
            error: { status: 500 }
        });
    }
};

module.exports = {
    requireAdmin
};


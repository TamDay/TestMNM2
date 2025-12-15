var express = require('express');
var router = express.Router();
const User = require('../models/User');
const Booking = require('../models/Booking');
const Room = require('../models/Room');
const Voucher = require('../models/Voucher');
const Equipment = require('../models/Equipment');
const Service = require('../models/Service');
const ChatMessage = require('../models/ChatMessage');
const ContactMessage = require('../models/ContactMessage');
const { requireAdmin } = require('../middleware/auth');
const adminConfig = require('../config/admin');
const upload = require('../middleware/upload');

// Set layout for all routes in this router
router.all('/*', function (req, res, next) {
    res.app.locals.layout = 'admin';
    next();
});

// Middleware kiểm tra: nếu user thường cố truy cập /admin (không phải login/create-first-admin), chặn lại
router.use(function (req, res, next) {
    const path = req.path;
    // Cho phép truy cập các route công khai
    if (path === '/login' || path === '/create-first-admin' || path.startsWith('/login') || path.startsWith('/create-first-admin')) {
        return next();
    }

    // Kiểm tra nếu user thường (không phải admin) cố truy cập
    const userRole = req.cookies.userRole;
    if (userRole && userRole !== 'admin') {
        // Xóa cookie không hợp lệ
        res.clearCookie('userEmail');
        res.clearCookie('userName');
        res.clearCookie('userRole');
        return res.status(403).render('error', {
            message: 'Bạn không có quyền truy cập trang admin. Chỉ admin mới được phép truy cập.',
            error: { status: 403 }
        });
    }

    next();
});

// Trang đăng nhập admin
router.get('/login', function (req, res, next) {
    // Nếu đã đăng nhập admin, chuyển đến dashboard
    if (req.cookies.userRole === 'admin') {
        return res.redirect('/admin');
    }
    res.render('admin/login', { title: 'Đăng nhập Admin', error: null });
});

// Xử lý đăng nhập admin
router.post('/login', async function (req, res, next) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.render('admin/login', {
                title: 'Đăng nhập Admin',
                error: 'Vui lòng nhập đầy đủ email và mật khẩu'
            });
        }

        // Tìm user trong database
        const user = await User.findOne({ email: email.toLowerCase() });
        if (!user) {
            return res.render('admin/login', {
                title: 'Đăng nhập Admin',
                error: 'Email hoặc mật khẩu không đúng'
            });
        }

        // Kiểm tra quyền admin
        if (user.role !== 'admin') {
            return res.render('admin/login', {
                title: 'Đăng nhập Admin',
                error: 'Bạn không có quyền truy cập trang admin'
            });
        }

        // So sánh password
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.render('admin/login', {
                title: 'Đăng nhập Admin',
                error: 'Email hoặc mật khẩu không đúng'
            });
        }

        // Đăng nhập thành công - lưu thông tin vào cookie
        res.cookie('userEmail', user.email, { maxAge: 7 * 24 * 60 * 60 * 1000 });
        res.cookie('userName', user.name, { maxAge: 7 * 24 * 60 * 60 * 1000 });
        res.cookie('userRole', user.role, { maxAge: 7 * 24 * 60 * 60 * 1000 });

        res.redirect('/admin');
    } catch (error) {
        console.error('Admin login error:', error);
        res.render('admin/login', {
            title: 'Đăng nhập Admin',
            error: 'Có lỗi xảy ra, vui lòng thử lại'
        });
    }
});

// Tạo tài khoản admin đầu tiên (chỉ dùng mật khẩu admin secret)
router.get('/create-first-admin', function (req, res, next) {
    res.render('admin/create-first-admin', {
        title: 'Tạo tài khoản Admin đầu tiên',
        error: null,
        success: null
    });
});

router.post('/create-first-admin', async function (req, res, next) {
    try {
        const { name, email, password, confirmPassword, adminSecret } = req.body;

        // Kiểm tra mật khẩu admin secret
        if (adminSecret !== adminConfig.ADMIN_SECRET_PASSWORD) {
            return res.render('admin/create-first-admin', {
                title: 'Tạo tài khoản Admin đầu tiên',
                error: 'Mật khẩu admin không đúng',
                success: null
            });
        }

        // Kiểm tra đã có admin chưa
        const existingAdmin = await User.findOne({ role: 'admin' });
        if (existingAdmin) {
            return res.render('admin/create-first-admin', {
                title: 'Tạo tài khoản Admin đầu tiên',
                error: 'Đã có tài khoản admin trong hệ thống. Chỉ admin mới có quyền tạo admin khác.',
                success: null
            });
        }

        // Kiểm tra dữ liệu đầu vào
        if (!name || !email || !password || !confirmPassword) {
            return res.render('admin/create-first-admin', {
                title: 'Tạo tài khoản Admin đầu tiên',
                error: 'Vui lòng điền đầy đủ thông tin',
                success: null
            });
        }

        if (password !== confirmPassword) {
            return res.render('admin/create-first-admin', {
                title: 'Tạo tài khoản Admin đầu tiên',
                error: 'Mật khẩu xác nhận không khớp',
                success: null
            });
        }

        if (password.length < 6) {
            return res.render('admin/create-first-admin', {
                title: 'Tạo tài khoản Admin đầu tiên',
                error: 'Mật khẩu phải có ít nhất 6 ký tự',
                success: null
            });
        }

        // Kiểm tra email đã tồn tại chưa
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return res.render('admin/create-first-admin', {
                title: 'Tạo tài khoản Admin đầu tiên',
                error: 'Email này đã được sử dụng',
                success: null
            });
        }

        // Tạo admin mới
        const admin = new User({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            password: password,
            role: 'admin'
        });

        await admin.save();

        res.render('admin/create-first-admin', {
            title: 'Tạo tài khoản Admin đầu tiên',
            error: null,
            success: 'Tạo tài khoản admin thành công! Vui lòng đăng nhập.'
        });
    } catch (error) {
        console.error('Create first admin error:', error);
        let errorMessage = 'Có lỗi xảy ra, vui lòng thử lại';

        if (error.code === 11000) {
            errorMessage = 'Email này đã được sử dụng';
        } else if (error.errors) {
            errorMessage = Object.values(error.errors)[0].message;
        }

        res.render('admin/create-first-admin', {
            title: 'Tạo tài khoản Admin đầu tiên',
            error: errorMessage,
            success: null
        });
    }
});

// Bảo vệ tất cả các route admin bằng middleware
router.use(requireAdmin);

// Admin Dashboard với dữ liệu thật
router.get('/', async function (req, res, next) {
    try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        // Thống kê tổng quan
        const totalBookings = await Booking.countDocuments();
        const totalRooms = await Room.countDocuments();
        const totalUsers = await User.countDocuments({ role: 'user' });

        // Doanh thu tháng này
        const monthRevenue = await Booking.aggregate([
            {
                $match: {
                    status: 'completed',
                    createdAt: { $gte: startOfMonth }
                }
            },
            { $group: { _id: null, total: { $sum: '$totalPrice' } } }
        ]);

        // Bookings gần đây
        const recentBookings = await Booking.find()
            .populate('roomId', 'name')
            .sort({ createdAt: -1 })
            .limit(10)
            .lean();

        res.render('admin/index', {
            title: 'Admin Dashboard',
            stats: {
                totalBookings,
                totalRooms,
                totalUsers,
                monthRevenue: monthRevenue[0]?.total || 0
            },
            recentBookings
        });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.render('admin/index', {
            title: 'Admin Dashboard',
            stats: {
                totalBookings: 0,
                totalRooms: 0,
                totalUsers: 0,
                monthRevenue: 0
            },
            recentBookings: []
        });
    }
});

// Trang quản lý admin
router.get('/admins', async function (req, res, next) {
    try {
        const admins = await User.find({ role: 'admin' }).select('-password').sort({ createdAt: -1 }).lean();
        const success = req.query.success;
        let successMessage = null;

        if (success === 'created') {
            successMessage = 'Tạo tài khoản admin thành công!';
        } else if (success === 'deleted') {
            successMessage = 'Xóa tài khoản admin thành công!';
        }

        res.render('admin/admins/admin-list', {
            title: 'Quản lý Admin',
            admins: admins,
            success: successMessage
        });
    } catch (error) {
        console.error('Get admins error:', error);
        res.render('admin/admins/admin-list', {
            title: 'Quản lý Admin',
            admins: [],
            error: 'Có lỗi xảy ra khi tải danh sách admin'
        });
    }
});

// Trang tạo admin mới (chỉ admin mới có quyền)
router.get('/admins/create', function (req, res, next) {
    res.render('admin/admins/admin-create', {
        title: 'Tạo tài khoản Admin',
        error: null,
        success: null
    });
});

router.post('/admins/create', async function (req, res, next) {
    try {
        const { name, email, password, confirmPassword } = req.body;

        // Kiểm tra dữ liệu đầu vào
        if (!name || !email || !password || !confirmPassword) {
            return res.render('admin/admins/admin-create', {
                title: 'Tạo tài khoản Admin',
                error: 'Vui lòng điền đầy đủ thông tin',
                success: null
            });
        }

        if (password !== confirmPassword) {
            return res.render('admin/admins/admin-create', {
                title: 'Tạo tài khoản Admin',
                error: 'Mật khẩu xác nhận không khớp',
                success: null
            });
        }

        if (password.length < 6) {
            return res.render('admin/admins/admin-create', {
                title: 'Tạo tài khoản Admin',
                error: 'Mật khẩu phải có ít nhất 6 ký tự',
                success: null
            });
        }

        // Kiểm tra email đã tồn tại chưa
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return res.render('admin/admins/admin-create', {
                title: 'Tạo tài khoản Admin',
                error: 'Email này đã được sử dụng',
                success: null
            });
        }

        // Tạo admin mới
        const admin = new User({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            password: password,
            role: 'admin'
        });

        await admin.save();

        // Redirect về trang danh sách admin với thông báo thành công
        res.redirect('/admin/admins?success=created');
    } catch (error) {
        console.error('Create admin error:', error);
        let errorMessage = 'Có lỗi xảy ra, vui lòng thử lại';

        if (error.code === 11000) {
            errorMessage = 'Email này đã được sử dụng';
        } else if (error.errors) {
            errorMessage = Object.values(error.errors)[0].message;
        }

        res.render('admin/admins/admin-create', {
            title: 'Tạo tài khoản Admin',
            error: errorMessage,
            success: null
        });
    }
});

// Trang quản lý người dùng (chỉ hiển thị user, không hiển thị admin)
router.get('/guests', async function (req, res, next) {
    try {
        // Lấy danh sách người dùng từ MongoDB (loại trừ admin)
        // Lấy cả user có role = 'user' hoặc role không được set (null/undefined)
        const usersData = await User.find({
            $or: [
                { role: 'user' },
                { role: { $exists: false } },
                { role: null }
            ]
        })
            .select('-password')  // Không lấy mật khẩu
            .sort({ createdAt: -1 })  // Sắp xếp theo ngày tạo, mới nhất trước
            .lean();  // Chuyển đổi Mongoose document thành plain object

        console.log(`Đã lấy ${usersData.length} người dùng từ MongoDB`);
        if (usersData.length > 0) {
            console.log('Mẫu dữ liệu user đầu tiên:', JSON.stringify(usersData[0], null, 2));
        }

        const success = req.query.success;
        let successMessage = null;

        if (success === 'deleted') {
            successMessage = 'Xóa người dùng thành công!';
        }

        res.render('admin/guests/guest-list', {
            title: 'Quản lý Người dùng',
            users: usersData || [],
            success: successMessage
        });
    } catch (error) {
        console.error('Lỗi khi lấy danh sách người dùng từ MongoDB:', error);
        res.render('admin/guests/guest-list', {
            title: 'Quản lý Người dùng',
            users: [],
            error: 'Có lỗi xảy ra khi tải danh sách người dùng từ MongoDB: ' + error.message
        });
    }
});

// Trang quản lý đặt phòng
router.get('/bookings', async function (req, res, next) {
    try {
        const bookings = await Booking.find({})
            .sort({ createdAt: -1 })
            .lean();

        console.log(`Đã lấy ${bookings.length} đặt phòng từ MongoDB`);

        const success = req.query.success;
        const error = req.query.error;
        let successMessage = null;
        let errorMessage = null;

        if (success === 'confirmed') {
            successMessage = 'Xác nhận đặt phòng thành công!';
        } else if (success === 'rejected') {
            successMessage = 'Từ chối đặt phòng thành công!';
        } else if (success === 'updated') {
            successMessage = 'Cập nhật trạng thái đặt phòng thành công!';
        } else if (success === 'deleted') {
            successMessage = 'Xóa đặt phòng thành công!';
        }

        if (error === 'notfound') {
            errorMessage = 'Không tìm thấy đặt phòng!';
        } else if (error === 'confirm') {
            errorMessage = 'Có lỗi khi xác nhận đặt phòng!';
        } else if (error === 'reject') {
            errorMessage = 'Có lỗi khi từ chối đặt phòng!';
        } else if (error === 'delete') {
            errorMessage = 'Có lỗi khi xóa đặt phòng!';
        } else if (error === 'load') {
            errorMessage = 'Có lỗi khi tải thông tin đặt phòng!';
        }

        res.render('admin/bookings/booking-list', {
            title: 'Quản lý Đặt phòng',
            bookings: bookings || [],
            success: successMessage,
            error: errorMessage
        });
    } catch (error) {
        console.error('Lỗi khi lấy danh sách đặt phòng từ MongoDB:', error);
        res.render('admin/bookings/booking-list', {
            title: 'Quản lý Đặt phòng',
            bookings: [],
            error: 'Có lỗi xảy ra khi tải danh sách đặt phòng: ' + error.message
        });
    }
});

// Xem chi tiết đặt phòng
router.get('/bookings/:id', async function (req, res, next) {
    try {
        const booking = await Booking.findById(req.params.id).lean();

        if (!booking) {
            return res.redirect('/admin/bookings?error=notfound');
        }

        res.render('admin/bookings/booking-detail', {
            title: 'Chi tiết Đặt phòng',
            booking: booking
        });
    } catch (error) {
        console.error('Lỗi khi lấy chi tiết đặt phòng:', error);
        res.redirect('/admin/bookings?error=load');
    }
});

// Xác nhận đặt phòng
router.post('/bookings/:id/confirm', async function (req, res, next) {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.redirect('/admin/bookings?error=notfound');
        }

        booking.status = 'confirmed';
        await booking.save();

        res.redirect('/admin/bookings?success=confirmed');
    } catch (error) {
        console.error('Lỗi khi xác nhận đặt phòng:', error);
        res.redirect('/admin/bookings?error=confirm');
    }
});

// Từ chối đặt phòng
router.post('/bookings/:id/reject', async function (req, res, next) {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.redirect('/admin/bookings?error=notfound');
        }

        booking.status = 'cancelled';
        await booking.save();

        res.redirect('/admin/bookings?success=rejected');
    } catch (error) {
        console.error('Lỗi khi từ chối đặt phòng:', error);
        res.redirect('/admin/bookings?error=reject');
    }
});

// Xóa đặt phòng
router.post('/bookings/:id/delete', async function (req, res, next) {
    try {
        const result = await Booking.findByIdAndDelete(req.params.id);

        if (!result) {
            return res.redirect('/admin/bookings?error=notfound');
        }

        res.redirect('/admin/bookings?success=deleted');
    } catch (error) {
        console.error('Lỗi khi xóa đặt phòng:', error);
        res.redirect('/admin/bookings?error=delete');
    }
});

// Trang quản lý tiện ích
router.get('/amenities', async function (req, res, next) {
    try {
        const amenities = await Amenity.find({})
            .sort({ createdAt: -1 })
            .lean();

        console.log(`Đã lấy ${amenities.length} tiện ích từ MongoDB`);

        const success = req.query.success;
        let successMessage = null;

        if (success === 'created') {
            successMessage = 'Tạo tiện ích thành công!';
        } else if (success === 'updated') {
            successMessage = 'Cập nhật tiện ích thành công!';
        } else if (success === 'deleted') {
            successMessage = 'Xóa tiện ích thành công!';
        }

        res.render('admin/amenities/amenity-list', {
            title: 'Quản lý Tiện ích',
            amenities: amenities || [],
            success: successMessage
        });
    } catch (error) {
        console.error('Lỗi khi lấy danh sách tiện ích từ MongoDB:', error);
        res.render('admin/amenities/amenity-list', {
            title: 'Quản lý Tiện ích',
            amenities: [],
            error: 'Có lỗi xảy ra khi tải danh sách tiện ích: ' + error.message
        });
    }
});

// Trang quản lý kho thiết bị
router.get('/inventory', async function (req, res, next) {
    try {
        const inventory = await Inventory.find({})
            .sort({ createdAt: -1 })
            .lean();

        console.log(`Đã lấy ${inventory.length} thiết bị từ MongoDB`);

        const success = req.query.success;
        let successMessage = null;

        if (success === 'created') {
            successMessage = 'Thêm thiết bị thành công!';
        } else if (success === 'updated') {
            successMessage = 'Cập nhật thiết bị thành công!';
        } else if (success === 'deleted') {
            successMessage = 'Xóa thiết bị thành công!';
        }

        res.render('admin/inventory/inventory-list', {
            title: 'Quản lý Kho Thiết bị',
            inventory: inventory || [],
            success: successMessage
        });
    } catch (error) {
        console.error('Lỗi khi lấy danh sách thiết bị từ MongoDB:', error);
        res.render('admin/inventory/inventory-list', {
            title: 'Quản lý Kho Thiết bị',
            inventory: [],
            error: 'Có lỗi xảy ra khi tải danh sách thiết bị: ' + error.message
        });
    }
});

// Category list (static page)
router.get('/category', function (req, res, next) {
    res.render('admin/category/category-list', { title: 'Category Management' });
});

// Alias route
router.get('/room-types', function (req, res, next) {
    res.redirect('/admin/category');
});

// Room management - List all rooms
router.get('/product', async function (req, res, next) {
    try {
        const filter = req.query.filter;
        let query = {};

        // Apply filter if specified
        if (filter && filter !== 'all') {
            query.status = filter;
        }

        const roomsQuery = await Room.find(query)
            .sort({ createdAt: -1 });

        // Convert to plain objects with virtuals
        const rooms = roomsQuery.map(room => room.toObject());

        // Get statistics
        const stats = await Room.getStatistics();

        console.log(`Đã lấy ${rooms.length} phòng họp từ MongoDB`);

        const success = req.query.success;
        const error = req.query.error;
        let successMessage = null;
        let errorMessage = null;

        if (success === 'created') {
            successMessage = 'Thêm phòng họp thành công!';
        } else if (success === 'updated') {
            successMessage = 'Cập nhật phòng họp thành công!';
        } else if (success === 'deleted') {
            successMessage = 'Xóa phòng họp thành công!';
        }

        if (error === 'notfound') {
            errorMessage = 'Không tìm thấy phòng họp!';
        } else if (error === 'delete') {
            errorMessage = 'Có lỗi khi xóa phòng họp!';
        }

        res.render('admin/product/product-list', {
            title: 'Quản lý Phòng họp',
            rooms: rooms || [],
            stats: stats,
            currentFilter: filter || 'all',
            success: successMessage,
            error: errorMessage
        });
    } catch (error) {
        console.error('Lỗi khi lấy danh sách phòng họp:', error);
        res.render('admin/product/product-list', {
            title: 'Quản lý Phòng họp',
            rooms: [],
            stats: { total: 0, available: 0, inUse: 0, maintenance: 0, cleaning: 0 },
            currentFilter: 'all',
            error: 'Có lỗi xảy ra khi tải danh sách phòng họp: ' + error.message
        });
    }
});

// Show add room form
router.get('/rooms/add', function (req, res, next) {
    res.render('admin/product/product-add', {
        title: 'Thêm phòng họp mới',
        error: null
    });
});

// Create new room
router.post('/rooms/add', upload.array('images', 5), async function (req, res, next) {
    try {
        const { roomNumber, name, description, type, floor, capacity, price, amenities, status } = req.body;

        // Validate required fields
        if (!roomNumber || !name || !type || !capacity) {
            return res.render('admin/product/product-add', {
                title: 'Thêm phòng họp mới',
                error: 'Vui lòng điền đầy đủ thông tin bắt buộc',
                formData: req.body
            });
        }

        // Check if room number already exists
        const existingRoom = await Room.findOne({ roomNumber: roomNumber });
        if (existingRoom) {
            return res.render('admin/product/product-add', {
                title: 'Thêm phòng họp mới',
                error: 'Số phòng này đã tồn tại',
                formData: req.body
            });
        }

        // Process amenities (convert from form data)
        let amenitiesArray = [];
        if (amenities) {
            amenitiesArray = Array.isArray(amenities) ? amenities : [amenities];
        }

        // Process uploaded images
        let imagePaths = [];
        if (req.files && req.files.length > 0) {
            imagePaths = req.files.map(file => '/img/rooms/' + file.filename);
        } else {
            // Default image if no upload
            imagePaths = ['/img/room-1.jpg'];
        }

        // Create new room
        const room = new Room({
            roomNumber: roomNumber.trim(),
            name: name.trim(),
            description: description ? description.trim() : '',
            type: type,
            floor: floor || 'Tầng 1',
            capacity: parseInt(capacity),
            price: price ? parseFloat(price) : 0,
            amenities: amenitiesArray,
            images: imagePaths,
            status: status || 'available'
        });

        await room.save();

        res.redirect('/admin/product?success=created');
    } catch (error) {
        console.error('Lỗi khi tạo phòng họp:', error);
        let errorMessage = 'Có lỗi xảy ra, vui lòng thử lại';

        if (error.code === 11000) {
            errorMessage = 'Số phòng này đã tồn tại';
        } else if (error.errors) {
            errorMessage = Object.values(error.errors)[0].message;
        } else if (error.message) {
            errorMessage = error.message;
        }

        res.render('admin/product/product-add', {
            title: 'Thêm phòng họp mới',
            error: errorMessage,
            formData: req.body
        });
    }
});

// Show edit room form
router.get('/rooms/edit/:id', async function (req, res, next) {
    try {
        const room = await Room.findById(req.params.id).lean();

        if (!room) {
            return res.redirect('/admin/product?error=notfound');
        }

        res.render('admin/product/product-edit', {
            title: 'Chỉnh sửa phòng họp',
            room: room,
            error: null
        });
    } catch (error) {
        console.error('Lỗi khi lấy thông tin phòng họp:', error);
        res.redirect('/admin/product?error=notfound');
    }
});

// Update room
router.post('/rooms/edit/:id', async function (req, res, next) {
    try {
        const { roomNumber, name, description, type, floor, capacity, price, amenities, status } = req.body;

        // Validate required fields
        if (!roomNumber || !name || !type || !capacity) {
            const room = await Room.findById(req.params.id).lean();
            return res.render('admin/product/product-edit', {
                title: 'Chỉnh sửa phòng họp',
                room: room,
                error: 'Vui lòng điền đầy đủ thông tin bắt buộc'
            });
        }

        // Check if room number is being changed and already exists
        const room = await Room.findById(req.params.id);
        if (!room) {
            return res.redirect('/admin/product?error=notfound');
        }

        if (roomNumber !== room.roomNumber) {
            const existingRoom = await Room.findOne({ roomNumber: roomNumber });
            if (existingRoom) {
                const roomData = await Room.findById(req.params.id).lean();
                return res.render('admin/product/product-edit', {
                    title: 'Chỉnh sửa phòng họp',
                    room: roomData,
                    error: 'Số phòng này đã tồn tại'
                });
            }
        }

        // Process amenities
        let amenitiesArray = [];
        if (amenities) {
            amenitiesArray = Array.isArray(amenities) ? amenities : [amenities];
        }

        // Update room
        room.roomNumber = roomNumber.trim();
        room.name = name.trim();
        room.description = description ? description.trim() : '';
        room.type = type;
        room.floor = floor || 'Tầng 1';
        room.capacity = parseInt(capacity);
        room.price = price ? parseFloat(price) : 0;
        room.amenities = amenitiesArray;
        room.status = status || 'available';

        await room.save();

        res.redirect('/admin/product?success=updated');
    } catch (error) {
        console.error('Lỗi khi cập nhật phòng họp:', error);
        let errorMessage = 'Có lỗi xảy ra, vui lòng thử lại';

        if (error.code === 11000) {
            errorMessage = 'Số phòng này đã tồn tại';
        } else if (error.errors) {
            errorMessage = Object.values(error.errors)[0].message;
        }

        const roomData = await Room.findById(req.params.id).lean();
        res.render('admin/product/product-edit', {
            title: 'Chỉnh sửa phòng họp',
            room: roomData,
            error: errorMessage
        });
    }
});

// Delete room
router.post('/rooms/delete/:id', async function (req, res, next) {
    try {
        const result = await Room.findByIdAndDelete(req.params.id);

        if (!result) {
            return res.redirect('/admin/product?error=notfound');
        }

        res.redirect('/admin/product?success=deleted');
    } catch (error) {
        console.error('Lỗi khi xóa phòng họp:', error);
        res.redirect('/admin/product?error=delete');
    }
});

// View room details
router.get('/rooms/:id', async function (req, res, next) {
    try {
        const room = await Room.findById(req.params.id).lean();

        if (!room) {
            return res.redirect('/admin/product?error=notfound');
        }

        res.render('admin/product/product-detail', {
            title: 'Chi tiết phòng họp',
            room: room
        });
    } catch (error) {
        console.error('Lỗi khi lấy chi tiết phòng họp:', error);
        res.redirect('/admin/product?error=notfound');
    }
});

// ==================== CALENDAR ROUTES ====================

// Calendar view - Display calendar with all bookings
router.get('/calendar', async function (req, res, next) {
    try {
        const selectedRoom = req.query.room || '';
        const currentView = req.query.view || 'timeGridWeek';

        // Fetch all rooms for filter dropdown
        const rooms = await Room.find({}).sort({ roomNumber: 1 }).lean();

        // Build query for bookings
        let bookingQuery = {};
        if (selectedRoom) {
            // Filter by room name (since booking stores roomName, not roomId)
            const selectedRoomData = rooms.find(r => r.roomNumber === selectedRoom);
            if (selectedRoomData) {
                bookingQuery.roomName = selectedRoomData.name;
            }
        }

        // Fetch bookings
        const bookings = await Booking.find(bookingQuery)
            .sort({ startTime: 1 })
            .lean();

        // Format current date for display
        const currentDate = new Date().toLocaleDateString('vi-VN', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });

        // Check for success/error messages
        const success = req.query.success;
        const error = req.query.error;
        let successMessage = null;
        let errorMessage = null;

        if (success === 'created') {
            successMessage = 'Đặt lịch họp thành công!';
        } else if (success === 'updated') {
            successMessage = 'Cập nhật thời gian họp thành công!';
        }

        if (error === 'booking_failed') {
            errorMessage = 'Có lỗi khi đặt lịch họp. Vui lòng thử lại!';
        } else if (error === 'update_failed') {
            errorMessage = 'Có lỗi khi cập nhật thời gian. Vui lòng thử lại!';
        } else if (error === 'invalid_time') {
            errorMessage = 'Thời gian không hợp lệ. Thời gian kết thúc phải sau thời gian bắt đầu!';
        } else if (error === 'missing_data') {
            errorMessage = 'Vui lòng điền đầy đủ thông tin!';
        }

        res.render('admin/calendar/calendar', {
            title: 'Lịch phòng họp',
            rooms: rooms,
            bookingsJSON: JSON.stringify(bookings),
            roomsJSON: JSON.stringify(rooms),
            selectedRoom: selectedRoom,
            currentView: currentView,
            currentDate: currentDate,
            success: successMessage,
            error: errorMessage
        });
    } catch (error) {
        console.error('Lỗi khi tải lịch phòng họp:', error);
        res.render('admin/calendar/calendar', {
            title: 'Lịch phòng họp',
            rooms: [],
            bookingsJSON: JSON.stringify([]),
            roomsJSON: JSON.stringify([]),
            selectedRoom: '',
            currentView: 'timeGridWeek',
            currentDate: new Date().toLocaleDateString('vi-VN'),
            error: 'Có lỗi xảy ra khi tải lịch phòng họp: ' + error.message
        });
    }
});

// Quick booking from calendar
router.post('/calendar/quick-booking', async function (req, res, next) {
    try {
        const { roomName, startTime, endTime, userName, userEmail, numberOfPeople, notes } = req.body;

        // Validate required fields
        if (!roomName || !startTime || !endTime || !userName || !userEmail || !numberOfPeople) {
            return res.redirect('/admin/calendar?error=missing_data');
        }

        // Validate time
        const start = new Date(startTime);
        const end = new Date(endTime);

        if (end <= start) {
            return res.redirect('/admin/calendar?error=invalid_time');
        }

        // Create a temporary user ID (in real scenario, this should be the logged-in admin's ID)
        // For now, we'll use the first admin user
        const adminUser = await User.findOne({ role: 'admin' });
        if (!adminUser) {
            return res.redirect('/admin/calendar?error=booking_failed');
        }

        // Create new booking
        const booking = new Booking({
            userId: adminUser._id,
            userName: userName.trim(),
            userEmail: userEmail.trim(),
            roomName: roomName,
            startTime: start,
            endTime: end,
            numberOfPeople: parseInt(numberOfPeople),
            notes: notes ? notes.trim() : '',
            status: 'confirmed' // Admin bookings are auto-confirmed
        });

        await booking.save();

        res.redirect('/admin/calendar?success=created');
    } catch (error) {
        console.error('Lỗi khi tạo booking:', error);
        res.redirect('/admin/calendar?error=booking_failed');
    }
});

// Update booking time (reschedule)
router.post('/calendar/booking/:id/update', async function (req, res, next) {
    try {
        const { startTime, endTime } = req.body;

        if (!startTime || !endTime) {
            return res.redirect('/admin/calendar?error=missing_data');
        }

        const start = new Date(startTime);
        const end = new Date(endTime);

        if (end <= start) {
            return res.redirect('/admin/calendar?error=invalid_time');
        }

        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.redirect('/admin/calendar?error=update_failed');
        }

        booking.startTime = start;
        booking.endTime = end;
        await booking.save();

        res.redirect('/admin/calendar?success=updated');
    } catch (error) {
        console.error('Lỗi khi cập nhật booking:', error);
        res.redirect('/admin/calendar?error=update_failed');
    }
});

// ===== REPORTS =====
router.get('/reports', async function (req, res, next) {
    try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
        const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        const startOfYear = new Date(now.getFullYear(), 0, 1);

        // Doanh thu tháng này
        const thisMonthRevenue = await Booking.aggregate([
            {
                $match: {
                    status: 'completed',
                    createdAt: { $gte: startOfMonth, $lte: endOfMonth }
                }
            },
            { $group: { _id: null, total: { $sum: '$totalPrice' }, count: { $sum: 1 } } }
        ]);

        // Doanh thu tháng trước
        const lastMonthRevenue = await Booking.aggregate([
            {
                $match: {
                    status: 'completed',
                    createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth }
                }
            },
            { $group: { _id: null, total: { $sum: '$totalPrice' }, count: { $sum: 1 } } }
        ]);

        // Doanh thu năm nay
        const yearRevenue = await Booking.aggregate([
            {
                $match: {
                    status: 'completed',
                    createdAt: { $gte: startOfYear }
                }
            },
            { $group: { _id: null, total: { $sum: '$totalPrice' }, count: { $sum: 1 } } }
        ]);

        // Doanh thu 12 tháng gần nhất
        const monthlyRevenue = await Booking.aggregate([
            { $match: { status: 'completed' } },
            {
                $group: {
                    _id: {
                        year: { $year: '$createdAt' },
                        month: { $month: '$createdAt' }
                    },
                    revenue: { $sum: '$totalPrice' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': -1, '_id.month': -1 } },
            { $limit: 12 }
        ]);

        // Top 5 phòng có doanh thu cao nhất
        const topRooms = await Booking.aggregate([
            { $match: { status: 'completed', roomId: { $ne: null } } },
            {
                $group: {
                    _id: '$roomId',
                    revenue: { $sum: '$totalPrice' },
                    bookings: { $sum: 1 }
                }
            },
            { $sort: { revenue: -1 } },
            { $limit: 5 }
        ]);

        // Populate room info
        const topRoomsWithInfo = await Room.populate(topRooms, { path: '_id' });

        res.render('admin/reports', {
            title: 'Báo cáo Doanh thu',
            layout: 'admin',
            thisMonth: {
                revenue: thisMonthRevenue[0]?.total || 0,
                count: thisMonthRevenue[0]?.count || 0
            },
            lastMonth: {
                revenue: lastMonthRevenue[0]?.total || 0,
                count: lastMonthRevenue[0]?.count || 0
            },
            year: {
                revenue: yearRevenue[0]?.total || 0,
                count: yearRevenue[0]?.count || 0
            },
            monthlyRevenue: monthlyRevenue.reverse(),
            topRooms: topRoomsWithInfo
        });
    } catch (error) {
        console.error('Lỗi khi tạo báo cáo:', error);
        res.render('admin/reports', {
            title: 'Báo cáo Doanh thu',
            layout: 'admin',
            error: 'Không thể tải báo cáo',
            thisMonth: { revenue: 0, count: 0 },
            lastMonth: { revenue: 0, count: 0 },
            year: { revenue: 0, count: 0 },
            monthlyRevenue: [],
            topRooms: []
        });
    }
});

// ===== VOUCHERS =====
// List vouchers
router.get('/vouchers', async function (req, res, next) {
    try {
        const vouchers = await Voucher.find().sort({ createdAt: -1 }).lean();

        // Add status info
        const now = new Date();
        vouchers.forEach(v => {
            v.isExpired = now > new Date(v.validTo);
            v.isNotStarted = now < new Date(v.validFrom);
            v.isUsedUp = v.usageLimit && v.usedCount >= v.usageLimit;
        });

        res.render('admin/vouchers/voucher-list', {
            title: 'Quản lý Voucher',
            layout: 'admin',
            vouchers,
            success: req.query.success,
            error: req.query.error
        });
    } catch (error) {
        console.error('Lỗi khi tải vouchers:', error);
        res.render('admin/vouchers/voucher-list', {
            title: 'Quản lý Voucher',
            layout: 'admin',
            vouchers: [],
            error: 'Không thể tải danh sách voucher'
        });
    }
});

// Add voucher form
router.get('/vouchers/add', function (req, res, next) {
    res.render('admin/vouchers/voucher-add', {
        title: 'Thêm Voucher Mới',
        layout: 'admin'
    });
});

// Create voucher
router.post('/vouchers/add', async function (req, res, next) {
    try {
        const voucher = new Voucher({
            code: req.body.code,
            description: req.body.description,
            discountType: req.body.discountType,
            discountValue: parseFloat(req.body.discountValue),
            minOrderValue: parseFloat(req.body.minOrderValue) || 0,
            maxDiscount: req.body.maxDiscount ? parseFloat(req.body.maxDiscount) : null,
            usageLimit: req.body.usageLimit ? parseInt(req.body.usageLimit) : null,
            validFrom: new Date(req.body.validFrom),
            validTo: new Date(req.body.validTo),
            isActive: req.body.isActive === 'on'
        });

        await voucher.save();
        res.redirect('/admin/vouchers?success=created');
    } catch (error) {
        console.error('Lỗi khi tạo voucher:', error);
        res.render('admin/vouchers/voucher-add', {
            title: 'Thêm Voucher Mới',
            layout: 'admin',
            error: error.message,
            formData: req.body
        });
    }
});

// Edit voucher form
router.get('/vouchers/edit/:id', async function (req, res, next) {
    try {
        const voucher = await Voucher.findById(req.params.id).lean();

        if (!voucher) {
            return res.redirect('/admin/vouchers?error=notfound');
        }

        // Format dates for input
        voucher.validFromFormatted = new Date(voucher.validFrom).toISOString().slice(0, 16);
        voucher.validToFormatted = new Date(voucher.validTo).toISOString().slice(0, 16);

        res.render('admin/vouchers/voucher-edit', {
            title: 'Sửa Voucher',
            layout: 'admin',
            voucher
        });
    } catch (error) {
        console.error('Lỗi khi tải voucher:', error);
        res.redirect('/admin/vouchers?error=load_failed');
    }
});

// Update voucher
router.post('/vouchers/edit/:id', async function (req, res, next) {
    try {
        await Voucher.findByIdAndUpdate(req.params.id, {
            code: req.body.code,
            description: req.body.description,
            discountType: req.body.discountType,
            discountValue: parseFloat(req.body.discountValue),
            minOrderValue: parseFloat(req.body.minOrderValue) || 0,
            maxDiscount: req.body.maxDiscount ? parseFloat(req.body.maxDiscount) : null,
            usageLimit: req.body.usageLimit ? parseInt(req.body.usageLimit) : null,
            validFrom: new Date(req.body.validFrom),
            validTo: new Date(req.body.validTo),
            isActive: req.body.isActive === 'on'
        });

        res.redirect('/admin/vouchers?success=updated');
    } catch (error) {
        console.error('Lỗi khi cập nhật voucher:', error);
        res.redirect('/admin/vouchers?error=update_failed');
    }
});

// Delete voucher
router.post('/vouchers/delete/:id', async function (req, res, next) {
    try {
        await Voucher.findByIdAndDelete(req.params.id);
        res.redirect('/admin/vouchers?success=deleted');
    } catch (error) {
        console.error('Lỗi khi xóa voucher:', error);
        res.redirect('/admin/vouchers?error=delete_failed');
    }
});

// Toggle voucher active status
router.post('/vouchers/toggle/:id', async function (req, res, next) {
    try {
        const voucher = await Voucher.findById(req.params.id);
        voucher.isActive = !voucher.isActive;
        await voucher.save();
        res.redirect('/admin/vouchers?success=toggled');
    } catch (error) {
        console.error('Lỗi khi toggle voucher:', error);
        res.redirect('/admin/vouchers?error=toggle_failed');
    }
});

// ===== EQUIPMENT =====
// List equipment
router.get('/equipment', async function (req, res, next) {
    try {
        const equipment = await Equipment.find()
            .populate('roomId', 'name roomNumber')
            .sort({ createdAt: -1 })
            .lean();

        res.render('admin/equipment/equipment-list', {
            title: 'Quản lý Thiết bị',
            layout: 'admin',
            equipment,
            success: req.query.success,
            error: req.query.error
        });
    } catch (error) {
        console.error('Lỗi khi tải thiết bị:', error);
        res.render('admin/equipment/equipment-list', {
            title: 'Quản lý Thiết bị',
            layout: 'admin',
            equipment: [],
            error: 'Không thể tải danh sách thiết bị'
        });
    }
});

// Add equipment form
router.get('/equipment/add', async function (req, res, next) {
    try {
        const rooms = await Room.find().sort({ roomNumber: 1 }).lean();
        res.render('admin/equipment/equipment-add', {
            title: 'Thêm Thiết bị',
            layout: 'admin',
            rooms
        });
    } catch (error) {
        res.redirect('/admin/equipment?error=load_failed');
    }
});

// Create equipment
router.post('/equipment/add', async function (req, res, next) {
    try {
        const equipment = new Equipment(req.body);
        await equipment.save();
        res.redirect('/admin/equipment?success=created');
    } catch (error) {
        console.error('Lỗi khi tạo thiết bị:', error);
        const rooms = await Room.find().sort({ roomNumber: 1 }).lean();
        res.render('admin/equipment/equipment-add', {
            title: 'Thêm Thiết bị',
            layout: 'admin',
            error: error.message,
            formData: req.body,
            rooms
        });
    }
});

// Edit equipment form
router.get('/equipment/edit/:id', async function (req, res, next) {
    try {
        const equipment = await Equipment.findById(req.params.id).lean();
        const rooms = await Room.find().sort({ roomNumber: 1 }).lean();

        if (!equipment) {
            return res.redirect('/admin/equipment?error=notfound');
        }

        res.render('admin/equipment/equipment-edit', {
            title: 'Sửa Thiết bị',
            layout: 'admin',
            equipment,
            rooms
        });
    } catch (error) {
        console.error('Lỗi khi tải thiết bị:', error);
        res.redirect('/admin/equipment?error=load_failed');
    }
});

// Update equipment
router.post('/equipment/edit/:id', async function (req, res, next) {
    try {
        await Equipment.findByIdAndUpdate(req.params.id, req.body);
        res.redirect('/admin/equipment?success=updated');
    } catch (error) {
        console.error('Lỗi khi cập nhật thiết bị:', error);
        res.redirect('/admin/equipment?error=update_failed');
    }
});

// Delete equipment
router.post('/equipment/delete/:id', async function (req, res, next) {
    try {
        await Equipment.findByIdAndDelete(req.params.id);
        res.redirect('/admin/equipment?success=deleted');
    } catch (error) {
        console.error('Lỗi khi xóa thiết bị:', error);
        res.redirect('/admin/equipment?error=delete_failed');
    }
});

// ===== SERVICES =====
// List services
router.get('/services', async function (req, res, next) {
    try {
        const services = await Service.find().sort({ createdAt: -1 }).lean();

        res.render('admin/services/services-list', {
            title: 'Quản lý Dịch vụ',
            layout: 'admin',
            services,
            success: req.query.success,
            error: req.query.error
        });
    } catch (error) {
        console.error('Lỗi khi tải dịch vụ:', error);
        res.render('admin/services/services-list', {
            title: 'Quản lý Dịch vụ',
            layout: 'admin',
            services: [],
            error: 'Không thể tải danh sách dịch vụ'
        });
    }
});

// Add service form
router.get('/services/add', function (req, res, next) {
    res.render('admin/services/services-add', {
        title: 'Thêm Dịch vụ',
        layout: 'admin'
    });
});

// Create service
router.post('/services/add', async function (req, res, next) {
    try {
        const service = new Service(req.body);
        await service.save();
        res.redirect('/admin/services?success=created');
    } catch (error) {
        console.error('Lỗi khi tạo dịch vụ:', error);
        res.render('admin/services/services-add', {
            title: 'Thêm Dịch vụ',
            layout: 'admin',
            error: error.message,
            formData: req.body
        });
    }
});

// Edit service form
router.get('/services/edit/:id', async function (req, res, next) {
    try {
        const service = await Service.findById(req.params.id).lean();

        if (!service) {
            return res.redirect('/admin/services?error=notfound');
        }

        res.render('admin/services/services-edit', {
            title: 'Sửa Dịch vụ',
            layout: 'admin',
            service
        });
    } catch (error) {
        console.error('Lỗi khi tải dịch vụ:', error);
        res.redirect('/admin/services?error=load_failed');
    }
});

// Update service
router.post('/services/edit/:id', async function (req, res, next) {
    try {
        await Service.findByIdAndUpdate(req.params.id, req.body);
        res.redirect('/admin/services?success=updated');
    } catch (error) {
        console.error('Lỗi khi cập nhật dịch vụ:', error);
        res.redirect('/admin/services?error=update_failed');
    }
});

// Delete service
router.post('/services/delete/:id', async function (req, res, next) {
    try {
        await Service.findByIdAndDelete(req.params.id);
        res.redirect('/admin/services?success=deleted');
    } catch (error) {
        console.error('Lỗi khi xóa dịch vụ:', error);
        res.redirect('/admin/services?error=delete_failed');
    }
});

// Toggle service active
router.post('/services/toggle/:id', async function (req, res, next) {
    try {
        const service = await Service.findById(req.params.id);
        service.isActive = !service.isActive;
        await service.save();
        res.redirect('/admin/services?success=toggled');
    } catch (error) {
        console.error('Lỗi khi toggle dịch vụ:', error);
        res.redirect('/admin/services?error=toggle_failed');
    }
});

// ==================== CHATBOT ADMIN ROUTES ====================

// View chat logs
router.get('/chat-logs', async function (req, res, next) {
    try {
        const { date, intent } = req.query;

        // Build query
        let query = {};

        if (date) {
            const startDate = new Date(date);
            const endDate = new Date(date);
            endDate.setDate(endDate.getDate() + 1);
            query.timestamp = { $gte: startDate, $lt: endDate };
        }

        if (intent && intent !== 'all') {
            query.intent = intent;
        }

        // Get all chat messages
        const messages = await ChatMessage.find(query)
            .sort({ timestamp: -1 })
            .limit(500)
            .lean();

        // Group by session
        const sessions = {};
        messages.forEach(msg => {
            if (!sessions[msg.sessionId]) {
                sessions[msg.sessionId] = {
                    sessionId: msg.sessionId,
                    userName: msg.userName,
                    messages: [],
                    startTime: msg.timestamp,
                    endTime: msg.timestamp,
                    messageCount: 0
                };
            }
            sessions[msg.sessionId].messages.push(msg);
            sessions[msg.sessionId].messageCount++;
            if (msg.timestamp < sessions[msg.sessionId].startTime) {
                sessions[msg.sessionId].startTime = msg.timestamp;
            }
            if (msg.timestamp > sessions[msg.sessionId].endTime) {
                sessions[msg.sessionId].endTime = msg.timestamp;
            }
        });

        // Convert to array and sort
        const sessionArray = Object.values(sessions).sort((a, b) =>
            b.startTime - a.startTime
        );

        // Get statistics
        const now = new Date();
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

        const todayStats = await ChatMessage.getStatistics(startOfDay, now);
        const totalSessions = Object.keys(sessions).length;
        const totalMessages = messages.length;

        res.render('admin/chat-logs', {
            title: 'Chat Logs',
            sessions: sessionArray,
            stats: {
                totalSessions,
                totalMessages,
                intentStats: todayStats
            },
            filters: {
                date: date || '',
                intent: intent || 'all'
            }
        });

    } catch (error) {
        console.error('Chat logs error:', error);
        res.render('admin/chat-logs', {
            title: 'Chat Logs',
            sessions: [],
            stats: {
                totalSessions: 0,
                totalMessages: 0,
                intentStats: []
            },
            filters: {
                date: '',
                intent: 'all'
            },
            error: 'Có lỗi xảy ra khi tải chat logs'
        });
    }
});

// ==================== BOOKING MANAGEMENT ROUTES ====================

// List all bookings
router.get('/bookings', async function (req, res, next) {
    try {
        const bookings = await Booking.find()
            .sort({ createdAt: -1 })
            .lean();

        // Check for success/error messages
        const success = req.query.success;
        const error = req.query.error;
        let successMessage = null;
        let errorMessage = null;

        if (success === 'confirmed') {
            successMessage = 'Đã xác nhận booking thành công!';
        } else if (success === 'rejected') {
            successMessage = 'Đã từ chối booking!';
        } else if (success === 'deleted') {
            successMessage = 'Đã xóa booking thành công!';
        }

        if (error === 'notfound') {
            errorMessage = 'Không tìm thấy booking!';
        } else if (error === 'confirm_failed') {
            errorMessage = 'Có lỗi khi xác nhận booking!';
        } else if (error === 'reject_failed') {
            errorMessage = 'Có lỗi khi từ chối booking!';
        } else if (error === 'delete_failed') {
            errorMessage = 'Có lỗi khi xóa booking!';
        }

        res.render('admin/bookings/booking-list', {
            title: 'Quản lý Đặt phòng',
            bookings: bookings,
            success: successMessage,
            error: errorMessage
        });
    } catch (error) {
        console.error('Lỗi khi tải danh sách bookings:', error);
        res.render('admin/bookings/booking-list', {
            title: 'Quản lý Đặt phòng',
            bookings: [],
            error: 'Không thể tải danh sách đặt phòng'
        });
    }
});

// View booking detail
router.get('/bookings/:id', async function (req, res, next) {
    try {
        const booking = await Booking.findById(req.params.id)
            .populate('roomId', 'name roomNumber type capacity price')
            .populate('userId', 'name email')
            .lean();

        if (!booking) {
            return res.redirect('/admin/bookings?error=notfound');
        }

        res.render('admin/bookings/booking-detail', {
            title: 'Chi tiết Đặt phòng',
            booking: booking
        });
    } catch (error) {
        console.error('Lỗi khi tải chi tiết booking:', error);
        res.redirect('/admin/bookings?error=notfound');
    }
});

// Confirm booking
router.post('/bookings/:id/confirm', async function (req, res, next) {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.redirect('/admin/bookings?error=notfound');
        }

        // Update booking status to confirmed
        booking.status = 'confirmed';
        await booking.save(); // This will trigger the post-save hook to update room status

        res.redirect('/admin/bookings?success=confirmed');
    } catch (error) {
        console.error('Lỗi khi xác nhận booking:', error);
        res.redirect('/admin/bookings?error=confirm_failed');
    }
});

// Reject booking
router.post('/bookings/:id/reject', async function (req, res, next) {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.redirect('/admin/bookings?error=notfound');
        }

        // Update booking status to cancelled
        booking.status = 'cancelled';
        await booking.save(); // This will trigger the post-save hook to update room status

        res.redirect('/admin/bookings?success=rejected');
    } catch (error) {
        console.error('Lỗi khi từ chối booking:', error);
        res.redirect('/admin/bookings?error=reject_failed');
    }
});

// Delete booking
router.post('/bookings/:id/delete', async function (req, res, next) {
    try {
        const booking = await Booking.findById(req.params.id);

        if (!booking) {
            return res.redirect('/admin/bookings?error=notfound');
        }

        // If booking was confirmed, update room status back to available
        if (booking.status === 'confirmed' && booking.roomId) {
            await Room.findByIdAndUpdate(booking.roomId, { status: 'available' });
        }

        // Delete the booking
        await Booking.findByIdAndDelete(req.params.id);

        res.redirect('/admin/bookings?success=deleted');
    } catch (error) {
        console.error('Lỗi khi xóa booking:', error);
        res.redirect('/admin/bookings?error=delete_failed');
    }
});

// ==================== CONTACT MESSAGES MANAGEMENT ====================

// Danh sách tin nhắn liên hệ
router.get('/contacts', async function (req, res, next) {
    try {
        const filter = req.query.filter;
        let query = {};

        // Apply filter if specified
        if (filter && filter !== 'all') {
            query.status = filter;
        }

        const messages = await ContactMessage.find(query)
            .sort({ createdAt: -1 })
            .lean();

        // Get statistics
        const stats = await ContactMessage.getStatistics();

        const success = req.query.success;
        let successMessage = null;

        if (success === 'updated') {
            successMessage = 'Cập nhật trạng thái thành công!';
        } else if (success === 'deleted') {
            successMessage = 'Xóa tin nhắn thành công!';
        }

        res.render('admin/contacts/contact-list', {
            title: 'Quản lý Tin nhắn Liên hệ',
            messages: messages || [],
            stats: stats,
            currentFilter: filter || 'all',
            success: successMessage
        });
    } catch (error) {
        console.error('Lỗi khi lấy danh sách tin nhắn:', error);
        res.render('admin/contacts/contact-list', {
            title: 'Quản lý Tin nhắn Liên hệ',
            messages: [],
            stats: { total: 0, newMessages: 0, read: 0, replied: 0, archived: 0 },
            currentFilter: 'all',
            error: 'Có lỗi xảy ra khi tải danh sách tin nhắn'
        });
    }
});

// Chi tiết tin nhắn
router.get('/contacts/:id', async function (req, res, next) {
    try {
        const message = await ContactMessage.findById(req.params.id);

        if (!message) {
            return res.redirect('/admin/contacts?error=notfound');
        }

        // Tự động đánh dấu là đã đọc nếu còn là 'new'
        if (message.status === 'new') {
            message.status = 'read';
            await message.save();
        }

        res.render('admin/contacts/contact-detail', {
            title: 'Chi tiết Tin nhắn',
            message: message.toObject()
        });
    } catch (error) {
        console.error('Lỗi khi lấy chi tiết tin nhắn:', error);
        res.redirect('/admin/contacts?error=load');
    }
});

// Cập nhật trạng thái tin nhắn
router.post('/contacts/:id/status', async function (req, res, next) {
    try {
        const { status, adminNote } = req.body;
        const message = await ContactMessage.findById(req.params.id);

        if (!message) {
            return res.redirect('/admin/contacts?error=notfound');
        }

        message.status = status;
        if (adminNote) {
            message.adminNote = adminNote;
        }

        if (status === 'replied') {
            message.repliedAt = new Date();
            message.repliedBy = req.cookies.userName || 'Admin';
        }

        await message.save();

        res.redirect('/admin/contacts/' + req.params.id + '?success=updated');
    } catch (error) {
        console.error('Lỗi khi cập nhật trạng thái:', error);
        res.redirect('/admin/contacts/' + req.params.id + '?error=update');
    }
});

// Xóa tin nhắn
router.post('/contacts/:id/delete', async function (req, res, next) {
    try {
        const result = await ContactMessage.findByIdAndDelete(req.params.id);

        if (!result) {
            return res.redirect('/admin/contacts?error=notfound');
        }

        res.redirect('/admin/contacts?success=deleted');
    } catch (error) {
        console.error('Lỗi khi xóa tin nhắn:', error);
        res.redirect('/admin/contacts?error=delete');
    }
});

module.exports = router;
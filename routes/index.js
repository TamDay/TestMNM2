var express = require('express');
var router = express.Router();
const User = require('../models/User');
const Booking = require('../models/Booking');
const Room = require('../models/Room');
const Voucher = require('../models/Voucher');
const ChatMessage = require('../models/ChatMessage');
const ContactMessage = require('../models/ContactMessage');
const chatbotConfig = require('../config/chatbot-config');

router.all('/*', function (req, res, next) {
    res.app.locals.layout = 'home';
    next();
})
/* GET home page. */
router.get('/', async function (req, res, next) {
    try {
        // Lấy danh sách phòng từ database
        const rooms = await Room.find({ status: 'available' })
            .limit(6) // Chỉ lấy 6 phòng để hiển thị trên trang chủ
            .sort({ createdAt: -1 });

        // Convert to plain objects with virtuals
        const roomsWithVirtuals = rooms.map(room => room.toObject());

        res.render('home/index', {
            title: 'Home Page',
            rooms: roomsWithVirtuals || []
        });
    } catch (error) {
        console.error('Error fetching rooms for home page:', error);
        res.render('home/index', {
            title: 'Home Page',
            rooms: []
        });
    }
});

// Trang đăng nhập
router.get('/login', function (req, res, next) {
    res.render('home/login', { title: 'Đăng nhập', error: null, success: null });
});

// Xử lý đăng nhập
router.post('/login', async function (req, res, next) {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.render('home/login', {
                title: 'Đăng nhập',
                error: 'Vui lòng nhập đầy đủ email và mật khẩu',
                success: null
            });
        }

        // Tìm user trong database
        const user = await User.findOne({ email: email.toLowerCase() });
        if (!user) {
            return res.render('home/login', {
                title: 'Đăng nhập',
                error: 'Email hoặc mật khẩu không đúng',
                success: null
            });
        }

        // So sánh password
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return res.render('home/login', {
                title: 'Đăng nhập',
                error: 'Email hoặc mật khẩu không đúng',
                success: null
            });
        }

        // Đăng nhập thành công - lưu thông tin vào cookie (không dùng session)
        res.cookie('userEmail', user.email, { maxAge: 7 * 24 * 60 * 60 * 1000 }); // 7 ngày
        res.cookie('userName', user.name, { maxAge: 7 * 24 * 60 * 60 * 1000 });
        res.cookie('userRole', user.role, { maxAge: 7 * 24 * 60 * 60 * 1000 });

        // Nếu là admin, chuyển đến trang admin
        if (user.role === 'admin') {
            return res.redirect('/admin');
        }

        // User thường không được phép truy cập /admin
        res.redirect('/');
    } catch (error) {
        console.error('Login error:', error);
        res.render('home/login', {
            title: 'Đăng nhập',
            error: 'Có lỗi xảy ra, vui lòng thử lại',
            success: null
        });
    }
});

// Trang đăng ký
router.get('/register', function (req, res, next) {
    res.render('home/register', { title: 'Đăng ký', error: null, success: null });
});

// Xử lý đăng ký
router.post('/register', async function (req, res, next) {
    try {
        const { name, email, password, confirmPassword } = req.body;

        // Kiểm tra dữ liệu đầu vào
        if (!name || !email || !password || !confirmPassword) {
            return res.render('home/register', {
                title: 'Đăng ký',
                error: 'Vui lòng điền đầy đủ thông tin',
                success: null
            });
        }

        if (password !== confirmPassword) {
            return res.render('home/register', {
                title: 'Đăng ký',
                error: 'Mật khẩu xác nhận không khớp',
                success: null
            });
        }

        if (password.length < 6) {
            return res.render('home/register', {
                title: 'Đăng ký',
                error: 'Mật khẩu phải có ít nhất 6 ký tự',
                success: null
            });
        }

        // Kiểm tra email đã tồn tại chưa
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
            return res.render('home/register', {
                title: 'Đăng ký',
                error: 'Email này đã được sử dụng',
                success: null
            });
        }

        // Tạo user mới
        const user = new User({
            name: name.trim(),
            email: email.toLowerCase().trim(),
            password: password
        });

        await user.save();

        res.render('home/register', {
            title: 'Đăng ký',
            error: null,
            success: 'Đăng ký thành công! Vui lòng đăng nhập.'
        });
    } catch (error) {
        console.error('Register error:', error);
        let errorMessage = 'Có lỗi xảy ra, vui lòng thử lại';

        if (error.code === 11000) {
            errorMessage = 'Email này đã được sử dụng';
        } else if (error.errors) {
            errorMessage = Object.values(error.errors)[0].message;
        }

        res.render('home/register', {
            title: 'Đăng ký',
            error: errorMessage,
            success: null
        });
    }
});

// Đăng xuất
router.get('/logout', function (req, res, next) {
    res.clearCookie('userEmail');
    res.clearCookie('userName');
    res.clearCookie('userRole');
    res.redirect('/');
});

// Trang đặt phòng
router.get('/booking', async function (req, res, next) {
    try {
        const rooms = await Room.find({ status: 'available' })
            .select('roomNumber name type capacity')
            .sort({ roomNumber: 1 })
            .lean();

        res.render('home/booking', {
            title: 'Đặt phòng họp',
            error: null,
            success: null,
            userName: req.cookies.userName || null,
            userEmail: req.cookies.userEmail || null,
            rooms: rooms || []
        });
    } catch (error) {
        console.error('Error fetching rooms:', error);
        res.render('home/booking', {
            title: 'Đặt phòng họp',
            error: 'Không thể tải danh sách phòng',
            success: null,
            userName: req.cookies.userName || null,
            userEmail: req.cookies.userEmail || null,
            rooms: []
        });
    }
});

// Trang lịch sử đặt phòng
router.get('/booking-history', async function (req, res, next) {
    try {
        const userEmail = req.cookies.userEmail;

        if (!userEmail) {
            return res.redirect('/login?redirect=/booking-history');
        }

        // Lấy tất cả đặt phòng của user dựa trên email
        const bookings = await Booking.find({
            userEmail: userEmail.toLowerCase()
        })
            .sort({ createdAt: -1 })
            .lean();

        const success = req.query.success;
        let successMessage = null;

        if (success === 'created') {
            successMessage = 'Đặt phòng thành công! Chúng tôi sẽ xác nhận với bạn sớm nhất.';
        }

        res.render('home/booking-history', {
            title: 'Lịch sử Đặt phòng',
            bookings: bookings || [],
            success: successMessage,
            userName: req.cookies.userName || null
        });
    } catch (error) {
        console.error('Get booking history error:', error);
        res.render('home/booking-history', {
            title: 'Lịch sử Đặt phòng',
            bookings: [],
            error: 'Có lỗi xảy ra khi tải lịch sử đặt phòng',
            userName: req.cookies.userName || null
        });
    }
});

// Xử lý đặt phòng
router.post('/booking', async function (req, res, next) {
    try {
        const { name, email, startTime, endTime, numberOfPeople, roomName, roomType, equipment, notes } = req.body;

        // Lấy thông tin từ cookie nếu đã đăng nhập, nếu không thì lấy từ form
        const userName = req.cookies.userName || name;
        const userEmail = req.cookies.userEmail || email;
        const userId = req.cookies.userEmail ? await User.findOne({ email: req.cookies.userEmail }).select('_id') : null;

        // Kiểm tra dữ liệu đầu vào
        if (!userName || !userEmail || !startTime || !endTime || !numberOfPeople || !roomName) {
            return res.render('home/booking', {
                title: 'Đặt phòng họp',
                error: 'Vui lòng điền đầy đủ thông tin bắt buộc',
                success: null,
                userName: req.cookies.userName || null,
                userEmail: req.cookies.userEmail || null,
                rooms: await Room.find({ status: 'available' }).select('roomNumber name type capacity').sort({ roomNumber: 1 }).lean()
            });
        }

        // Kiểm tra thời gian
        // Parse datetime từ format DD/MM/YYYY HH:mm
        const parseDateTime = (dateTimeStr) => {
            if (!dateTimeStr) return null;
            // Format: DD/MM/YYYY HH:mm
            const parts = dateTimeStr.split(' ');
            if (parts.length !== 2) return new Date(dateTimeStr); // Fallback

            const dateParts = parts[0].split('/');
            const timeParts = parts[1].split(':');

            if (dateParts.length === 3 && timeParts.length === 2) {
                // Tạo Date object: new Date(year, month-1, day, hour, minute)
                return new Date(
                    parseInt(dateParts[2]), // year
                    parseInt(dateParts[1]) - 1, // month (0-indexed)
                    parseInt(dateParts[0]), // day
                    parseInt(timeParts[0]), // hour
                    parseInt(timeParts[1])  // minute
                );
            }
            return new Date(dateTimeStr); // Fallback
        };

        const start = parseDateTime(startTime);
        const end = parseDateTime(endTime);

        if (!start || !end || isNaN(start.getTime()) || isNaN(end.getTime())) {
            return res.render('home/booking', {
                title: 'Đặt phòng họp',
                error: 'Định dạng thời gian không hợp lệ',
                success: null,
                userName: req.cookies.userName || null,
                userEmail: req.cookies.userEmail || null,
                rooms: await Room.find({ status: 'available' }).select('roomNumber name type capacity').sort({ roomNumber: 1 }).lean()
            });
        }

        if (start >= end) {
            return res.render('home/booking', {
                title: 'Đặt phòng họp',
                error: 'Thời gian bắt đầu phải trước thời gian kết thúc',
                success: null,
                userName: req.cookies.userName || null,
                userEmail: req.cookies.userEmail || null,
                rooms: await Room.find({ status: 'available' }).select('roomNumber name type capacity').sort({ roomNumber: 1 }).lean()
            });
        }

        // Kiểm tra phòng có tồn tại không
        const room = await Room.findOne({
            $or: [
                { roomNumber: roomName.trim() },
                { name: roomName.trim() }
            ]
        });

        if (!room) {
            return res.render('home/booking', {
                title: 'Đặt phòng họp',
                error: 'Phòng không tồn tại trong hệ thống',
                success: null,
                userName: req.cookies.userName || null,
                userEmail: req.cookies.userEmail || null,
                rooms: await Room.find({ status: 'available' }).select('roomNumber name type capacity').sort({ roomNumber: 1 }).lean()
            });
        }

        // Kiểm tra trùng lịch đặt phòng
        const conflictingBooking = await Booking.findOne({
            roomName: roomName.trim(),
            status: { $ne: 'cancelled' },
            $or: [
                // Booking mới bắt đầu trong khoảng booking cũ
                { startTime: { $lte: start }, endTime: { $gt: start } },
                // Booking mới kết thúc trong khoảng booking cũ
                { startTime: { $lt: end }, endTime: { $gte: end } },
                // Booking mới bao trùm booking cũ
                { startTime: { $gte: start }, endTime: { $lte: end } }
            ]
        });

        if (conflictingBooking) {
            const formatDateTime = (date) => {
                return new Date(date).toLocaleString('vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                });
            };

            return res.render('home/booking', {
                title: 'Đặt phòng họp',
                error: `Phòng "${roomName}" đã được đặt từ ${formatDateTime(conflictingBooking.startTime)} đến ${formatDateTime(conflictingBooking.endTime)}. Vui lòng chọn thời gian khác.`,
                success: null,
                userName: req.cookies.userName || null,
                userEmail: req.cookies.userEmail || null,
                rooms: await Room.find({ status: 'available' }).select('roomNumber name type capacity').sort({ roomNumber: 1 }).lean()
            });
        }

        // Tìm room ID từ room name
        const foundRoom = await Room.findOne({ name: roomName.trim() });

        // Tạo booking mới
        const booking = new Booking({
            userId: userId ? userId._id : null,
            userName: userName.trim(),
            userEmail: userEmail.toLowerCase().trim(),
            roomId: foundRoom ? foundRoom._id : null,
            roomName: roomName.trim(),
            roomType: roomType || '',
            startTime: start,
            endTime: end,
            numberOfPeople: parseInt(numberOfPeople),
            equipment: equipment ? (Array.isArray(equipment) ? equipment : [equipment]) : [],
            notes: notes || '',
            status: 'pending'
        });

        await booking.save();

        // Nếu đã đăng nhập, redirect đến lịch sử đặt phòng
        if (req.cookies.userEmail) {
            return res.redirect('/booking-history?success=created');
        }

        // Nếu chưa đăng nhập, hiển thị thông báo trên trang booking
        res.render('home/booking', {
            title: 'Đặt phòng họp',
            error: null,
            success: 'Đặt phòng thành công! Vui lòng đăng nhập để xem lịch sử đặt phòng.',
            userName: null,
            userEmail: null
        });
    } catch (error) {
        console.error('Booking error:', error);
        const rooms = await Room.find({ status: 'available' }).select('roomNumber name type capacity').sort({ roomNumber: 1 }).lean();
        res.render('home/booking', {
            title: 'Đặt phòng họp',
            error: 'Có lỗi xảy ra khi đặt phòng. Vui lòng thử lại.',
            success: null,
            userName: req.cookies.userName || null,
            userEmail: req.cookies.userEmail || null,
            rooms: rooms || []
        });
    }
});

router.get('/about', function (req, res, next) {
    res.render('home/about', { title: 'about Page' });
});
router.get('/contact', function (req, res, next) {
    res.render('home/contact', {
        title: 'Contact Page',
        success: null,
        error: null,
        form: { name: '', email: '', subject: '', message: '' }
    });
});

// Xử lý gửi tin nhắn liên hệ
router.post('/contact', async function (req, res, next) {
    try {
        const { name = '', email = '', subject = '', message = '' } = req.body;
        const form = {
            name: name.trim(),
            email: email.trim().toLowerCase(),
            subject: subject.trim(),
            message: message.trim()
        };

        // Cho phép bỏ trống email
        if (!form.name || !form.subject || !form.message) {
            return res.render('home/contact', {
                title: 'Contact Page',
                error: 'Vui lòng điền họ tên, tiêu đề và nội dung',
                success: null,
                form
            });
        }

        const contactMessage = new ContactMessage(form);
        await contactMessage.save();

        res.render('home/contact', {
            title: 'Contact Page',
            success: 'Cảm ơn bạn đã liên hệ! Chúng tôi sẽ phản hồi sớm nhất có thể.',
            error: null,
            form: { name: '', email: '', subject: '', message: '' }
        });
    } catch (error) {
        console.error('Contact form error:', error);
        let friendlyError = 'Có lỗi xảy ra. Vui lòng thử lại sau.';

        if (error && error.name === 'ValidationError') {
            // Lấy thông báo lỗi đầu tiên từ Mongoose
            const messages = Object.values(error.errors || {}).map(e => e.message);
            friendlyError = messages[0] || 'Dữ liệu chưa hợp lệ. Vui lòng kiểm tra lại thông tin.';
        } else if (error && (error.name === 'MongoNetworkError' || error.name === 'MongooseServerSelectionError')) {
            friendlyError = 'Không kết nối được cơ sở dữ liệu. Vui lòng kiểm tra MongoDB và thử lại.';
        }

        res.render('home/contact', {
            title: 'Contact Page',
            error: friendlyError,
            success: null,
            form: req.body || {}
        });
    }
});
router.get('/room', async function (req, res, next) {
    try {
        const filter = req.query.filter;
        let query = {};

        // Apply filter if specified
        if (filter && filter !== 'all') {
            if (filter === 'available') {
                query.status = 'available';
            } else {
                query.type = filter;
            }
        }

        const rooms = await Room.find(query)
            .sort({ createdAt: -1 });

        // Convert to plain objects with virtuals
        const roomsWithVirtuals = rooms.map(room => room.toObject());

        res.render('home/room', {
            title: 'Danh sách Phòng họp',
            rooms: roomsWithVirtuals || [],
            currentFilter: filter || 'all'
        });
    } catch (error) {
        console.error('Error fetching rooms:', error);
        res.render('home/room', {
            title: 'Danh sách Phòng họp',
            rooms: [],
            currentFilter: 'all'
        });
    }
});
router.get('/room-detail', async function (req, res, next) {
    try {
        const roomId = req.query.id;

        if (!roomId) {
            return res.redirect('/room');
        }

        // Get room details
        const room = await Room.findById(roomId);

        if (!room) {
            return res.redirect('/room?error=notfound');
        }

        // Convert to object with virtuals
        const roomData = room.toObject();

        // Get related rooms (same type, excluding current room)
        const relatedRoomsQuery = await Room.find({
            type: room.type,
            _id: { $ne: roomId },
            status: 'available'
        })
            .limit(3)
            .sort({ createdAt: -1 });

        const relatedRooms = relatedRoomsQuery.map(r => r.toObject());

        res.render('home/room-detail', {
            title: 'Chi tiết Phòng họp - ' + room.name,
            room: roomData,
            relatedRooms: relatedRooms
        });
    } catch (error) {
        console.error('Error fetching room detail:', error);
        res.redirect('/room?error=server');
    }
});
router.get('/service', function (req, res, next) {
    res.render('home/service', { title: 'shopping-cart Page' }); // -> sẽ tự nhúng vào {{{body}}} trong layout.hbs
});
router.get('/team', function (req, res, next) {
    res.render('home/team', { title: 'blog Page' }); // -> sẽ tự nhúng vào {{{body}}} trong layout.hbs
});
router.get('/testimonial', function (req, res, next) {
    res.render('home/testimonial', { title: 'blog-detail Page' }); // -> sẽ tự nhúng vào {{{body}}} trong layout.hbs
});

// API: Validate voucher - ĐÃ TẮT (không dùng API)
/*
router.post('/api/validate-voucher', async function (req, res, next) {
    try {
        const { code, orderValue } = req.body;

        if (!code || !orderValue) {
            return res.json({
                valid: false,
                message: 'Thiếu thông tin'
            });
        }

        // Find voucher
        const voucher = await Voucher.findOne({ code: code.toUpperCase() });

        if (!voucher) {
            return res.json({
                valid: false,
                message: 'Mã voucher không tồn tại'
            });
        }

        // Check if voucher is valid
        if (!voucher.isValid()) {
            if (!voucher.isActive) {
                return res.json({
                    valid: false,
                    message: 'Mã voucher đã bị vô hiệu hóa'
                });
            }

            const now = new Date();
            if (now < voucher.validFrom) {
                return res.json({
                    valid: false,
                    message: 'Mã voucher chưa có hiệu lực'
                });
            }

            if (now > voucher.validTo) {
                return res.json({
                    valid: false,
                    message: 'Mã voucher đã hết hạn'
                });
            }

            if (voucher.usageLimit && voucher.usedCount >= voucher.usageLimit) {
                return res.json({
                    valid: false,
                    message: 'Mã voucher đã hết lượt sử dụng'
                });
            }
        }

        // Check minimum order value
        if (orderValue < voucher.minOrderValue) {
            return res.json({
                valid: false,
                message: `Đơn hàng tối thiểu ${voucher.minOrderValue.toLocaleString('vi-VN')} VNĐ`
            });
        }

        // Calculate discount
        const discount = voucher.calculateDiscount(orderValue);
        const finalPrice = orderValue - discount;

        res.json({
            valid: true,
            voucherId: voucher._id,
            code: voucher.code,
            description: voucher.description,
            discount: discount,
            finalPrice: finalPrice,
            message: `Áp dụng thành công! Giảm ${discount.toLocaleString('vi-VN')} VNĐ`
        });

    } catch (error) {
        console.error('Lỗi validate voucher:', error);
        res.json({
            valid: false,
            message: 'Lỗi hệ thống, vui lòng thử lại'
        });
    }
});
*/

// ==================== CHATBOT API ROUTES ====================
// ĐÃ TẮT - Chatbot xử lý hoàn toàn ở frontend, không dùng API

// API: Send message to chatbot - ĐÃ TẮT
/* router.post('/api/chatbot/message', async function (req, res, next) {
    try {
        const { message, sessionId, userId } = req.body;

        if (!message || !sessionId) {
            return res.json({
                success: false,
                message: 'Thiếu thông tin'
            });
        }

        // Lưu tin nhắn của user
        const userMessage = new ChatMessage({
            sessionId,
            userId: userId || null,
            userName: req.cookies.userName || 'Khách',
            message: message.trim(),
            sender: 'user',
            intent: 'other'
        });

        // Phân tích intent và tạo response
        const { intent, response, metadata } = await analyzeMessageAndRespond(message, sessionId);

        // Update intent
        userMessage.intent = intent;
        await userMessage.save();

        // Lưu response của bot
        const botMessage = new ChatMessage({
            sessionId,
            message: response,
            sender: 'bot',
            intent: intent,
            metadata: metadata || {}
        });
        await botMessage.save();

        res.json({
            success: true,
            response: response,
            intent: intent,
            metadata: metadata || {},
            quickReplies: getQuickReplies(intent)
        });

    } catch (error) {
        console.error('Chatbot message error:', error);
        res.json({
            success: false,
            response: chatbotConfig.settings.fallbackMessage
        });
    }
}); */

// API: Get room suggestions - ĐÃ TẮT
/* router.get('/api/chatbot/suggest-rooms', async function (req, res, next) {
    try {
        const { capacity, maxPrice, type } = req.query;

        let query = { status: 'available' };

        if (capacity) {
            query.capacity = { $gte: parseInt(capacity) };
        }

        if (maxPrice) {
            query.price = { $lte: parseInt(maxPrice) };
        }

        if (type && type !== 'all') {
            query.type = type;
        }

        const rooms = await Room.find(query)
            .sort({ price: 1 })
            .limit(5)
            .lean();

        res.json({
            success: true,
            rooms: rooms,
            count: rooms.length
        });

    } catch (error) {
        console.error('Room suggestion error:', error);
        res.json({
            success: false,
            rooms: []
        });
    }
}); */

// API: Check room availability - ĐÃ TẮT
/* router.post('/api/chatbot/check-availability', async function (req, res, next) {
    try {
        const { startTime, endTime, capacity } = req.body;

        if (!startTime || !endTime) {
            return res.json({
                success: false,
                message: 'Vui lòng cung cấp thời gian'
            });
        }

        const start = new Date(startTime);
        const end = new Date(endTime);

        // Tìm các phòng không có booking trùng lịch
        const bookedRoomIds = await Booking.find({
            status: { $ne: 'cancelled' },
            $or: [
                { startTime: { $lte: start }, endTime: { $gt: start } },
                { startTime: { $lt: end }, endTime: { $gte: end } },
                { startTime: { $gte: start }, endTime: { $lte: end } }
            ]
        }).distinct('roomId');

        let query = {
            _id: { $nin: bookedRoomIds },
            status: 'available'
        };

        if (capacity) {
            query.capacity = { $gte: parseInt(capacity) };
        }

        const availableRooms = await Room.find(query)
            .sort({ capacity: 1 })
            .lean();

        res.json({
            success: true,
            rooms: availableRooms,
            count: availableRooms.length
        });

    } catch (error) {
        console.error('Check availability error:', error);
        res.json({
            success: false,
            rooms: []
        });
    }
}); */

// API: Get chat history - ĐÃ TẮT
/* router.get('/api/chatbot/history/:sessionId', async function (req, res, next) {
    try {
        const { sessionId } = req.params;
        const messages = await ChatMessage.getConversation(sessionId);

        res.json({
            success: true,
            messages: messages
        });

    } catch (error) {
        console.error('Get chat history error:', error);
        res.json({
            success: false,
            messages: []
        });
    }
}); */

// ==================== HELPER FUNCTIONS ====================
// Đã chuyển sang frontend, không dùng nữa

// Phân tích tin nhắn và tạo response
async function analyzeMessageAndRespond(message, sessionId) {
    const lowerMessage = message.toLowerCase().trim();

    // Check greeting
    for (const keyword of chatbotConfig.intents.greeting.keywords) {
        if (lowerMessage.includes(keyword)) {
            const responses = chatbotConfig.intents.greeting.responses;
            return {
                intent: 'greeting',
                response: responses[Math.floor(Math.random() * responses.length)]
            };
        }
    }

    // Check thanks
    for (const keyword of chatbotConfig.intents.thanks.keywords) {
        if (lowerMessage.includes(keyword)) {
            const responses = chatbotConfig.intents.thanks.responses;
            return {
                intent: 'other',
                response: responses[Math.floor(Math.random() * responses.length)]
            };
        }
    }

    // Check goodbye
    for (const keyword of chatbotConfig.intents.goodbye.keywords) {
        if (lowerMessage.includes(keyword)) {
            const responses = chatbotConfig.intents.goodbye.responses;
            return {
                intent: 'other',
                response: responses[Math.floor(Math.random() * responses.length)]
            };
        }
    }

    // Check FAQs
    for (const [faqKey, faqData] of Object.entries(chatbotConfig.faqs)) {
        for (const keyword of faqData.keywords) {
            if (lowerMessage.includes(keyword)) {
                return {
                    intent: 'faq',
                    response: faqData.response
                };
            }
        }
    }

    // Check room search intent (số người)
    const capacityMatch = lowerMessage.match(/(\d+)\s*(người|nguoi|person|people)/);
    if (capacityMatch) {
        const capacity = parseInt(capacityMatch[1]);
        const rooms = await Room.find({
            status: 'available',
            capacity: { $gte: capacity }
        })
            .sort({ capacity: 1, price: 1 })
            .limit(3)
            .lean();

        if (rooms.length > 0) {
            let response = `👥 Tôi tìm thấy **${rooms.length} phòng** phù hợp cho ${capacity} người:\n\n`;
            rooms.forEach((room, index) => {
                response += `${index + 1}. **${room.name}**\n`;
                response += `   • Sức chứa: ${room.capacity} người\n`;
                response += `   • Giá: ${room.price.toLocaleString('vi-VN')} VNĐ/giờ\n`;
                response += `   • Loại: ${room.type}\n\n`;
            });
            response += 'Bạn muốn đặt phòng nào? 😊';

            return {
                intent: 'room_search',
                response: response,
                metadata: { rooms: rooms.map(r => r._id) }
            };
        } else {
            return {
                intent: 'room_search',
                response: `😔 Rất tiếc, hiện tại không có phòng nào phù hợp cho ${capacity} người. Bạn có thể:\n\n• Thử tìm phòng với sức chứa khác\n• Liên hệ với chúng tôi: **0123-456-789**`
            };
        }
    }

    // Check price inquiry
    const priceMatch = lowerMessage.match(/(\d+)\s*(k|nghìn|nghin|thousand)/);
    if (priceMatch && (lowerMessage.includes('giá') || lowerMessage.includes('phòng'))) {
        const maxPrice = parseInt(priceMatch[1]) * 1000;
        const rooms = await Room.find({
            status: 'available',
            price: { $lte: maxPrice }
        })
            .sort({ price: 1 })
            .limit(3)
            .lean();

        if (rooms.length > 0) {
            let response = `💰 Các phòng trong tầm giá **${maxPrice.toLocaleString('vi-VN')} VNĐ/giờ**:\n\n`;
            rooms.forEach((room, index) => {
                response += `${index + 1}. **${room.name}** - ${room.price.toLocaleString('vi-VN')} VNĐ/giờ\n`;
                response += `   • Sức chứa: ${room.capacity} người\n\n`;
            });

            return {
                intent: 'pricing',
                response: response,
                metadata: { rooms: rooms.map(r => r._id) }
            };
        }
    }

    // Fallback response
    return {
        intent: 'other',
        response: chatbotConfig.settings.fallbackMessage
    };
}

// Get quick replies based on intent
function getQuickReplies(intent) {
    switch (intent) {
        case 'greeting':
            return chatbotConfig.quickReplies.initial;
        case 'room_search':
        case 'pricing':
            return chatbotConfig.quickReplies.afterResponse;
        case 'faq':
            return chatbotConfig.quickReplies.afterResponse;
        default:
            return chatbotConfig.quickReplies.initial;
    }
}

module.exports = router;
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false  // Optional - cho phép đặt phòng không cần đăng nhập
    },
    userName: {
        type: String,
        required: true,
        trim: true
    },
    userEmail: {
        type: String,
        required: true,
        trim: true
    },
    roomId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Room'
    },
    roomName: {
        type: String,
        required: [true, 'Vui lòng nhập tên phòng'],
        trim: true
    },
    roomType: {
        type: String,
        trim: true
    },
    startTime: {
        type: Date,
        required: [true, 'Vui lòng chọn thời gian bắt đầu']
    },
    endTime: {
        type: Date,
        required: [true, 'Vui lòng chọn thời gian kết thúc']
    },
    numberOfPeople: {
        type: Number,
        required: true,
        min: 1
    },
    equipment: [{
        type: String,
        trim: true
    }],
    totalPrice: {
        type: Number,
        default: 0,
        min: 0
    },
    voucherId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Voucher'
    },
    voucherCode: {
        type: String,
        uppercase: true
    },
    discount: {
        type: Number,
        default: 0,
        min: 0
    },
    finalPrice: {
        type: Number,
        default: 0,
        min: 0
    },
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'completed', 'cancelled'],
        default: 'pending'
    },
    notes: {
        type: String,
        trim: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

// Cập nhật updatedAt trước khi save
bookingSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

// Tự động cập nhật trạng thái phòng khi booking thay đổi
bookingSchema.post('save', async function (doc) {
    if (doc.roomId) {
        const Room = mongoose.model('Room');
        try {
            if (doc.status === 'confirmed') {
                // Khi xác nhận booking -> phòng đang sử dụng
                await Room.findByIdAndUpdate(doc.roomId, { status: 'in-use' });
                console.log(`Room ${doc.roomId} status updated to in-use`);
            } else if (doc.status === 'completed' || doc.status === 'cancelled') {
                // Khi hoàn thành hoặc hủy -> phòng trống
                await Room.findByIdAndUpdate(doc.roomId, { status: 'available' });
                console.log(`Room ${doc.roomId} status updated to available`);
            }
        } catch (error) {
            console.error('Error updating room status:', error);
        }
    }
});

module.exports = mongoose.model('Booking', bookingSchema);









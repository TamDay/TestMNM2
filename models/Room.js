const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
    roomNumber: {
        type: String,
        required: [true, 'Số phòng là bắt buộc'],
        unique: true,
        trim: true
    },
    name: {
        type: String,
        required: [true, 'Tên phòng là bắt buộc'],
        trim: true
    },
    description: {
        type: String,
        trim: true,
        default: ''
    },
    type: {
        type: String,
        required: [true, 'Loại phòng là bắt buộc'],
        enum: ['Phòng hội nghị', 'Phòng họp vừa', 'Phòng họp nhỏ', 'Phòng đào tạo', 'Phòng sáng tạo', 'Phòng VIP', 'Khác'],
        default: 'Phòng họp vừa'
    },
    floor: {
        type: String,
        trim: true,
        default: 'Tầng 1'
    },
    capacity: {
        type: Number,
        required: [true, 'Sức chứa là bắt buộc'],
        min: [1, 'Sức chứa phải ít nhất 1 người'],
        default: 10
    },
    price: {
        type: Number,
        default: 0,
        min: [0, 'Giá không thể âm']
    },
    amenities: {
        type: [String],
        default: []
    },
    images: {
        type: [String],
        default: ['/img/room-1.jpg']
    },
    status: {
        type: String,
        enum: ['available', 'in-use', 'maintenance', 'cleaning'],
        default: 'available'
    },
    lastUpdated: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Update lastUpdated before saving
roomSchema.pre('save', function (next) {
    this.lastUpdated = Date.now();
    next();
});

// Virtual for status display in Vietnamese
roomSchema.virtual('statusDisplay').get(function () {
    const statusMap = {
        'available': 'Đang trống',
        'in-use': 'Phòng đã được đặt',
        'maintenance': 'Đang bảo trì',
        'cleaning': 'Cần vệ sinh'
    };
    return statusMap[this.status] || this.status;
});

// Virtual for status badge class
roomSchema.virtual('statusBadgeClass').get(function () {
    const badgeMap = {
        'available': 'badge-success',
        'in-use': 'badge-warning',
        'maintenance': 'badge-danger',
        'cleaning': 'badge-info'
    };
    return badgeMap[this.status] || 'badge-secondary';
});

// Virtual for formatted price
roomSchema.virtual('priceDisplay').get(function () {
    if (this.price === 0) {
        return 'Miễn phí';
    }
    return new Intl.NumberFormat('vi-VN').format(this.price) + ' VNĐ/Giờ';
});

// Ensure virtuals are included when converting to JSON
roomSchema.set('toJSON', { virtuals: true });
roomSchema.set('toObject', { virtuals: true });

// Static method to get room statistics
roomSchema.statics.getStatistics = async function () {
    const total = await this.countDocuments();
    const available = await this.countDocuments({ status: 'available' });
    const inUse = await this.countDocuments({ status: 'in-use' });
    const maintenance = await this.countDocuments({ status: 'maintenance' });
    const cleaning = await this.countDocuments({ status: 'cleaning' });

    return {
        total,
        available,
        inUse,
        maintenance,
        cleaning
    };
};

const Room = mongoose.model('Room', roomSchema);

module.exports = Room;

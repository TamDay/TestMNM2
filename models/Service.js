const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Tên dịch vụ là bắt buộc'],
        trim: true
    },
    category: {
        type: String,
        enum: ['Catering', 'Beverage', 'Technical', 'Cleaning', 'Decoration', 'Other'],
        required: [true, 'Danh mục là bắt buộc'],
        default: 'Other'
    },
    description: {
        type: String,
        trim: true
    },
    price: {
        type: Number,
        required: [true, 'Giá là bắt buộc'],
        min: [0, 'Giá không thể âm']
    },
    unit: {
        type: String,
        default: 'lần',
        trim: true
    },
    isActive: {
        type: Boolean,
        default: true
    },
    image: {
        type: String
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

// Update updatedAt before save
serviceSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Service', serviceSchema);

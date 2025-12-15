const mongoose = require('mongoose');

const equipmentSchema = new mongoose.Schema({
    code: {
        type: String,
        required: [true, 'Mã thiết bị là bắt buộc'],
        unique: true,
        uppercase: true,
        trim: true
    },
    name: {
        type: String,
        required: [true, 'Tên thiết bị là bắt buộc'],
        trim: true
    },
    category: {
        type: String,
        enum: ['Audio', 'Video', 'Display', 'Furniture', 'Technology', 'Other'],
        required: [true, 'Danh mục là bắt buộc'],
        default: 'Other'
    },
    description: {
        type: String,
        trim: true
    },
    status: {
        type: String,
        enum: ['available', 'in-use', 'maintenance', 'broken'],
        default: 'available'
    },
    roomId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Room'
    },
    lastMaintenanceDate: {
        type: Date
    },
    nextMaintenanceDate: {
        type: Date
    },
    purchaseDate: {
        type: Date
    },
    price: {
        type: Number,
        default: 0,
        min: [0, 'Giá không thể âm']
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

// Update updatedAt before save
equipmentSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Equipment', equipmentSchema);

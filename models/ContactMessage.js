const mongoose = require('mongoose');

const contactMessageSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Tên là bắt buộc'],
        trim: true
    },
    email: {
        type: String,
        trim: true,
        lowercase: true,
        default: ''
    },
    subject: {
        type: String,
        required: [true, 'Tiêu đề là bắt buộc'],
        trim: true
    },
    message: {
        type: String,
        required: [true, 'Nội dung là bắt buộc'],
        trim: true
    },
    status: {
        type: String,
        enum: ['new', 'read', 'replied', 'archived'],
        default: 'new'
    },
    adminNote: {
        type: String,
        default: ''
    },
    repliedAt: {
        type: Date
    },
    repliedBy: {
        type: String
    }
}, {
    timestamps: true
});

// Virtual for status display in Vietnamese
contactMessageSchema.virtual('statusDisplay').get(function () {
    const statusMap = {
        'new': 'Mới',
        'read': 'Đã đọc',
        'replied': 'Đã trả lời',
        'archived': 'Đã lưu trữ'
    };
    return statusMap[this.status] || this.status;
});

// Virtual for status badge class
contactMessageSchema.virtual('statusBadgeClass').get(function () {
    const badgeMap = {
        'new': 'badge-primary',
        'read': 'badge-info',
        'replied': 'badge-success',
        'archived': 'badge-secondary'
    };
    return badgeMap[this.status] || 'badge-secondary';
});

// Ensure virtuals are included when converting to JSON
contactMessageSchema.set('toJSON', { virtuals: true });
contactMessageSchema.set('toObject', { virtuals: true });

// Static method to get statistics
contactMessageSchema.statics.getStatistics = async function () {
    const total = await this.countDocuments();
    const newMessages = await this.countDocuments({ status: 'new' });
    const read = await this.countDocuments({ status: 'read' });
    const replied = await this.countDocuments({ status: 'replied' });
    const archived = await this.countDocuments({ status: 'archived' });

    return {
        total,
        newMessages,
        read,
        replied,
        archived
    };
};

const ContactMessage = mongoose.model('ContactMessage', contactMessageSchema);

module.exports = ContactMessage;

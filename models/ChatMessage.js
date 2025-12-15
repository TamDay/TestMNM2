const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema({
    sessionId: {
        type: String,
        required: true,
        index: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    userName: {
        type: String,
        default: 'Khách'
    },
    message: {
        type: String,
        required: true,
        trim: true
    },
    sender: {
        type: String,
        enum: ['user', 'bot'],
        required: true
    },
    intent: {
        type: String,
        enum: ['greeting', 'faq', 'room_search', 'booking_help', 'availability', 'pricing', 'contact', 'other'],
        default: 'other'
    },
    metadata: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Index để tìm kiếm nhanh
chatMessageSchema.index({ sessionId: 1, timestamp: 1 });
chatMessageSchema.index({ userId: 1, timestamp: -1 });

// Static method để lấy conversation theo session
chatMessageSchema.statics.getConversation = async function (sessionId) {
    return await this.find({ sessionId }).sort({ timestamp: 1 }).lean();
};

// Static method để lấy thống kê
chatMessageSchema.statics.getStatistics = async function (startDate, endDate) {
    const stats = await this.aggregate([
        {
            $match: {
                timestamp: { $gte: startDate, $lte: endDate },
                sender: 'user'
            }
        },
        {
            $group: {
                _id: '$intent',
                count: { $sum: 1 }
            }
        },
        {
            $sort: { count: -1 }
        }
    ]);

    return stats;
};

module.exports = mongoose.model('ChatMessage', chatMessageSchema);

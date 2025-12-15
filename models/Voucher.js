const mongoose = require('mongoose');

const voucherSchema = new mongoose.Schema({
    code: {
        type: String,
        required: [true, 'Mã voucher là bắt buộc'],
        unique: true,
        uppercase: true,
        trim: true
    },
    description: {
        type: String,
        required: [true, 'Mô tả là bắt buộc'],
        trim: true
    },
    discountType: {
        type: String,
        enum: ['percentage', 'fixed'],
        required: [true, 'Loại giảm giá là bắt buộc'],
        default: 'percentage'
    },
    discountValue: {
        type: Number,
        required: [true, 'Giá trị giảm là bắt buộc'],
        min: [0, 'Giá trị giảm phải >= 0']
    },
    minOrderValue: {
        type: Number,
        default: 0,
        min: [0, 'Giá trị đơn tối thiểu phải >= 0']
    },
    maxDiscount: {
        type: Number,
        default: null,
        min: [0, 'Giảm tối đa phải >= 0']
    },
    usageLimit: {
        type: Number,
        default: null,
        min: [1, 'Giới hạn sử dụng phải >= 1']
    },
    usedCount: {
        type: Number,
        default: 0,
        min: 0
    },
    validFrom: {
        type: Date,
        required: [true, 'Ngày bắt đầu là bắt buộc']
    },
    validTo: {
        type: Date,
        required: [true, 'Ngày kết thúc là bắt buộc']
    },
    isActive: {
        type: Boolean,
        default: true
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
voucherSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

// Method: Check if voucher is valid
voucherSchema.methods.isValid = function () {
    const now = new Date();
    return this.isActive &&
        now >= this.validFrom &&
        now <= this.validTo &&
        (this.usageLimit === null || this.usedCount < this.usageLimit);
};

// Method: Calculate discount amount
voucherSchema.methods.calculateDiscount = function (orderValue) {
    if (!this.isValid() || orderValue < this.minOrderValue) {
        return 0;
    }

    let discount = 0;

    if (this.discountType === 'percentage') {
        discount = orderValue * (this.discountValue / 100);
        // Apply max discount cap if set
        if (this.maxDiscount && discount > this.maxDiscount) {
            discount = this.maxDiscount;
        }
    } else {
        // Fixed amount discount
        discount = this.discountValue;
    }

    // Discount cannot exceed order value
    return Math.min(discount, orderValue);
};

// Method: Increment usage count
voucherSchema.methods.incrementUsage = async function () {
    this.usedCount += 1;
    await this.save();
};

module.exports = mongoose.model('Voucher', voucherSchema);

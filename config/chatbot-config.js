// Cấu hình chatbot
const chatbotConfig = {
    // FAQ Database
    faqs: {
        'phản ánh vệ sinh': {
            keywords: ['phản ánh', 'vệ sinh', 'bẩn', 'dơ'],
            response: '🧹 Vệ sinh: hãy mô tả phòng/khu vực và thời điểm gặp vấn đề. Bạn có thể gửi phản ánh nhanh tại /contact và chọn chủ đề "Vệ sinh".'
        },
        'phản ánh thiết bị': {
            keywords: ['thiết bị', 'hỏng', 'không chạy', 'máy chiếu', 'âm thanh'],
            response: '🔧 Thiết bị: nêu rõ thiết bị, phòng và lỗi gặp phải. Gửi phản ánh tại /contact, chọn chủ đề "Thiết bị" để kỹ thuật hỗ trợ nhanh.'
        },
        'phản ánh tác phong': {
            keywords: ['tác phong', 'thái độ', 'nhân viên', 'phục vụ'],
            response: '🙋 Tác phong phục vụ: cho biết thời gian, phòng và mô tả sự cố. Gửi phản ánh tại /contact với chủ đề "Tác phong".'
        },
        'giờ mở cửa': {
            keywords: ['giờ', 'mở cửa', 'hoạt động', 'làm việc', 'thời gian'],
            response: '🕐 Chúng tôi phục vụ từ **8:00 - 22:00** hàng ngày, kể cả cuối tuần và ngày lễ. Bạn có thể đặt phòng bất kỳ lúc nào trong khung giờ này!'
        },
        'giá phòng': {
            keywords: ['giá', 'phí', 'chi phí', 'tiền', 'bao nhiêu', 'cost'],
            response: '💰 Giá phòng của chúng tôi:\n• Phòng họp nhỏ (5-10 người): **100,000 - 150,000 VNĐ/giờ**\n• Phòng họp vừa (10-20 người): **200,000 - 300,000 VNĐ/giờ**\n• Phòng hội nghị (20-50 người): **400,000 - 500,000 VNĐ/giờ**\n\nBạn cần phòng cho bao nhiêu người?'
        },
        'địa chỉ': {
            keywords: ['địa chỉ', 'ở đâu', 'vị trí', 'location', 'chỗ'],
            response: '📍 Địa chỉ của chúng tôi:\n**Tòa nhà Meeting Room Center**\n123 Đường ABC, Quận 1, TP.HCM\n\n📞 Hotline: **0123-456-789**\n📧 Email: **info@meetingroom.vn**'
        },
        'đặt phòng': {
            keywords: ['đặt', 'booking', 'thuê', 'book', 'đặt phòng'],
            response: '📝 Đặt phòng rất đơn giản:\n\n1️⃣ **Chọn phòng** phù hợp với nhu cầu\n2️⃣ **Chọn thời gian** bắt đầu và kết thúc\n3️⃣ **Điền thông tin** liên hệ\n4️⃣ **Xác nhận** và hoàn tất\n\nBạn muốn tôi giúp tìm phòng phù hợp không?'
        },
        'tiện nghi': {
            keywords: ['tiện nghi', 'thiết bị', 'trang bị', 'amenities', 'facilities'],
            response: '✨ Tiện nghi phòng họp:\n• 📽️ Máy chiếu & màn hình lớn\n• 💻 Bảng Flipchart\n• 🎤 Micro & loa\n• 🌐 WiFi tốc độ cao\n• ☕ Nước uống miễn phí\n• ❄️ Điều hòa nhiệt độ\n• 🪑 Bàn ghế hiện đại\n\nBạn cần thiết bị đặc biệt nào không?'
        },
        'hủy phòng': {
            keywords: ['hủy', 'cancel', 'hoàn tiền', 'refund'],
            response: '🔄 Chính sách hủy phòng:\n• Hủy **trước 24h**: Hoàn 100% tiền cọc\n• Hủy **12-24h trước**: Hoàn 50% tiền cọc\n• Hủy **dưới 12h**: Không hoàn tiền\n\nĐể hủy phòng, vui lòng liên hệ hotline: **0123-456-789**'
        },
        'thanh toán': {
            keywords: ['thanh toán', 'payment', 'trả tiền', 'pay'],
            response: '💳 Phương thức thanh toán:\n• 💵 Tiền mặt tại quầy\n• 🏦 Chuyển khoản ngân hàng\n• 📱 VNPay / MoMo / ZaloPay\n• 💳 Thẻ tín dụng/ghi nợ\n\nĐặt cọc 30% khi booking, thanh toán còn lại khi sử dụng.'
        }
    },

    // Intent patterns
    intents: {
        greeting: {
            keywords: ['xin chào', 'hello', 'hi', 'chào', 'hey'],
            responses: [
                'Xin chào! 👋 Tôi là trợ lý ảo của Meeting Room. Tôi có thể giúp gì cho bạn?',
                'Chào bạn! 😊 Bạn cần hỗ trợ gì về phòng họp không?',
                'Hi! 🎉 Tôi sẵn sàng giúp bạn tìm phòng họp phù hợp!'
            ]
        },
        thanks: {
            keywords: ['cảm ơn', 'thank', 'cám ơn', 'thanks'],
            responses: [
                'Rất vui được giúp bạn! 😊 Còn gì khác tôi có thể hỗ trợ không?',
                'Không có gì! 🌟 Bạn cần thêm thông tin gì nữa không?',
                'Luôn sẵn lòng! 💙 Chúc bạn có buổi họp hiệu quả!'
            ]
        },
        goodbye: {
            keywords: ['tạm biệt', 'bye', 'goodbye', 'hẹn gặp lại'],
            responses: [
                'Tạm biệt! 👋 Chúc bạn một ngày tốt lành!',
                'Hẹn gặp lại! 😊 Liên hệ chúng tôi bất cứ lúc nào!',
                'Bye bye! 🌟 Rất vui được hỗ trợ bạn!'
            ]
        },
        complaint: {
            keywords: ['phản ánh', 'khiếu nại', 'phàn nàn', 'lỗi', 'sự cố'],
            responses: [
                'Mình rất tiếc về trải nghiệm của bạn. Bạn có thể chọn chủ đề (Tác phong, Vệ sinh, Thiết bị, Dịch vụ) và gửi tại trang phản ánh /contact. Bạn muốn mình mở trang phản ánh ngay không?',
                'Để xử lý nhanh, vui lòng cho biết chủ đề (Tác phong/Vệ sinh/Thiết bị/Dịch vụ) và phòng liên quan. Mình có thể dẫn bạn tới form phản ánh /contact.'
            ]
        }
    },

    // Quick replies
    quickReplies: {
        initial: [
            { text: '🏢 Xem phòng họp', action: 'view_rooms' },
            { text: '💰 Bảng giá', action: 'pricing' },
            { text: '📝 Hướng dẫn đặt phòng', action: 'booking_guide' },
            { text: '📞 Liên hệ', action: 'contact' },
            { text: '⚠️ Gửi phản ánh', action: 'contact_form' }
        ],
        roomSearch: [
            { text: '👥 5-10 người', action: 'search_small' },
            { text: '👥 10-20 người', action: 'search_medium' },
            { text: '👥 20-50 người', action: 'search_large' },
            { text: '🔍 Tìm kiếm khác', action: 'custom_search' }
        ],
        afterResponse: [
            { text: '✅ Đặt phòng ngay', action: 'book_now' },
            { text: '❓ Hỏi thêm', action: 'ask_more' },
            { text: '💬 Nói chuyện với nhân viên', action: 'talk_to_admin' }
        ]
    },

    // Settings
    settings: {
        typingDelay: 800, // ms
        maxMessageLength: 500,
        sessionTimeout: 30 * 60 * 1000, // 30 minutes
        welcomeMessage: 'Xin chào! 👋 Tôi là trợ lý ảo của Meeting Room. Tôi có thể giúp bạn:\n\n• Tìm phòng họp phù hợp\n• Kiểm tra giá và tình trạng phòng\n• Hướng dẫn đặt phòng\n• Trả lời câu hỏi thường gặp\n• Gửi phản ánh nhanh (Tác phong, Vệ sinh, Thiết bị, Dịch vụ)\n\nBạn cần hỗ trợ gì?',
        fallbackMessage: '🤔 Tôi chưa rõ câu hỏi của bạn. Bạn có thể:\n\n• Hỏi về giá phòng, giờ mở cửa, địa chỉ\n• Nhờ tìm phòng theo số người\n• Gửi phản ánh (Tác phong/Vệ sinh/Thiết bị/Dịch vụ) tại /contact\n• Hoặc nói chuyện với nhân viên hỗ trợ\n\nBạn muốn làm gì?'
    }
};

module.exports = chatbotConfig;

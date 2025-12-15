// Script để cập nhật amenities cho các phòng trong database
const mongoose = require('mongoose');
const Room = require('./models/Room');

// Kết nối MongoDB
// --- PHẦN QUAN TRỌNG: CẤU HÌNH KẾT NỐI DATABASE ---
// Ưu tiên lấy link từ biến môi trường MONGO_URI (trên Render)
// Nếu không có (chạy máy nhà) thì dùng localhost
const dbUrl = process.env.MONGO_URI || 'mongodb://localhost:27017/meetingroom';

mongoose.connect(dbUrl)
  .then(() => {
    console.log('✅ MongoDB Connected!');
    // Log ra để biết đang kết nối vào đâu (Local hay Atlas)
    console.log(`Connected to: ${dbUrl.includes('localhost') ? 'Localhost' : 'MongoDB Atlas (Cloud)'}`);
  })
  .catch(err => {
    console.error("❌ Error connecting to mongodb:", err);
  });
// --------------------------------------------------

// Danh sách amenities mẫu theo loại phòng
const amenitiesByType = {
    'Phòng VIP': [
        'Wifi tốc độ cao',
        'Projector 4K',
        'Bảng trắng thông minh',
        'Smart TV 75"',
        'Video Conference',
        'Coffee & Tea',
        'Điều hòa 2 chiều',
        'Cách âm chuyên nghiệp',
        'Ghế massage'
    ],
    'Phòng hội nghị': [
        'Wifi',
        'Projector',
        'Bảng trắng',
        'Smart TV',
        'Video Conference',
        'Coffee',
        'Điều hòa',
        'Cách âm',
        'Micro không dây'
    ],
    'Phòng họp vừa': [
        'Wifi',
        'Projector',
        'Bảng trắng',
        'Smart TV',
        'Điều hòa',
        'Cách âm'
    ],
    'Phòng họp nhỏ': [
        'Wifi',
        'Bảng trắng',
        'TV',
        'Điều hòa'
    ],
    'Phòng đào tạo': [
        'Wifi',
        'Projector',
        'Bảng trắng',
        'Smart TV',
        'Điều hòa',
        'Micro',
        'Loa'
    ],
    'Phòng sáng tạo': [
        'Wifi',
        'Bảng trắng',
        'Smart TV',
        'Điều hòa',
        'Ghế bean bag',
        'Coffee'
    ]
};

async function updateRoomAmenities() {
    try {
        console.log('🔄 Bắt đầu cập nhật amenities cho các phòng...\n');

        // Lấy tất cả các phòng
        const rooms = await Room.find({});
        console.log(`📊 Tìm thấy ${rooms.length} phòng trong database\n`);

        let updatedCount = 0;
        let skippedCount = 0;

        for (const room of rooms) {
            // Nếu phòng đã có amenities, bỏ qua
            if (room.amenities && room.amenities.length > 0) {
                console.log(`⏭️  Bỏ qua "${room.name}" - đã có ${room.amenities.length} amenities`);
                skippedCount++;
                continue;
            }

            // Lấy amenities dựa trên loại phòng
            const amenities = amenitiesByType[room.type] || amenitiesByType['Phòng họp vừa'];

            // Cập nhật amenities
            room.amenities = amenities;
            await room.save();

            console.log(`✅ Cập nhật "${room.name}" (${room.type}) - ${amenities.length} amenities`);
            updatedCount++;
        }

        console.log('\n' + '='.repeat(60));
        console.log(`✨ Hoàn thành!`);
        console.log(`   - Đã cập nhật: ${updatedCount} phòng`);
        console.log(`   - Đã bỏ qua: ${skippedCount} phòng`);
        console.log('='.repeat(60));

        process.exit(0);
    } catch (error) {
        console.error('❌ Lỗi:', error);
        process.exit(1);
    }
}

// Chạy script
updateRoomAmenities();

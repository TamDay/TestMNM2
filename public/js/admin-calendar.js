// Admin Calendar JavaScript
document.addEventListener('DOMContentLoaded', function () {
    const calendarEl = document.getElementById('calendar');

    if (!calendarEl) {
        console.error('Calendar element not found');
        return;
    }

    // Get bookings and rooms data from server-rendered script
    const bookings = window.calendarBookings || [];
    const rooms = window.calendarRooms || [];

    // Transform bookings to FullCalendar events format
    const events = bookings.map(booking => {
        const statusClass = `fc-event-${booking.status}`;

        return {
            id: booking._id,
            title: `${booking.roomName} - ${booking.userName}`,
            start: booking.startTime,
            end: booking.endTime,
            className: statusClass,
            extendedProps: {
                bookingId: booking._id,
                userName: booking.userName,
                userEmail: booking.userEmail,
                roomName: booking.roomName,
                numberOfPeople: booking.numberOfPeople,
                status: booking.status,
                notes: booking.notes
            }
        };
    });

    // Get current view from URL parameter or default to week
    const urlParams = new URLSearchParams(window.location.search);
    const currentView = urlParams.get('view') || 'timeGridWeek';

    // Initialize FullCalendar
    const calendar = new FullCalendar.Calendar(calendarEl, {
        initialView: currentView,
        locale: 'vi',
        headerToolbar: {
            left: 'prev,next today',
            center: 'title',
            right: ''
        },
        buttonText: {
            today: 'Hôm nay',
            month: 'Tháng',
            week: 'Tuần',
            day: 'Ngày'
        },
        slotMinTime: '07:00:00',
        slotMaxTime: '22:00:00',
        allDaySlot: false,
        height: 'auto',
        events: events,
        eventClick: function (info) {
            // Navigate to booking detail page
            const bookingId = info.event.extendedProps.bookingId;
            window.location.href = `/admin/bookings/${bookingId}`;
        },
        eventDrop: function (info) {
            // Show reschedule modal when event is dragged
            showRescheduleModal(info.event);
        },
        eventResize: function (info) {
            // Show reschedule modal when event is resized
            showRescheduleModal(info.event);
        },
        editable: true,
        eventStartEditable: true,
        eventDurationEditable: true
    });

    calendar.render();

    // Function to show reschedule modal
    function showRescheduleModal(event) {
        const bookingId = event.extendedProps.bookingId;
        const newStart = event.start;
        const newEnd = event.end;

        // Format dates for datetime-local input
        const formatDateForInput = (date) => {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            return `${year}-${month}-${day}T${hours}:${minutes}`;
        };

        // Set form action and values
        const rescheduleForm = document.getElementById('rescheduleForm');
        rescheduleForm.action = `/admin/calendar/booking/${bookingId}/update`;

        document.getElementById('newStartTime').value = formatDateForInput(newStart);
        document.getElementById('newEndTime').value = formatDateForInput(newEnd);

        // Show modal
        $('#rescheduleModal').modal('show');

        // Revert event if modal is cancelled
        $('#rescheduleModal').on('hidden.bs.modal', function (e) {
            // This will be called when modal is closed
            // If form wasn't submitted, revert the event
            if (!rescheduleForm.submitted) {
                event.revert();
            }
        });

        // Mark form as submitted when submitted
        rescheduleForm.onsubmit = function () {
            rescheduleForm.submitted = true;
        };
    }

    // Set default datetime for quick booking modal to current time
    const now = new Date();
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);

    const formatDateForInput = (date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    };

    // Set default values when modal opens
    $('#quickBookingModal').on('show.bs.modal', function (e) {
        if (!document.getElementById('bookingStartTime').value) {
            document.getElementById('bookingStartTime').value = formatDateForInput(now);
        }
        if (!document.getElementById('bookingEndTime').value) {
            document.getElementById('bookingEndTime').value = formatDateForInput(oneHourLater);
        }
    });
});

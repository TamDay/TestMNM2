(function ($) {
    "use strict";

    // Spinner
    var spinner = function () {
        setTimeout(function () {
            if ($('#spinner').length > 0) {
                $('#spinner').removeClass('show');
            }
        }, 1);
    };
    spinner();


    // Date time picker configuration
    $(function () {
        // Booking form datetime pickers (#date3, #date4)
        $('#date3').datetimepicker({
            format: 'DD/MM/YYYY HH:mm',
            locale: 'vi',
            sideBySide: true,
            stepping: 30, // 30-minute intervals
            minDate: moment(),
            icons: {
                time: 'fa fa-clock',
                date: 'fa fa-calendar',
                up: 'fa fa-arrow-up',
                down: 'fa fa-arrow-down',
                previous: 'fa fa-chevron-left',
                next: 'fa fa-chevron-right',
                today: 'fa fa-calendar-check',
                clear: 'fa fa-trash',
                close: 'fa fa-times'
            }
        });

        $('#date4').datetimepicker({
            format: 'DD/MM/YYYY HH:mm',
            locale: 'vi',
            sideBySide: true,
            stepping: 30,
            minDate: moment(),
            useCurrent: false,
            icons: {
                time: 'fa fa-clock',
                date: 'fa fa-calendar',
                up: 'fa fa-arrow-up',
                down: 'fa fa-arrow-down',
                previous: 'fa fa-chevron-left',
                next: 'fa fa-chevron-right',
                today: 'fa fa-calendar-check',
                clear: 'fa fa-trash',
                close: 'fa fa-times'
            }
        });

        // Link start and end time pickers
        $('#date3').on('change.datetimepicker', function (e) {
            $('#date4').datetimepicker('minDate', e.date);
        });

        $('#date4').on('change.datetimepicker', function (e) {
            $('#date3').datetimepicker('maxDate', e.date);
        });

        // Home page search datetime pickers (#date1, #date2)
        $('#date1').datetimepicker({
            format: 'DD/MM/YYYY HH:mm',
            locale: 'vi',
            sideBySide: true,
            stepping: 30,
            minDate: moment(),
            icons: {
                time: 'fa fa-clock',
                date: 'fa fa-calendar',
                up: 'fa fa-arrow-up',
                down: 'fa fa-arrow-down',
                previous: 'fa fa-chevron-left',
                next: 'fa fa-chevron-right',
                today: 'fa fa-calendar-check',
                clear: 'fa fa-trash',
                close: 'fa fa-times'
            }
        });

        $('#date2').datetimepicker({
            format: 'DD/MM/YYYY HH:mm',
            locale: 'vi',
            sideBySide: true,
            stepping: 30,
            minDate: moment(),
            useCurrent: false,
            icons: {
                time: 'fa fa-clock',
                date: 'fa fa-calendar',
                up: 'fa fa-arrow-up',
                down: 'fa fa-arrow-down',
                previous: 'fa fa-chevron-left',
                next: 'fa fa-chevron-right',
                today: 'fa fa-calendar-check',
                clear: 'fa fa-trash',
                close: 'fa fa-times'
            }
        });

        // Link home page pickers
        $('#date1').on('change.datetimepicker', function (e) {
            $('#date2').datetimepicker('minDate', e.date);
        });

        $('#date2').on('change.datetimepicker', function (e) {
            $('#date1').datetimepicker('maxDate', e.date);
        });
    });


    // Initiate the wowjs
    new WOW().init();


    // Dropdown on mouse hover
    const $dropdown = $(".dropdown");
    const $dropdownToggle = $(".dropdown-toggle");
    const $dropdownMenu = $(".dropdown-menu");
    const showClass = "show";

    $(window).on("load resize", function () {
        if (this.matchMedia("(min-width: 992px)").matches) {
            $dropdown.hover(
                function () {
                    const $this = $(this);
                    $this.addClass(showClass);
                    $this.find($dropdownToggle).attr("aria-expanded", "true");
                    $this.find($dropdownMenu).addClass(showClass);
                },
                function () {
                    const $this = $(this);
                    $this.removeClass(showClass);
                    $this.find($dropdownToggle).attr("aria-expanded", "false");
                    $this.find($dropdownMenu).removeClass(showClass);
                }
            );
        } else {
            $dropdown.off("mouseenter mouseleave");
        }
    });


    // Back to top button
    $(window).scroll(function () {
        if ($(this).scrollTop() > 300) {
            $('.back-to-top').fadeIn('slow');
        } else {
            $('.back-to-top').fadeOut('slow');
        }
    });
    $('.back-to-top').click(function () {
        $('html, body').animate({ scrollTop: 0 }, 1500, 'easeInOutExpo');
        return false;
    });


    // Facts counter
    $('[data-toggle="counter-up"]').counterUp({
        delay: 10,
        time: 2000
    });


    // Modal Video
    $(document).ready(function () {
        var $videoSrc;
        $('.btn-play').click(function () {
            $videoSrc = $(this).data("src");
        });
        console.log($videoSrc);

        $('#videoModal').on('shown.bs.modal', function (e) {
            $("#video").attr('src', $videoSrc + "?autoplay=1&amp;modestbranding=1&amp;showinfo=0");
        })

        $('#videoModal').on('hide.bs.modal', function (e) {
            $("#video").attr('src', $videoSrc);
        })
    });


    // Testimonials carousel
    $(".testimonial-carousel").owlCarousel({
        autoplay: true,
        smartSpeed: 1000,
        margin: 25,
        dots: false,
        loop: true,
        nav: true,
        navText: [
            '<i class="bi bi-arrow-left"></i>',
            '<i class="bi bi-arrow-right"></i>'
        ],
        responsive: {
            0: {
                items: 1
            },
            768: {
                items: 2
            }
        }
    });

    // Search booking & filter rooms (frontend demo)
    $(document).ready(function () {
        $('#booking-search-btn').on('click', function () {
            var start = $('#date1 input').val();
            var end = $('#date2 input').val();
            var people = $('#booking-people').val();
            var equipments = [];
            $('#booking-equipment-group input[type="checkbox"]:checked').each(function () {
                equipments.push($(this).val());
            });

            // Kiểm tra thời gian cơ bản
            if (start && end) {
                var startTime = Date.parse(start);
                var endTime = Date.parse(end);
                if (!isNaN(startTime) && !isNaN(endTime) && startTime >= endTime) {
                    alert('Thời gian bắt đầu phải trước thời gian kết thúc.');
                    return;
                }
            }

            // Tạo query string để hiển thị kết quả trên trang /room
            var params = new URLSearchParams();
            if (start) params.set('start', start);
            if (end) params.set('end', end);
            if (people) params.set('people', people);
            if (equipments.length > 0) params.set('equip', equipments.join(','));

            window.location.href = '/room' + (params.toString() ? ('?' + params.toString()) : '');
        });

        // Áp dụng lọc trên trang /room
        if (window.location.pathname === '/room') {
            var urlParams = new URLSearchParams(window.location.search);
            var peopleNeed = parseInt(urlParams.get('people') || '0', 10);
            var equipParam = urlParams.get('equip') || '';
            var selectedEquip = equipParam ? equipParam.split(',') : [];

            var $rooms = $('#room-list .col-lg-4, #room-list .col-md-6');
            var anyVisible = false;

            $rooms.each(function () {
                var $col = $(this);
                var $item = $col.find('.room-item').first();
                var capacity = parseInt($item.data('capacity') || '0', 10);
                var equipmentStr = ($item.data('equipment') || '').toString();

                var okPeople = !peopleNeed || capacity >= peopleNeed;
                var okEquip = true;

                if (selectedEquip.length > 0) {
                    okEquip = selectedEquip.every(function (e) {
                        return equipmentStr.indexOf(e) !== -1;
                    });
                }

                if (okPeople && okEquip) {
                    $col.show();
                    anyVisible = true;
                } else {
                    $col.hide();
                }
            });

            if (!anyVisible) {
                if ($('#no-room-message').length === 0) {
                    $('#room-list').after(
                        '<div id="no-room-message" class="mt-4 alert alert-warning text-center">' +
                        'Không tìm thấy phòng họp phù hợp với tiêu chí tìm kiếm.' +
                        '</div>'
                    );
                }
            }
        }
    });

})(jQuery);


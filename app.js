var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
const { engine } = require('express-handlebars');
const connectDB = require('./config/database');

// Kết nối MongoDB
connectDB();

var app = express();

var indexRouter = require('./routes/index');
var usersRouter = require('./routes/users');
var adminRouter = require('./routes/admin');


const hbs = engine({
    extname: '.hbs',
    defaultLayout: 'layouts',
    partialsDir: path.join(__dirname, 'views', 'partials'),
    layoutsDir: path.join(__dirname, 'views', 'layouts'),
    helpers: {
        isEqual: function (a, b) {
            return a === b;
        },
        eq: function (a, b) {
            return a === b;
        },
        add: function (a, b) {
            return a + b;
        },
        subtract: function (a, b) {
            return a - b;
        },
        gt: function (a, b) {
            return a > b;
        },
        includes: function (array, value) {
            if (!array || !Array.isArray(array)) return false;
            return array.includes(value);
        },
        formatDate: function (date) {
            if (!date) return 'N/A';
            const d = new Date(date);
            return d.toLocaleDateString('vi-VN') + ' ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        },
        json: function (context) {
            return JSON.stringify(context);
        },
        isActive: function (path, options) {
            const currentPath = options.data.root.currentPath || '';
            // Exact match for home page
            if (path === '/' && currentPath === '/') return true;
            // For other pages, check if current path starts with the menu path
            if (path !== '/' && currentPath.startsWith(path)) return true;
            // Check for dropdown items (booking, team, testimonial)
            const dropdownPaths = ['/booking', '/team', '/testimonial'];
            if (path === '/pages' && dropdownPaths.some(p => currentPath.startsWith(p))) return true;
            return false;
        }
    }
});

app.engine('hbs', hbs);

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'hbs');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Middleware để truyền thông tin user và currentPath vào tất cả các view
app.use(function (req, res, next) {
    res.locals.userName = req.cookies.userName || null;
    res.locals.userEmail = req.cookies.userEmail || null;
    res.locals.userRole = req.cookies.userRole || null;
    res.locals.currentPath = req.path;
    // Truyền chatbotConfig cho frontend (chỉ cho home layout)
    if (req.path.startsWith('/admin')) {
        res.locals.chatbotConfig = null;
    } else {
        const chatbotConfig = require('./config/chatbot-config');
        res.locals.chatbotConfig = chatbotConfig;
    }
    next();
});

app.use('/', indexRouter);
app.use('/users', usersRouter);
app.use('/admin', adminRouter);


app.use(function (req, res, next) {
    next(createError(404));
});

app.use(function (err, req, res, next) {
    res.locals.message = err.message;
    res.locals.error = req.app.get('env') === 'development' ? err : {};

    res.status(err.status || 500);
    res.render('error');
});

module.exports = app;
require('dotenv').config(); // Load env variables

var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
var passport = require('passport');
var hbs = require('hbs');

const config = require('./config');

require('./app_api/models/db'); // DB Config
require('./app_api/config/passport'); // Passport Config

// Server-rendered routes (app_server) provide a cleaner separation from API routes (app_api)
var indexRouter = require('./app_server/routes/index');
var travelRouter = require('./app_server/routes/travel');

// API routes
var apiRouter = require('./app_api/routes/index');

var app = express();

// view engine setup (use app_server views)
app.set('views', path.join(__dirname, 'app_server', 'views'));
app.set('view engine', 'hbs');

// Register Handlebars partials (header/footer)
hbs.registerPartials(path.join(__dirname, 'app_server', 'views', 'partials'));


app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));
app.use(passport.initialize());

// Enable CORS for API routes (portability via env config)
app.use(function(req, res, next) {
  res.header('Access-Control-Allow-Origin', config.clientOrigin);
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
  next();
});

// wire-up routes to controllers
app.use('/', indexRouter);
app.use('/travel', travelRouter);
app.use('/api', apiRouter);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;

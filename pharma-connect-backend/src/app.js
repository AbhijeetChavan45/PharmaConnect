const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const hpp = require('hpp');
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yamljs');

const authRoutes = require('./routes/authRoutes');
const medicineRoutes = require('./routes/medicineRoutes');
const reservationRoutes = require('./routes/reservationRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const sanitizer = require('./middlewares/sanitizer');

const app = express();

let swaggerDocument;
try {
  swaggerDocument = YAML.load('./swagger.yaml');
} catch (e) {
  console.log('Swagger document not found, skipping UI setup.');
}

// 1. Basic Security & Logging
app.use(helmet()); 
app.use(cors());
app.use(morgan('dev'));

// 2. Rate Limiting
const limiter = rateLimit({
  windowMs: 10 * 60 * 1000, 
  max: 100, 
  message: 'Too many requests from this IP, please try again after 10 minutes'
});
app.use('/api', limiter);

// 3. Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser()); 

// 4. Custom Sanitization (Express 5 Compatible)
app.use(sanitizer);
app.use(hpp()); 

// 5. Routes
app.use('/api/auth', authRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Health Check (Moved to /api/health)
app.get('/api/health', (req, res) => {
  res.status(200).json({ success: true, status: 'UP', timestamp: new Date() });
});

// Swagger UI
if (swaggerDocument) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));
}

app.get('/', (req, res) => {
  res.json({ message: 'Welcome to PharmaConnect API - Enhanced Security Version' });
});

module.exports = app;

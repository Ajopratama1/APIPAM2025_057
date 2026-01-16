const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// Logging Middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'API Gateway', timestamp: new Date().toISOString() });
});

// Auth Routes - Proxy to Auth Service
app.post('/api/auth/register', async (req, res) => {
  try {
    const response = await axios.post(`${process.env.AUTH_SERVICE_URL}/register`, req.body);
    res.status(response.status).json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { error: 'Auth service unavailable' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const response = await axios.post(`${process.env.AUTH_SERVICE_URL}/login`, req.body);
    res.status(response.status).json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { error: 'Auth service unavailable' });
  }
});

// Middleware untuk verify token
const verifyToken = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const response = await axios.post(`${process.env.AUTH_SERVICE_URL}/verify-token`, { token });
    req.user = response.data.user;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// Calculation Routes - Proxy to Calculation Service
app.post('/api/calculate', verifyToken, async (req, res) => {
  try {
    const response = await axios.post(`${process.env.CALCULATION_SERVICE_URL}/calculate`, req.body);
    res.status(response.status).json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { error: 'Calculation service unavailable' });
  }
});

// History Routes - Proxy to History Service
app.get('/api/history', verifyToken, async (req, res) => {
  try {
    const response = await axios.get(`${process.env.HISTORY_SERVICE_URL}/history/${req.user.id_pengguna}`);
    res.status(response.status).json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { error: 'History service unavailable' });
  }
});

app.post('/api/history', verifyToken, async (req, res) => {
  try {
    const payload = { ...req.body, id_pengguna: req.user.id_pengguna };
    const response = await axios.post(`${process.env.HISTORY_SERVICE_URL}/history`, payload);
    res.status(response.status).json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { error: 'History service unavailable' });
  }
});

app.put('/api/history/:id', verifyToken, async (req, res) => {
  try {
    const payload = { ...req.body, id_pengguna: req.user.id_pengguna };
    const response = await axios.put(`${process.env.HISTORY_SERVICE_URL}/history/${req.params.id}`, payload);
    res.status(response.status).json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { error: 'History service unavailable' });
  }
});

app.delete('/api/history/:id', verifyToken, async (req, res) => {
  try {
    const response = await axios.delete(`${process.env.HISTORY_SERVICE_URL}/history/${req.params.id}`, {
      data: { id_pengguna: req.user.id_pengguna }
    });
    res.status(response.status).json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { error: 'History service unavailable' });
  }
});

app.get('/api/investment-types', verifyToken, async (req, res) => {
  try {
    const response = await axios.get(`${process.env.HISTORY_SERVICE_URL}/investment-types`);
    res.status(response.status).json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { error: 'History service unavailable' });
  }
});

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 API Gateway running on port ${PORT}`);
  console.log(`   - Localhost: http://localhost:${PORT}`);
  console.log(`   - Emulator:  http://10.0.2.2:${PORT}`);
});
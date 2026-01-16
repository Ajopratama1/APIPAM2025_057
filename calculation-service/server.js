const express = require('express');
const Joi = require('joi');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3002;

app.use(express.json());

// Validation Schema
const calculateSchema = Joi.object({
  modal_awal_p: Joi.number().positive().required(),
  bunga_r: Joi.number().positive().max(1).required(), // 0 < r <= 1 (dalam desimal, misal 0.05 = 5%)
  waktu_t: Joi.number().integer().positive().required()
});

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'Calculation Service' });
});

// Calculate Compound Interest
// Formula: A = P(1 + r)^t
app.post('/calculate', (req, res) => {
  try {
    // Validate input
    const { error, value } = calculateSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { modal_awal_p, bunga_r, waktu_t } = value;

    // Calculate compound interest
    const saldo_akhir_a = modal_awal_p * Math.pow(1 + bunga_r, waktu_t);
    const total_bunga = saldo_akhir_a - modal_awal_p;

    // Format hasil
    const result = {
      modal_awal_p: parseFloat(modal_awal_p.toFixed(2)),
      bunga_r: parseFloat(bunga_r.toFixed(4)),
      waktu_t: waktu_t,
      saldo_akhir_a: parseFloat(saldo_akhir_a.toFixed(2)),
      total_bunga: parseFloat(total_bunga.toFixed(2)),
      formula: `A = P(1 + r)^t = ${modal_awal_p}(1 + ${bunga_r})^${waktu_t}`,
      timestamp: new Date().toISOString()
    };

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Calculation error:', error);
    res.status(500).json({ error: 'Calculation failed' });
  }
});

// Format currency helper endpoint
app.post('/format-currency', (req, res) => {
  try {
    const { amount, currency = 'IDR' } = req.body;

    if (typeof amount !== 'number') {
      return res.status(400).json({ error: 'Amount must be a number' });
    }

    const formatted = new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: currency
    }).format(amount);

    res.json({ formatted });
  } catch (error) {
    res.status(500).json({ error: 'Formatting failed' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🧮 Calculation Service running on port ${PORT}`);
});
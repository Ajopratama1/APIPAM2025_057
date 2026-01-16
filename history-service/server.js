const express = require('express');
const mysql = require('mysql2/promise');
const Joi = require('joi');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3003;

app.use(express.json());

// Database Connection Pool
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3309,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Validation Schemas
const historySchema = Joi.object({
  id_pengguna: Joi.number().integer().positive().required(),
  id_tipe: Joi.number().integer().positive().required(),
  keterangan: Joi.string().max(100).allow('', null),
  modal_awal_p: Joi.number().positive().required(),
  bunga_r: Joi.number().positive().required(),
  waktu_t: Joi.number().integer().positive().required(),
  saldo_akhir_a: Joi.number().positive().required()
});

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'History Service' });
});

// CREATE - Save history
app.post('/history', async (req, res) => {
  try {
    const { error, value } = historySchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { id_pengguna, id_tipe, keterangan, modal_awal_p, bunga_r, waktu_t, saldo_akhir_a } = value;

    const [result] = await pool.query(
      `INSERT INTO Riwayat_Investasi 
       (id_pengguna, id_tipe, keterangan, modal_awal_p, bunga_r, waktu_t, saldo_akhir_a) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id_pengguna, id_tipe, keterangan, modal_awal_p, bunga_r, waktu_t, saldo_akhir_a]
    );

    res.status(201).json({
      message: 'History saved successfully',
      id_riwayat: result.insertId
    });
  } catch (error) {
    console.error('Create history error:', error);
    res.status(500).json({ error: 'Failed to save history' });
  }
});

// READ - Get user history with JOIN (2 tabel minimum)
app.get('/history/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const [rows] = await pool.query(
      `SELECT 
        r.id_riwayat,
        r.keterangan,
        r.modal_awal_p,
        r.bunga_r,
        r.waktu_t,
        r.saldo_akhir_a,
        r.tgl_simpan,
        t.id_tipe,
        t.nama_tipe,
        t.deskripsi as tipe_deskripsi,
        p.username,
        p.nama_pengguna
      FROM Riwayat_Investasi r
      INNER JOIN Tipe_Investasi t ON r.id_tipe = t.id_tipe
      INNER JOIN Pengguna p ON r.id_pengguna = p.id_pengguna
      WHERE r.id_pengguna = ?
      ORDER BY r.tgl_simpan DESC`,
      [userId]
    );

    res.json({
      success: true,
      count: rows.length,
      data: rows
    });
  } catch (error) {
    console.error('Read history error:', error);
    res.status(500).json({ error: 'Failed to retrieve history' });
  }
});

// UPDATE - Update history
app.put('/history/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { error, value } = historySchema.validate(req.body);
    
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const { id_pengguna, id_tipe, keterangan, modal_awal_p, bunga_r, waktu_t, saldo_akhir_a } = value;

    // Verify ownership
    const [existing] = await pool.query(
      'SELECT id_pengguna FROM Riwayat_Investasi WHERE id_riwayat = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ error: 'History not found' });
    }

    if (existing[0].id_pengguna !== id_pengguna) {
      return res.status(403).json({ error: 'Unauthorized to update this history' });
    }

    const [result] = await pool.query(
      `UPDATE Riwayat_Investasi 
       SET id_tipe = ?, keterangan = ?, modal_awal_p = ?, bunga_r = ?, waktu_t = ?, saldo_akhir_a = ?
       WHERE id_riwayat = ?`,
      [id_tipe, keterangan, modal_awal_p, bunga_r, waktu_t, saldo_akhir_a, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'History not found' });
    }

    res.json({ message: 'History updated successfully' });
  } catch (error) {
    console.error('Update history error:', error);
    res.status(500).json({ error: 'Failed to update history' });
  }
});

// DELETE - Delete history
app.delete('/history/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { id_pengguna } = req.body;

    if (!id_pengguna) {
      return res.status(400).json({ error: 'id_pengguna required' });
    }

    // Verify ownership
    const [existing] = await pool.query(
      'SELECT id_pengguna FROM Riwayat_Investasi WHERE id_riwayat = ?',
      [id]
    );

    if (existing.length === 0) {
      return res.status(404).json({ error: 'History not found' });
    }

    if (existing[0].id_pengguna !== id_pengguna) {
      return res.status(403).json({ error: 'Unauthorized to delete this history' });
    }

    const [result] = await pool.query('DELETE FROM Riwayat_Investasi WHERE id_riwayat = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'History not found' });
    }

    res.json({ message: 'History deleted successfully' });
  } catch (error) {
    console.error('Delete history error:', error);
    res.status(500).json({ error: 'Failed to delete history' });
  }
});

// GET Investment Types
app.get('/investment-types', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM Tipe_Investasi ORDER BY nama_tipe');
    
    res.json({
      success: true,
      count: rows.length,
      data: rows
    });
  } catch (error) {
    console.error('Get investment types error:', error);
    res.status(500).json({ error: 'Failed to retrieve investment types' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`📚 History Service running on port ${PORT}`);
});

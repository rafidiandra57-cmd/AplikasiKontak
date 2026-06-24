const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
// Baris ini memberitahu server untuk menyajikan file index.html dari folder 'public'
app.use(express.static('public')); 

const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
};

// Buat pool koneksi ke MySQL
const pool = mysql.createPool(dbConfig);

// Auto-Migration: Buat tabel jika belum ada
async function initializeDB() {
    try {
        const createTableQuery = `
            CREATE TABLE IF NOT EXISTS contacts (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                phone VARCHAR(50) NOT NULL,
                email VARCHAR(255),
                address TEXT
            );
        `;
        await pool.query(createTableQuery);
        console.log('Tabel contacts berhasil diverifikasi/dibuat di database MySQL.');
    } catch (err) {
        console.error('Gagal melakukan koneksi / migrasi database:', err.message);
    }
}
initializeDB();

// --- ENDPOINT CRUD ---

// CREATE
app.post('/api/contacts', async (req, res) => {
    try {
        const { name, phone, email, address } = req.body;
        const [result] = await pool.query(
            'INSERT INTO contacts (name, phone, email, address) VALUES (?, ?, ?, ?)',
            [name, phone, email, address]
        );
        res.status(201).json({ message: 'Kontak berhasil ditambahkan', id: result.insertId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// READ
app.get('/api/contacts', async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM contacts ORDER BY name ASC');
        res.json(rows); 
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// UPDATE
app.put('/api/contacts/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, phone, email, address } = req.body;
        await pool.query(
            'UPDATE contacts SET name = ?, phone = ?, email = ?, address = ? WHERE id = ?',
            [name, phone, email, address, id]
        );
        res.json({ message: 'Kontak berhasil diperbarui' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE
app.delete('/api/contacts/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await pool.query('DELETE FROM contacts WHERE id = ?', [id]);
        res.json({ message: 'Kontak berhasil dihapus' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
});

// Export app untuk Vercel Serverless Function
module.exports = app;
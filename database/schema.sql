```sql
-- Create Database
CREATE DATABASE IF NOT EXISTS kalkulator_bunga_majemuk;
USE kalkulator_bunga_majemuk;

-- Tabel Pengguna (Master User untuk Login)
CREATE TABLE Pengguna (
    id_pengguna INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    nama_pengguna VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Tipe_Investasi (Master Kategori)
CREATE TABLE Tipe_Investasi (
    id_tipe INT AUTO_INCREMENT PRIMARY KEY,
    nama_tipe VARCHAR(50) NOT NULL,
    deskripsi TEXT
);

-- Tabel Riwayat_Investasi (Transaksi)
CREATE TABLE Riwayat_Investasi (
    id_riwayat INT AUTO_INCREMENT PRIMARY KEY,
    id_pengguna INT NOT NULL,
    id_tipe INT NOT NULL,
    keterangan VARCHAR(100),
    modal_awal_p DECIMAL(15, 2) NOT NULL,
    bunga_r DECIMAL(5, 4) NOT NULL,
    waktu_t INT NOT NULL,
    saldo_akhir_a DECIMAL(15, 2) NOT NULL,
    tgl_simpan TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_pengguna) REFERENCES Pengguna(id_pengguna) ON DELETE CASCADE,
    FOREIGN KEY (id_tipe) REFERENCES Tipe_Investasi(id_tipe) ON DELETE RESTRICT
);

-- Insert Sample Data untuk Tipe_Investasi
INSERT INTO Tipe_Investasi (nama_tipe, deskripsi) VALUES
('Deposito', 'Investasi deposito bank dengan bunga tetap'),
('Saham', 'Investasi saham dengan proyeksi return'),
('Properti', 'Investasi properti dengan estimasi kenaikan nilai'),
('Obligasi', 'Investasi obligasi pemerintah atau korporasi'),
('Reksa Dana', 'Investasi reksa dana dengan manajer investasi');

-- Create Indexes untuk performance
CREATE INDEX idx_pengguna_username ON Pengguna(username);
CREATE INDEX idx_riwayat_pengguna ON Riwayat_Investasi(id_pengguna);
CREATE INDEX idx_riwayat_tipe ON Riwayat_Investasi(id_tipe);
```

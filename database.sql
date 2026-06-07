CREATE DATABASE IF NOT EXISTS pertanian_db;
USE pertanian_db;

-- 1. Tabel User
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

-- 2. Tabel Petani
CREATE TABLE petani (
    id_user INT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    FOREIGN KEY (id_user) REFERENCES users(id) ON DELETE CASCADE 
) ENGINE=InnoDB;

-- 3. Tabel Lahan
CREATE TABLE lahan (
    id_lahan VARCHAR(50) PRIMARY KEY,
    id_petani INT,
    luas DOUBLE NOT NULL,
    latitude DOUBLE,
    longitude DOUBLE,
    koordinat GEOMETRY NOT NULL, 
    is_active TINYINT(1) DEFAULT 1, -- 1=Muncul di peta, 0=Dihapus
    FOREIGN KEY (id_petani) REFERENCES petani(id_user) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 4. Tabel Komoditas
CREATE TABLE komoditas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(50) NOT NULL,
    harga DOUBLE NOT NULL,
    biaya DOUBLE NOT NULL
) ENGINE=InnoDB;

-- 5. Tabel Perhitungan (History Abadi) - FIXED (Ditambahkan umur_tanam)
CREATE TABLE perhitungan_hasil (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_lahan VARCHAR(50),
    id_komoditas INT,
    umur_tanam VARCHAR(50), 
    luas_hitung DOUBLE,
    status VARCHAR(50),
    total_rp DOUBLE,
    tanggal_hitung TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    -- Jika lahan dihapus, ID tetap tercatat di sini (SET NULL)
    FOREIGN KEY (id_lahan) REFERENCES lahan(id_lahan) ON DELETE SET NULL,
    FOREIGN KEY (id_komoditas) REFERENCES komoditas(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. Tabel Pesan 
CREATE TABLE tabel_pesan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL,
    pesan TEXT NOT NULL,
    tanggal_kirim DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Isi Data 
INSERT INTO komoditas (id, nama, harga, biaya) VALUES 
(1, 'Padi Sawah', 7000, 3000),
(2, 'Kelapa Sawit', 2500, 1000);
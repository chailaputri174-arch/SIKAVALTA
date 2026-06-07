<?php
// 1. WAJIB jalankan session di baris pertama agar id_petani terbaca
session_start(); 

error_reporting(E_ALL);
ini_set('display_errors', 1);

header("Content-Type: application/json");

$conn = new mysqli("localhost", "root", "", "pertanian_db");

if ($conn->connect_error) {
    die(json_encode([
        "status" => "error",
        "message" => "Koneksi database gagal"
    ]));
}

// 2. Ambil data dari JSON (JS Fetch/Axios)
$data = json_decode(file_get_contents("php://input"), true);

$id_lahan     = $data['id_lahan'];
// Ambil ID Petani dari session, jika tidak login set ke NULL
$id_petani    = isset($_SESSION['id_user']) ? $_SESSION['id_user'] : null; 
$id_komoditas = $data['id_komoditas'];

// =====================================================================================
// PERBAIKAN UTAMA: Simpan sebagai STRING murni agar teks "1 - 3 Bulan" tidak ter-reset menjadi 0
// =====================================================================================
$umur_tanam   = isset($data['umur_tanam']) ? $conn->real_escape_string($data['umur_tanam']) : "-";

$luas         = $data['luas'];
$total_rp     = $data['total_rp'];
$latitude     = $data['latitude'];
$longitude    = $data['longitude'];
// PERBAIKAN: ambil dari $data, bukan $_POST
$wkt_polygon  = $data['koordinat']; 

// ===============================
// 1. SIMPAN KE TABEL LAHAN
// ===============================

// Cek apakah lahan sudah ada
$cek = $conn->query("SELECT id_lahan FROM lahan WHERE id_lahan='$id_lahan'");

if ($cek->num_rows == 0) {
    // Gunakan NULL secara benar jika id_petani kosong
    $val_petani = ($id_petani == null) ? "NULL" : "'$id_petani'";

    $sqlLahan = "
    INSERT INTO lahan 
    (id_lahan, id_petani, luas, latitude, longitude, koordinat) 
    VALUES 
    ('$id_lahan', $val_petani, '$luas', '$latitude', '$longitude', ST_GeomFromText('$wkt_polygon'))
    ";

    if (!$conn->query($sqlLahan)) {
        echo json_encode([
            "status" => "error",
            "message" => "Gagal simpan lahan: " . $conn->error
        ]);
        exit;
    }
}

// ===============================
// 2. SIMPAN HASIL PERHITUNGAN
// ===============================

$status = ($total_rp > 0) ? "Untung" : "Rugi";

// PERBAIKAN: Menambahkan tanda petik tunggal ('$umur_tanam') pada value query karena tipenya sudah VARCHAR string
$sqlHitung = "
INSERT INTO perhitungan_hasil 
(id_lahan, id_komoditas, umur_tanam, luas_hitung, status, total_rp) 
VALUES 
('$id_lahan', '$id_komoditas', '$umur_tanam', '$luas', '$status', '$total_rp')
";

if ($conn->query($sqlHitung)) {
    echo json_encode([
        "status" => "success",
        "message" => "Data berhasil disimpan ke Mangkutana Database"
    ]);
} else {
    echo json_encode([
        "status" => "error",
        "message" => "Gagal simpan perhitungan: " . $conn->error
    ]);
}

$conn->close();
?>
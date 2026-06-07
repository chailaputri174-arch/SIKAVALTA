<?php
// Mulai session jika diperlukan
session_start();

// Hubungkan ke file konfigurasi database Anda
include 'config.php'; 

// Cek apakah data dikirim melalui method POST
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    
    // Ambil data dari form HTML dan amankan dari SQL Injection
    $nama_pengirim  = mysqli_real_escape_string($conn, $_POST['nama_pengirim']);
    $email_pengirim = mysqli_real_escape_string($conn, $_POST['email_pengirim']);
    $isi_pesan      = mysqli_real_escape_string($conn, $_POST['isi_pesan']);
    
    // Cek apakah data inputan dari user tidak ada yang kosong
    if (!empty($nama_pengirim) && !empty($email_pengirim) && !empty($isi_pesan)) {
        
        // PERBAIKAN: Menyamakan nama kolom database (nama, email, pesan) secara pas!
        $query = "INSERT INTO tabel_pesan (nama, email, pesan, tanggal_kirim) 
                  VALUES ('$nama_pengirim', '$email_pengirim', '$isi_pesan', NOW())";
        
        // Eksekusi query ke database
        if (mysqli_query($conn, $query)) {
            echo "<script>
                    alert('Pesan Anda berhasil dikirim!');
                    window.location.href = 'index.html#contact';
                  </script>";
            exit;
        } else {
            echo "<script>
                    alert('Gagal menyimpan pesan ke database: " . mysqli_error($conn) . "');
                    window.location.href = 'index.html#contact';
                  </script>";
            exit;
        }
    } else {
        echo "<script>
                alert('Silakan isi semua data form terlebih dahulu!');
                window.location.href = 'index.html#contact';
              </script>";
        exit;
    }
} else {
    // Jika file diakses langsung tanpa submit form, kembalikan ke landing page
    header("Location: index.html");
    exit;
}
?>
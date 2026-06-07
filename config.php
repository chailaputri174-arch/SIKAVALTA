<?php
$host = "localhost";
$user = "root";
$pass = "";
$db   = "pertanian_db";

$Koneksi = mysqli_connect($host, $user, $pass, $db);

if (!$Koneksi) {
    die("Koneksi gagal: " . mysqli_connect_error());
}
?>
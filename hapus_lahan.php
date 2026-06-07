<?php
header("Content-Type: application/json");
$conn = new mysqli("localhost", "root", "", "pertanian_db");

$data = json_decode(file_get_contents("php://input"), true);
$id_lahan = $conn->real_escape_string($data['id_lahan']);

// Hapus relasi di tabel perhitungan dulu, baru tabel lahan
$conn->query("DELETE FROM perhitungan_hasil WHERE id_lahan = '$id_lahan'");
$sql = "DELETE FROM lahan WHERE id_lahan = '$id_lahan'";

if ($conn->query($sql)) {
    echo json_encode(["status" => "success"]);
} else {
    echo json_encode(["status" => "error", "message" => $conn->error]);
}
?>
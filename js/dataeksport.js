function parseRupiah(value) {
    if (typeof value === 'number') return value;
    if (!value) return 0;

    return Number(
        String(value)
            .replace(/Rp/gi, '')
            .replace(/\s/g, '')
            .replace(/\./g, '')
            .replace(/,/g, '')
    ) || 0;
}

const menuData = {
    // =====================================
    // 1. TAMPILKAN DATA (MENU DATA) - FIXED POSITION
    // =====================================
    renderTable: function () {
        const tbody = document.getElementById('body-riwayat');
        if (!tbody) return; 

        const savedData = JSON.parse(localStorage.getItem('drawnFeatures')) || { features: [] };

        const styleId = 'table-mini-style';
        if (!document.getElementById(styleId)) {
            const style = document.createElement('style');
            style.id = styleId;
            style.innerHTML = `
                .table-responsive { overflow-x: auto; -webkit-overflow-scrolling: touch; border-radius: 8px; }
                #body-riwayat td { font-size: 12px !important; padding: 10px !important; vertical-align: middle; white-space: nowrap; border-bottom: 1px solid #eee; }
                .table-custom thead th { font-size: 11px !important; background-color: #2d5a27; color: #fdfcfa; text-align: center; white-space: nowrap; padding: 12px; }
                
                /* Style tombol laporan (Hijau senada dengan tema) */
                .btn-laporan-data { padding: 5px 8px; font-size: 12px; background-color: #2d5a27; color: white; border: none; border-radius: 4px; cursor: pointer; transition: 0.2s; }
                .btn-laporan-data:hover { background-color: #1c3c19; transform: scale(1.1); }
                
                /* Style tombol hapus */
                .btn-delete-data { padding: 5px 8px; font-size: 12px; background-color: #dc3545; color: white; border: none; border-radius: 4px; cursor: pointer; transition: 0.2s; }
                .btn-delete-data:hover { background-color: #a71d2a; transform: scale(1.1); }
            `;
            document.head.appendChild(style);
        }

        tbody.innerHTML = ""; 

        if (savedData.features.length === 0) {
            tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:30px; color:#999;">📭 Belum ada data lahan tersimpan.</td></tr>`;
            return;
        }

        savedData.features.forEach((feat, index) => {
            const prop = feat.properties;
            const idLahan = prop?.id || `LT-${1000 + index}`;
            const komoditas = prop?.komoditas || "-";
            
            // Mengambil Umur Tanam dari properti koordinat/kalkulator
            let umurTanam = prop?.umur_tanam || prop?.umur || "-";
            if (umurTanam !== "-") {
                umurTanam = `${umurTanam} Bulan`;
            }
            
            let rawValue = prop?.total_rp || prop?.total_pendapatan || 0;
            if (typeof rawValue === 'string') {
                rawValue = rawValue.replace(/[^0-9]/g, ''); 
            }
            const totalRp = parseRupiah(rawValue);
            const luasHa = parseFloat(parseFloat(prop?.area || 0).toFixed(2));

            // Default fallback koordinat peta Leaflet
            let lat = "-", lng = "-";
            if (feat.geometry?.coordinates?.[0]?.[0]) {
                lng = feat.geometry.coordinates[0][0][0].toFixed(5);
                lat = feat.geometry.coordinates[0][0][1].toFixed(5);
            } else if (feat.geometry?.coordinates?.[1] && feat.geometry?.coordinates?.[0]) {
                // Alternatif jika format data berupa Point (titik tunggal)
                lng = feat.geometry.coordinates[0].toFixed(5);
                lat = feat.geometry.coordinates[1].toFixed(5);
            }

            const row = document.createElement('tr');
            
            // URUTAN KOLOM: ID LAHAN | KOMODITAS | UMUR TANAM | TOTAL (Rp) | LUAS (Ha) | LATITUDE | LONGITUDE | AKSI
            row.innerHTML = `
                <td style="font-weight:bold; color:#2d5a27;">${idLahan}</td>
                <td>${komoditas}</td>
                <td>${umurTanam}</td> 
                <td style="color:#2d5a27; font-weight:600;">Rp ${totalRp.toLocaleString('id-ID')}</td>
                <td>${luasHa} Ha</td>
                <td style="color:#666; font-size:11px;">${lat}</td>
                <td style="color:#666; font-size:11px;">${lng}</td>
                <td style="text-align:center; display:flex; gap:5px; justify-content:center; align-items:center;">
                    <button class="btn-laporan-data" title="Laporan">
                        📄
                    </button>
                    <button class="btn-delete-data" title="Hapus Data">
                        🗑️
                    </button>
                </td>
            `;
            
            row.querySelector('.btn-laporan-data').addEventListener('click', () => {
                if (typeof this.exportLaporanBidang === 'function') {
                    this.exportLaporanBidang(index);
                } else if (typeof menuData.exportLaporanBidang === 'function') {
                    menuData.exportLaporanBidang(index);
                }
            });

            row.querySelector('.btn-delete-data').addEventListener('click', () => {
                if (typeof this.hapusDataPermanen === 'function') {
                    this.hapusDataPermanen(idLahan, index);
                } else if (typeof menuData.hapusDataPermanen === 'function') {
                    menuData.hapusDataPermanen(idLahan, index);
                }
            });

            tbody.appendChild(row);
        });
    },
    
    // =====================================
    // 2. FUNGSI HAPUS
    // =====================================
    hapusDataPermanen: function (idLahan, index) {
        if (!confirm(`Hapus data ${idLahan} dari sistem dan peta?`)) return;

        fetch('hapus_lahan.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id_lahan: idLahan })
        })
        .then(res => res.json())
        .then(data => {
            if (data.status === "success") {
                let storageData = JSON.parse(localStorage.getItem('drawnFeatures'));
                storageData.features.splice(index, 1);
                localStorage.setItem('drawnFeatures', JSON.stringify(storageData));
                this.renderTable(); 
                alert("✅ Data berhasil dihapus.");
            }
        });
    },

    // =====================================
    // 5. LAPORAN PER BIDANG 
    // =====================================
    exportLaporanBidang: function(index) {
        const rawData = localStorage.getItem('drawnFeatures');
        const data = JSON.parse(rawData) || { features: [] };
        const feat = data.features[index];

        if (!feat) {
            alert("Data tidak ditemukan");
            return;
        }

        const prop = feat.properties;
        const idLahan = prop?.id || `LT-${1000 + index}`;
        const komoditas = prop?.komoditas || "-";
        const luas = parseFloat(prop?.area || 0).toFixed(2);
        const totalRp = parseRupiah(prop?.total_rp);

        // Mengambil fase tanaman langsung dari inputan (misal: "Tanaman Muda" atau "Tanaman Menghasilkan")
        // Jika properti fase tidak ada, kita deteksi dari ketersediaan data benihnya
        const faseTanaman = prop?.fase_tanaman || (prop?.kebutuhan_benih ? "Tanaman Muda" : "Tanaman Menghasilkan");
        
        let teksRumus = "";
        let teksAcuanRumus = "";
        let teksKeterangan = "";

        if (faseTanaman === "Tanaman Muda") {
            // Mengambil MURNI dari apa yang diinput user di form benih
            const kebutuhanBenih = parseFloat(prop?.kebutuhan_benih || 0); 
            const hargaBenih = parseRupiah(prop?.harga_benih || 0);
            
            teksRumus = `${luas} Ha &times; ${kebutuhanBenih} (Kg/Ha) &times; Rp ${hargaBenih.toLocaleString('id-ID')}`;
            teksAcuanRumus = "Tanaman Muda: NE = L &times; K &times; Hb";
            teksKeterangan = "Keterangan: L = Luas Lahan (Ha), K = Kebutuhan Benih (Kg/Bibit), Hb = Harga Benih (Rp)";
        } else {
            // Mengambil MURNI dari apa yang diinput user di form produksi/panen
            const produksi = parseFloat(prop?.produksi || prop?.produktivitas || 0); 
            const hargaPasar = parseRupiah(prop?.harga_pasar || prop?.harga_komoditas || 0);
            
            teksRumus = `${luas} Ha &times; ${produksi} (Ton/Ha) &times; Rp ${hargaPasar.toLocaleString('id-ID')}`;
            teksAcuanRumus = "Tanaman Siap Panen: NE = L &times; Y &times; P";
            teksKeterangan = "Keterangan: L = Luas Lahan (Ha), Y = Hasil Produksi/Produktivitas, P = Harga Pasar Komoditas";
        }

        const coords = feat.geometry?.coordinates?.[0]?.[0] || [0,0];
        const lat = coords[1].toFixed(5);
        const lng = coords[0].toFixed(5);

        const html = `
        <html>
        <head>
            <title>Laporan ${idLahan}</title>
            <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
            <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
            <style>
                body { font-family: Arial, sans-serif; padding:40px; color:#222; background-color: #fff; }
                h1 { text-align:center; margin-bottom:5px; color: #2d5a27; font-size: 26px; }
                .sub { text-align:center; margin-bottom:30px; font-size: 14px; color: #555; text-transform: uppercase; letter-spacing: 1px; }
                .box { border:1px solid #ccc; padding:20px; margin-bottom:20px; border-radius: 6px; }
                
                #map-report { height:250px; width: 100%; border:2px dashed #2d5a27; margin-top:15px; border-radius: 4px; }
                
                .total { background:#2d5a27; color:white; padding:15px; text-align:center; font-size:22px; font-weight:bold; border-radius: 4px; margin-bottom: 20px; }
                .rumus { background:#f4f4f4; padding:15px; border-left:5px solid #2d5a27; font-size: 15px; font-weight: bold; }
                table { width:100%; border-collapse: collapse; }
                td { padding:10px 8px; border-bottom: 1px solid #eee; }
                td:first-child { width: 30%; color: #555; }
                
                .no-print-zone { text-align: center; margin-bottom: 20px; }
                .btn-print { padding:10px 20px; background:#2d5a27; color:white; border:none; font-size: 14px; font-weight: bold; border-radius: 4px; cursor:pointer; }
                
                @media print {
                    .no-print-zone { display: none !important; }
                    body { padding: 0; color: #000; }
                    .box { border: 1px solid #999; page-break-inside: avoid; }
                    body, .total, .rumus {
                        -webkit-print-color-adjust: exact !important;
                        print-color-adjust: exact !important;
                    }
                    #map-report { border: 1px solid #333 !important; }
                }
            </style>
        </head>
        <body>
            <div class="no-print-zone">
                <button class="btn-print" onclick="window.print()">🖨 Cetak Laporan Sekarang</button>
            </div>

            <h1>LAPORAN VALUASI EKONOMI PER BIDANG</h1>
            <div class="sub">Kecamatan Mangkutana, Luwu Timur</div>
            
            <div class="box">
                <table>
                    <tr><td><b>ID Lahan</b></td><td style="font-weight: bold; color: #2d5a27;">${idLahan}</td></tr>
                    <tr><td><b>Komoditas</b></td><td>${komoditas}</td></tr>
                    <tr><td><b>Luas Lahan</b></td><td>${luas} Ha</td></tr>
                    <tr><td><b>Koordinat</b></td><td>${lat}, ${lng}</td></tr>
                </table>
                <div id="map-report"></div>
            </div>
            
            <div class="box">
                <h3>Perhitungan Valuasi</h3>
                <div class="rumus">
                    ${teksRumus}
                </div>
            </div>
            
            <div class="total">
                TOTAL VALUASI <br>
                Rp ${totalRp.toLocaleString('id-ID')}
            </div>
            
            <div class="box">
                <h3>Rumus Acuan</h3>
                <p style="font-weight: bold;">${teksAcuanRumus}</p>
                <small style="color: #666;">${teksKeterangan}</small>
            </div>

            <script>
                const featureRaw = ${JSON.stringify(feat)};
                
                const map = L.map('map-report', {
                    zoomControl: false,
                    attributionControl: false
                });

                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(map);

                const geoLayer = L.geoJSON(featureRaw, {
                    style: {
                        color: "#dc3545",
                        weight: 3,
                        fillColor: "#2d5a27",
                        fillOpacity: 0.4
                    }
                }).addTo(map);

                map.fitBounds(geoLayer.getBounds());

                setTimeout(() => {
                    map.invalidateSize();
                }, 500);
            </script>
        </body>
        </html>
        `;

        const win = window.open('', '_blank');
        win.document.write(html);
        win.document.close();
    },

    // =====================================
    // 3. EXPORT EXCEL
    // =====================================
    exportExcel: function () {
        const rawData = localStorage.getItem('drawnFeatures');
        const data = JSON.parse(rawData) || { features: [] };
        
        const worksheetData = data.features.map((f, index) => {
            const val = parseRupiah(f.properties?.total_rp);
            return {
                "ID LAHAN": f.properties?.id || `LT-${1000 + index}`,
                "KOMODITAS": f.properties?.komoditas || "-",
                "TOTAL VALUASI (Rp)": Number(val),
                "LUAS (Ha)": parseFloat(parseFloat(f.properties?.area || 0).toFixed(2)),
                "LATITUDE": f.geometry?.coordinates?.[0]?.[0]?.[1] || 0,
                "LONGITUDE": f.geometry?.coordinates?.[0]?.[0]?.[0] || 0
            };
        });

        const ws = XLSX.utils.json_to_sheet(worksheetData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Laporan AgriGIS");
        XLSX.writeFile(wb, "Laporan_Lahan_Mangkutana.xlsx");
    },

    // =====================================
    // 4. EXPORT PDF
    // =====================================
    exportPDF: function () {
        const rawData = localStorage.getItem('drawnFeatures');
        const data = JSON.parse(rawData) || { features: [] };
        
        let html = `
            <html>
            <head>
                <style>
                    body { font-family: sans-serif; padding: 20px; }
                    .header { text-align: center; border-bottom: 2px solid #2d5a27; margin-bottom: 20px; }
                    table { border-collapse: collapse; width: 100%; }
                    th { background: #2d5a27; color: white; padding: 10px; font-size: 12px; }
                    td { border: 1px solid #ddd; padding: 8px; text-align: center; font-size: 12px; }
                    .total-cell { font-weight: bold; color: #2d5a27; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h2>REKAPAN VALUASI EKONOMI LAHAN</h2>
                    <p>Kecamatan Mangkutana, Luwu Timur</p>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>ID LAHAN</th>
                            <th>KOMODITAS</th>
                            <th>TOTAL VALUASI</th>
                            <th>LUAS (HA)</th>
                            <th>KOORDINAT</th>
                        </tr>
                    </thead>
                    <tbody>
        `;

        data.features.forEach((feat, index) => {
            const valNum = parseRupiah(feat.properties?.total_rp);
            const coords = feat.geometry?.coordinates?.[0]?.[0] || [0, 0];
            
            html += `
                <tr>
                    <td>${feat.properties?.id || 'LT-' + (1000 + index)}</td>
                    <td>${feat.properties?.komoditas || '-'}</td>
                    <td class="total-cell">Rp ${valNum.toLocaleString('id-ID')}</td>
                    <td>${parseFloat(feat.properties?.area || 0).toFixed(2)} Ha</td>
                    <td>${coords[1].toFixed(5)}, ${coords[0].toFixed(5)}</td>
                </tr>
            `;
        });

        html += `</tbody></table></body></html>`;
        const win = window.open('', '_blank');
        win.document.write(html);
        win.document.close();
        win.onload = function() { win.print(); };
    }
};

window.menuData = menuData;
document.addEventListener('DOMContentLoaded', () => menuData.renderTable());
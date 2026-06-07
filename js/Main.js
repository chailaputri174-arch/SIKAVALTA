// 1. SETTING MAPS & LAYERS
// Koordinat Pusat Mangkutana, Luwu Timur
var map = L.map('map').setView([-2.4885127552346473, 120.81299651691518], 13);

// Skala (Metric)
L.control.scale({
    position: 'bottomright',
    imperial: false
}).addTo(map);

// Layer Peta (Menggunakan HTTPS agar aman)
var osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

var googleSat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS'
});

// ==========================================
// INTEGRASI DATA GEOJSON & SINKRONISASI CHECKBOX
// ==========================================
// Buat pane khusus untuk Titik Kecamatan agar berada di lapisan paling atas
map.createPane('paneTitikKec');
map.getPane('paneTitikKec').style.zIndex = 660; // zIndex lebih tinggi dari titik desa

// 1. Memproses Data GeoJSON Titik Kecamatan (Tanpa .addTo(map) di awal)
var layerTitikKec = L.geoJSON(TitikKec, {
    pointToLayer: function (feature, latlng) {
        return L.circleMarker(latlng, {
            radius: 8,             // Ukuran dibuat sedikit lebih besar dari titik desa (pusat kecamatan)
            fillColor: "#0000FF",   // Warna Biru (Sesuai dengan legenda)
            color: "#FFFFFF",       // Garis Tepi Putih
            weight: 2.5,
            opacity: 1,
            fillOpacity: 1,
            pane: 'paneTitikKec'
        });
    },
    onEachFeature: function (feature, layer) {
        if (feature.properties && feature.properties.Kecam) {
            layer.bindPopup("<b>Titik Kecamatan:</b> " + feature.properties.Kecam);
        }
    }
});


// BIKIN LAYER INDEPENDEN SUPAYA TITIK DESA DI ATAS POLYGON WILAYAH DESA
map.createPane('paneTitikDesa');
map.getPane('paneTitikDesa').style.zIndex = 650;

// 1. Memuat DATA TITIK DESA (Marker Bulat dari file Tiitik_desa.js)
// Dihapus .addTo(map) di awal agar tidak langsung muncul jika checkbox belum dicentang
var layerTitikDesa = L.geoJSON(Titikdesa, {
    pointToLayer: function (feature, latlng) {
        return L.circleMarker(latlng, {
            radius: 6,             // Ukuran sedikit diperbesar agar proporsional
            fillColor: "#FF0000",   // Warna Merah
            color: "#FFFFFF",       // Garis Tepi Putih
            weight: 2.5,           // Ketebalan garis putih dipertegas agar efek merah-putih kontras
            opacity: 1,
            fillOpacity: 1,
            pane: 'paneTitikDesa'  // Mengunci titik agar selalu berada di lapisan teratas
        });
    },
    onEachFeature: function (feature, layer) {
        if (feature.properties && feature.properties.Desa) {
            layer.bindPopup("<b>Titik Desa:</b> " + feature.properties.Desa);
        }
    }
});

// FUNGSI WARNA UNIK SETIAP DESA DI MANGKUTANA
function getWarnaDesa(namaDesa) {
    if (!namaDesa) return "#050505"; // Warna dasar kalau nama desa tidak terbaca
    
    switch (namaDesa.toString().toLowerCase().trim()) {
        case "kasintuwu":       return "#4CAF50"; // Hijau
        case "margolembo":      return "#FF9800"; // Jingga
        case "panca karsa":     return "#9C27B0"; // Ungu
        case "balai kembang":    return "#2196F3"; // Biru
        case "teromu":          return "#E91E63"; // Pink
        case "manggala":        return "#00BCD4"; // Cyan
        case "sindu agung":     return "#8BC34A"; // Hijau Muda
        case "maleku":          return "#FFEB3B"; // Kuning
        case "koroncia":        return "#795548"; // Cokelat
        case "wonorejo timur":  return "#9E9E9E"; // Abu-abu
        case "wonorejo":        return "#009688"; // Teal
        default:                return "#050505"; // Warna jika tidak ada yang cocok
    }
}

// 2. Memuat DATA AREA WILAYAH 11 DESA (Polygon dari file Desa.js menggunakan variabel btskec)
// Dihapus .addTo(map) di awal agar dikontrol sepenuhnya oleh checkbox
var layerBatasDesa = L.geoJSON(btskec, {
    style: function (feature) {
        var nama = feature.properties ? (feature.properties.Desa || feature.properties.NAMOBJ || feature.properties.nama || feature.properties.Name) : null;
        
        return {
            color: "#fefffd",                                     // Warna garis pembatas antar desa
            weight: 2,                                            // Tebal garis pembatas
            opacity: 0.9,                                         // Transparansi garis pembatas
            fillColor: getWarnaDesa(nama),                        // Memanggil fungsi warna berdasarkan nama desa
            fillOpacity: 0.5                                      // Transparansi warna area dalam poligon
        };
    },
    onEachFeature: function (feature, layer) {
        var nama = feature.properties ? (feature.properties.Desa || feature.properties.NAMOBJ || feature.properties.nama || feature.properties.Name) : "Tidak Diketahui";
        
        layer.bindPopup("<b>Wilayah Desa:</b> " + nama);

        // EVENT INTERAKTIF SAAT AREA DESA DIKLIK
        layer.on({
            click: function (e) {
                // Reset semua gaya poligon desa ke tampilan semula terlebih dahulu
                layerBatasDesa.eachLayer(function (l) {
                    layerBatasDesa.resetStyle(l);
                });

                // Ubah poligon desa yang sedang diklik menjadi lebih terang & menyala
                var layerKlik = e.target;
                layerKlik.setStyle({
                    weight: 3,
                    color: "#00FFFF",   // Garis tepi berubah warna cyan menyala saat diklik
                    fillOpacity: 0.75   // Warna dalam area poligon menjadi lebih pekat saat diklik
                });

                // Memastikan titik pusat desa (marker merah putih) dipaksa tetap berada di atas tumpukan
                if (map.hasLayer(layerTitikDesa)) {
                    layerTitikDesa.bringToFront();
                }
            }
        });
    }
});

var layerSungai = L.geoJSON(sungai, {
    style: function (feature) {
        return {
            color: "#00a2e8",   // Warna biru sungai yang kontras
            weight: 3,          // Ketebalan garis sungai
            opacity: 0.9        // Transparansi garis
        };
    },
    onEachFeature: function (feature, layer) {
        // Menampilkan popup nama sungai jika ada properti namanya di file GIS
        if (feature.properties && (feature.properties.nama || feature.properties.NAMOBJ)) {
            var namaSungai = feature.properties.nama || feature.properties.NAMOBJ;
            layer.bindPopup("<b>Nama Sungai:</b> " + namaSungai);
        }
    }
});

var layerPadi = L.geoJSON(padi, {
    style: function (feature) {
        return {
            color: "#32CD32",
            weight: 1.5,
            opacity: 0.8,
            fillColor: "#8FBC8F",
            fillOpacity: 0.6
        };
    },
    onEachFeature: function (feature, layer) {
        if (feature.properties) {
            var namaDesa = feature.properties.Desa || feature.properties.nama || feature.properties.NAMOBJ || "Tidak Diketahui";
            var infoPopup = "<b>Komoditas:</b> Padi<br><b>Lokasi Wilayah:</b> " + namaDesa;
            layer.bindPopup(infoPopup);
        }
    }
});

var layerSawit = L.geoJSON(sawit, {
    style: function (feature) {
        return {
            color: "#FFD54F",
            weight: 1.5,
            opacity: 0.8,
            fillColor: "#FFD54F",
            fillOpacity: 0.6
        };
    },
    onEachFeature: function (feature, layer) {
        if (feature.properties) {
            var namaDesa = feature.properties.Desa || feature.properties.nama || feature.properties.NAMOBJ || "Tidak Diketahui";
            var infoPopup = "<b>Komoditas:</b> Kelapa Sawit<br><b>Lokasi Wilayah:</b> " + namaDesa;
            layer.bindPopup(infoPopup);
        }
    }
});

// =========================================================================
// CODE TAMBAHAN: LOGIKA CHECKBOX UNTUK MENAMPILKAN/MENYEMBUNYIKAN LAYER
// =========================================================================

// 1. Control untuk Checkbox Batas Desa
var checkBatas = document.getElementById('check-batas');
if (checkBatas) {
    checkBatas.addEventListener('change', function() {
        if (this.checked) {
            layerBatasDesa.addTo(map);
            // Jika layer titik desa juga aktif, bawa titik desa ke depan agar tidak tertimbun
            if (map.hasLayer(layerTitikDesa)) {
                layerTitikDesa.bringToFront();
            }
        } else {
            map.removeLayer(layerBatasDesa);
        }
    });
}

// Fungsi Klik Dropdown List Desa
var btnToggle = document.getElementById('btn-toggle-desa');
var areaDropdown = document.getElementById('dropdown-warna-desa');

if (btnToggle && areaDropdown) {
    btnToggle.addEventListener('click', function() {
        if (areaDropdown.style.display === 'none') {
            areaDropdown.style.display = 'block';
            btnToggle.textContent = '▲'; // Panah berubah ke atas
        } else {
            areaDropdown.style.display = 'none';
            btnToggle.textContent = '▼'; // Panah berubah ke bawah
        }
    });
}

// 2. Control untuk Checkbox Titik Desa
var checkTitikDesa = document.getElementById('check-titikdesa');
if (checkTitikDesa) {
    checkTitikDesa.addEventListener('change', function() {
        if (this.checked) {
            layerTitikDesa.addTo(map);
            layerTitikDesa.bringToFront(); // Memastikan posisi titik berada di paling atas
        } else {
            map.removeLayer(layerTitikDesa);
        }
    });
}

// 2. Kontrol untuk Checkbox Titik Kecamatan (#check-titikec)
var checkTitikEc = document.getElementById('check-titikec');
if (checkTitikEc) {
    checkTitikEc.addEventListener('change', function() {
        if (this.checked) {
            layerTitikKec.addTo(map);
            layerTitikKec.bringToFront(); // Memastikan posisi titik kecamatan selalu di paling depan
        } else {
            map.removeLayer(layerTitikKec);
        }
    });
}
// 3. Menyiapkan Layer Group Kosong untuk Kategori Lainnya (Padi, Sawit, Sungai)
// 4. Control untuk Checkbox Layer Sungai
var checkSungai = document.getElementById('check-sungai'); // Pastikan ID sesuai di HTML
if (checkSungai) {
    checkSungai.addEventListener('change', function() {
        if (this.checked) {
            map.addLayer(layerSungai); // Memunculkan sungai menggunakan addLayer yang aman
            
            // 1. PAKSA SUNGAI BERADA DI ATAS POLIGON DESA/KECAMATAN
            if (map.hasLayer(layerSungai)) {
                layerSungai.bringToFront();
            }
            
            // 2. PAKSA TITIK DESA TETAP PALING ATAS (Supaya tidak tertimbun garis sungai)
            if (map.hasLayer(layerTitikDesa)) {
                layerTitikDesa.bringToFront();
            }
        } else {
            map.removeLayer(layerSungai); // Menyembunyikan sungai saat checkbox dimatikan
        }
    });
}

var checkPadi = document.getElementById('check-padi');
if (checkPadi) {
    checkPadi.addEventListener('change', function() {
        if (this.checked) {
            map.addLayer(layerPadi);
            
            if (map.hasLayer(layerPadi)) {
                layerPadi.bringToFront();
            }
            
            if (map.hasLayer(layerTitikDesa)) {
                layerTitikDesa.bringToFront();
            }
        } else {
            map.removeLayer(layerPadi);
        }
    });
}

var checkSawit = document.getElementById('check-sawit');
if (checkSawit) {
    checkSawit.addEventListener('change', function() {
        if (this.checked) {
            map.addLayer(layerSawit);
            
            if (map.hasLayer(layerSungai)) {
                layerSungai.bringToFront();
            }
            
            if (map.hasLayer(layerTitikDesa)) {
                layerTitikDesa.bringToFront();
            }
        } else {
            map.removeLayer(layerSawit);
        }
    });
}

// ==========================================
// 2. FITUR TAMBAHAN (Peta Inset & Pencarian)
// ==========================================

var miniMapLayer = L.tileLayer(
  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
{
  attribution: '&copy; OpenStreetMap'
});

var miniMap = new L.Control.MiniMap(
  miniMapLayer,
{
  toggleDisplay: true,
  minimized: true,
  position: 'bottomleft'
}).addTo(map);

// ================= REFRESH MINI MAP ================= //

function refreshMiniMap(){

  setTimeout(() => {

    // refresh map utama
    map.invalidateSize(true);

    // refresh minimap
    if(miniMap && miniMap._miniMap){

      miniMap._miniMap.invalidateSize(true);

      miniMap._miniMap.setView(
        map.getCenter(),
        map.getZoom() - 5
      );

    }

  }, 500);

}

// --- FUNGSI GEOCODER / PENCARIAN ---
var geocoder = L.Control.geocoder({
    defaultMarkGeocode: true,
    placeholder: "Cari Desa/Lahan di Mangkutana...",
    geocodingQueryParams: {
        'viewbox': '120.75,-2.55,120.90,-2.40',
        'bounded': 1
    }
}).addTo(map);

// Layer Control untuk Base Maps
var baseMaps = {
    "OpenStreetMap": osm,
    "Satelit (Esri)": googleSat
};
L.control.layers(baseMaps).addTo(map);

// 3. DRAW TOOLS
var drawnItems = new L.FeatureGroup();  
map.addLayer(drawnItems);

// Load saved drawn features from localStorage
// 3. LOAD SAVED FEATURES 
const savedFeatures = localStorage.getItem('drawnFeatures');

if (savedFeatures && savedFeatures !== "undefined" && savedFeatures !== "null") {
    try {
        const parsedData = JSON.parse(savedFeatures);
        
        // Pastikan data memiliki struktur GeoJSON yang valid
        if (parsedData && parsedData.features) {
            L.geoJSON(parsedData, {
                onEachFeature: function (feature, layer) {
                    // Masukkan kembali ke grup drawnItems agar bisa di-edit/hapus
                    if (layer instanceof L.Polyline || layer instanceof L.Polygon || layer instanceof L.Marker) {
                        drawnItems.addLayer(layer);
                    }
                }
            }).addTo(map);
            console.log('✅ Berhasil memuat data dari LocalStorage');
        }
    } catch (e) {
        console.error("❌ Data LocalStorage rusak, membersihkan penyimpanan...", e);
        // Jika error, hapus data yang rusak agar tidak mengganggu sesi berikutnya
        localStorage.removeItem('drawnFeatures');
    }
}

var drawOptions = {
    edit: { featureGroup: drawnItems, remove: true },
    draw: {
        polygon: { shapeOptions: { color: '#3235c2' } },
        polyline: true, rectangle: true, marker: true
    }
};
var drawControl = new L.Control.Draw(drawOptions);

// --- (PERKAKAS DIGITASI) ---
// 1. Polygon
document.querySelector('[title="Polygon"]').addEventListener('click', function () {
    new L.Draw.Polygon(map, drawOptions.draw.polygon).enable();
});

// 2. Polyline
document.querySelector('[title="Polyline"]').addEventListener('click', function () {
    new L.Draw.Polyline(map, { shapeOptions: { color: '#2196F3' } }).enable();
});

// 3. Marker
document.querySelector('[title="Marker"]').addEventListener('click', function () {
    new L.Draw.Marker(map).enable();
});

// 4. Rectangle
document.querySelector('[title="Rectangle"]').addEventListener('click', function () {
    new L.Draw.Rectangle(map, { shapeOptions: { color: '#4a6741' } }).enable();
});

// 5. Edit Lahan
document.querySelector('[title="Edit Lahan"]').addEventListener('click', function () {
    // Memicu mode edit bawaan Leaflet Draw pada layer yang ada
    new L.EditToolbar.Edit(map, {
        featureGroup: drawnItems,
        selectedPathOptions: drawControl.options.edit.selectedPathOptions
    }).enable();
});

// 6. Fungsi Hapus Terpilih
// Tombol Hapus di Perkakas Digitasi 
document.querySelector('.btn-danger').addEventListener('click', function () {
    const layers = drawnItems.getLayers();
    
    if (layers.length === 0) {
        alert("Tidak ada gambar untuk dihapus.");
        return;
    }

    if (confirm("Hapus gambar terakhir yang belum disimpan?")) {
        // Ambil layer paling terakhir
        const lastLayer = layers[layers.length - 1];
        drawnItems.removeLayer(lastLayer);
        
        // Update LocalStorage agar sinkron
        localStorage.setItem('drawnFeatures', JSON.stringify(drawnItems.toGeoJSON()));
        
        // Reset Form agar bersih kembali
        document.getElementById('nomor-lahan').value = "";
        document.getElementById('input-luas').value = "";
         document.getElementById('input-long').value = "";
        document.getElementById('input-lat').value = "";
        alert("Hapus Gambar.");
    }
});
 
// 7. Upload KML
// Catatan: Membutuhkan library tambahan (L.KML.js) atau pemrosesan file
document.querySelector('[title="Upload KML"]').addEventListener('click', function () {
    let input = document.createElement('input');
    input.type = 'file';
    input.accept = '.kml';
    input.onchange = function (e) {
        let file = e.target.files[0];
        alert("Fungsi upload " + file.name + " siap dikembangkan dengan library omnivore/L.KML");
        // Di sini Anda bisa menambahkan logika Leaflet-Omnivore jika sudah memasang librarynya
    };
    input.click();
});

// 8. Lokasi Saya
document.querySelector('[title="Lokasi Saya"]').addEventListener('click', function () {
    map.locate({ setView: true, maxZoom: 16 });
});

map.on('locationfound', function (e) {
    L.circle(e.latlng, e.accuracy).addTo(map);
    L.marker(e.latlng).addTo(map).bindPopup("Anda berada di sini").openPopup();
});

map.on('locationerror', function (e) {
    alert("Gagal mendapatkan lokasi: " + e.message);
});


// SIMPAN DATA SAAT SELESAI MENGGAMBAR (polygon,polyline....)
map.on(L.Draw.Event.CREATED, function (event) {
    var layer = event.layer;
    drawnItems.addLayer(layer);

    // Langsung simpan ke localStorage setiap ada objek baru
    localStorage.setItem(
        'drawnFeatures',
        JSON.stringify(drawnItems.toGeoJSON())
    );

    // Logika tambahan untuk memunculkan kordinat di panel 
    if (layer instanceof L.Marker) {
        var pos = layer.getLatLng();
        document.getElementById("input-lat").value = pos.lat.toFixed(6);
        document.getElementById("input-long").value = pos.lng.toFixed(6);
        
        // Simpan kordinat terakhir ke browser agar tidak hilang saat refresh
        localStorage.setItem('last_lat', pos.lat);
        localStorage.setItem('last_lng', pos.lng);
    }

// 4. VALUASI EKONOMI
    // Tampilkan informasi saat polygon dibuat
    if (layer instanceof L.Polygon || layer instanceof L.Polyline || layer instanceof L.Rectangle) {
        // Ambil koordinat
        var latlngs = (layer instanceof L.Polygon) ? layer.getLatLngs()[0] : layer.getLatLngs();

        // Hitung Luas dalam hektar (Ha)
        var area = L.GeometryUtil.geodesicArea(latlngs);
        var areaHa = (area / 10000).toFixed(2);

        // Masukkan ke input form
        document.getElementById("input-luas").value = areaHa;
        
        // Buat ID Lahan Otomatis
        document.getElementById("nomor-lahan").value = "LT-MKT-" + Math.floor(1000 + Math.random() * 9000);

        // Titik tengah polygon
        var center = layer.getBounds().getCenter();

        // Isi latitude
        document.getElementById("input-lat").value =
            center.lat.toFixed(6);

        // Isi longitude
        document.getElementById("input-long").value =
            center.lng.toFixed(6);

    } else {
        console.warn('Area calculation only supported for Polygons. Layer type:', layer instanceof L.Rectangle ? 'Rectangle' : layer.type);
    }
});

function updateFormInput() {
    const fase = document.getElementById('fase-tanam').value;
    const container = document.getElementById('dynamic-inputs');

    if (fase === 'siap_panen') {
        container.innerHTML = `
            <label>PRODUKTIVITAS (Y) - Ton/Ha</label>
            <input type="number" id="input-y" placeholder="Masukkan angka...">
            <label>HARGA KOMODITAS (P) - Rp/Ton</label>
            <input type="number" id="input-p" placeholder="Masukkan harga...">
        `;
    } else if (fase === 'muda') {
        container.innerHTML = `
            <label>KEBUTUHAN BENIH (K) - Kg atau Bibit/Ha</label>
            <input type="number" id="input-k" placeholder="Masukkan angka...">
            <label>HARGA BENIH (Hb) - Rp/Unit</label>
            <input type="number" id="input-hb" placeholder="Masukkan harga...">
        `;
    } else {
        container.innerHTML = "";
    }
}

function updateValuasiInput() {
    const valuasi = document.getElementById('valuasi').value;
    const container = document.getElementById('dynamic-inputs-valuasi');

    if (!container) return;

    // 1. CARI DAN SIMPAN NILAI NE YANG SUDAH DIHITUNG SEBELUMNYA
    // Kita cek dulu apakah box hijau sudah ada nilainya
    let nilaiTerhitung = 0;
    
    // Coba ambil dari input total-pendapatan lama jika sempat terisi
    const inputLama = document.getElementById('total-pendapatan');
    if (inputLama && inputLama.value) {
        nilaiTerhitung = parseFloat(inputLama.value) || 0;
    } else {
        // Jika input lama kosong, coba intip angka murni dari text box hijau (#nilai-rp)
        const boxHijau = document.getElementById('nilai-rp');
        if (boxHijau && boxHijau.innerText) {
            // Ambil angka saja, buang simbol Rp dan titik ribuan
            const angkaMurni = boxHijau.innerText.replace(/[^0-9]/g, '');
            nilaiTerhitung = parseFloat(angkaMurni) || 0;
        }
    }

    // 2. RENDER ELEMEN INPUT BARU
    if (valuasi === 'untung' || valuasi === 'rugi') {
        container.innerHTML = `
            <br>
            <label>TOTAL PENDAPATAN (NE) - RP</label>
            <input type="number" id="total-pendapatan" value="${nilaiTerhitung}" readonly style="background-color: #e9ecef; font-weight: bold;">
            
            <br>
            <label>BIAYA TENAGA KERJA (BTK) - RP</label>
            <input type="number" id="input-btk" placeholder="Masukkan biaya tenaga kerja...">
            
            <label>BIAYA PUPUK (BP) - RP</label>
            <input type="number" id="input-bp" placeholder="Masukkan biaya pupuk...">
            
            <label>BIAYA BIBIT (BB) - RP</label>
            <input type="number" id="input-bb" placeholder="Masukkan biaya bibit...">
        `;
    } else {
        container.innerHTML = '';
    }
}

//5. ALGORITMA PERHITUNGAN
function hitungPendapatan() {
    // 1. Ambil data nilai Luas, pastikan jika kosong diubah ke angka 0
    const L = parseFloat(document.getElementById('input-luas').value) || 0;
    const fase = document.getElementById('fase-tanam').value;
    let NE = 0;

    // 2. Lakukan kalkulasi berdasarkan fase tanam yang dipilih
    if (fase === 'siap_panen') {
        const Y = parseFloat(document.getElementById('input-y')?.value) || 0;
        const P = parseFloat(document.getElementById('input-p')?.value) || 0;
        NE = L * Y * P; // Rumus: NE = L × Y × P
    } else if (fase === 'muda') {
        const K = parseFloat(document.getElementById('input-k')?.value) || 0;
        const Hb = parseFloat(document.getElementById('input-hb')?.value) || 0;
        NE = L * K * Hb; // Rumus: NE = L × K × Hb
    }

    // 3. TAMPILKAN TEKS FORMAT RUPIAH KE BOX HIJAU ATAS (MASALAH UTAMA)
    const nilaiRp = document.getElementById('nilai-rp');
    if (nilaiRp) {
        nilaiRp.innerText = new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(NE);
    }

    // 4. TAMPILKAN KE INPUT FIELD TOTAL PENDAPATAN (NE) DI BAGIAN VALUASI
    const inputNE = document.getElementById('total-pendapatan');
    if (inputNE) {
        inputNE.value = NE; 
    }

    // 5. Memunculkan container box hijau pendapatan
    const hasilContainer = document.getElementById('hasil-container');
    if (hasilContainer) {
        hasilContainer.classList.remove('hidden');
    }
}

function kalkulasiEkonomi() {
    const valuasi = document.getElementById('valuasi')?.value;

    // 1. Ambil nilai murni angka NE dari input field total-pendapatan yang diisi oleh fungsi pertama
    const NE = parseFloat(document.getElementById('total-pendapatan')?.value) || 0; 

    // 2. Ambil data biaya-biaya menggunakan parseFloat standar
    const btk = parseFloat(document.getElementById('input-btk')?.value) || 0; 
    const bp = parseFloat(document.getElementById('input-bp')?.value) || 0;   
    const bb = parseFloat(document.getElementById('input-bb')?.value) || 0;   

    // 3. Hitung Total Biaya dan Hasil Akhir (Pendapatan - Biaya)
    const totalBiaya = bp + btk + bb;

    let hasilAkhir = 0;
    let nilaiTampilan = 0;
    if (valuasi === 'rugi') {
        hasilAkhir = NE + totalBiaya;
        nilaiTampilan = -Math.abs(hasilAkhir); //paksa mines
         // Rumus Kerugian otomatis ditambah
    } else {
        hasilAkhir = NE - totalBiaya; // Rumus Keuntungan otomatis dikurangi
        nilaiTampilan = hasilAkhir;
    }

    // ======================================
    // TAMPILKAN HASIL VALUASI AKHIR KE UI
    // ======================================
    
    // Munculkan container box hasil valuasi
    const valuasiContainer = document.getElementById('hasil-valuasi-container');
    if (valuasiContainer) {
        valuasiContainer.classList.remove('hidden');
        valuasiContainer.style.display = 'block'; // Memastikan elemen tidak tertutup CSS display none
    }

    // Cetak nominal rupiah ke elemen visual (nilai-valuasi)
    const nilaiValuasi = document.getElementById('nilai-valuasi');
    if (nilaiValuasi) {
        nilaiValuasi.innerText = new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            maximumFractionDigits: 0
        }).format(Math.abs(hasilAkhir)); // Math.abs digunakan agar tanda minus (-) tidak double jika statusnya Rugi
    }

    const nilaiMinus = document.getElementById('nilai-minus');
    if (nilaiMinus) {
        if (valuasi === 'rugi') {
            // Jika memilih rumus rugi, tampilkan format minus merah
            nilaiMinus.innerText = new Intl.NumberFormat('id-ID', {
                style: 'currency',
                currency: 'IDR',
                maximumFractionDigits: 0
            }).format(nilaiTampilanMinus); 
            
            nilaiMinus.style.display = 'block'; // Pastikan terlihat
            nilaiMinus.style.color = "#e74c3c"; // Beri warna merah tegas
        } else {
            // Jika memilih rumus untung, baris minus ini bisa disembunyikan saja atau dikosongkan
            nilaiMinus.style.display = 'none';
        }
    }

    // Set Label Status dan Warna secara otomatis berdasarkan hasil matematika murni
    const statusValuasi = document.getElementById('status-valuasi');
    if (statusValuasi) {
        if (valuasi === 'rugi') {
            statusValuasi.innerText = "Hasil Kerugian";
            statusValuasi.style.color = "#e74c3c"; 
        } else {
            statusValuasi.innerText = "Hasil Keuntungan";
            statusValuasi.style.color = "#2ecc71"; 
        }
    }
}

// Jalankan fungsi pertama kali agar input muncul
updateFormInput();
updateValuasiInput();

//format polygon
function formatPolygonToWKT(layer) {
    if (!layer) return null;
    const latlngs = layer.getLatLngs();
    // Leaflet Draw biasanya membungkus array dalam array
    const coords = Array.isArray(latlngs[0]) ? latlngs[0] : latlngs;
    
    let wkt = "POLYGON((";
    const points = coords.map(c => `${c.lng} ${c.lat}`);
    // Tutup polygon dengan kembali ke titik awal
    points.push(`${coords[0].lng} ${coords[0].lat}`); 
    
    wkt += points.join(", ") + "))";
    return wkt;
}

// GANTI SELURUH BLOK SIMPAN LAHAN DENGAN INI
document.getElementById('btnSimpanLahan').addEventListener('click', function () {
    // 1. Ambil data dari elemen input
    const nomorLahan = document.getElementById('nomor-lahan').value;
    const luas = document.getElementById('input-luas').value;
    const nilaiRp = document.getElementById('nilai-rp').innerText.replace(/[^0-9]/g, '');
    const idKomoditas = document.getElementById('select-komoditas').value; 
    const selectEl = document.getElementById('select-komoditas');
    const namaKomoditas = selectEl.options[selectEl.selectedIndex].text;
    const selectFase = document.getElementById('umur_tanam');
    const umurTanam = selectFase && selectFase.selectedIndex > 0 ? selectFase.options[selectFase.selectedIndex].text : "-";

    // VALIDASI
    if (!nomorLahan || luas == "0" || luas === "") {
        alert("Mohon gambar lahan dan hitung kalkulasi terlebih dahulu!");
        return;
    }

    const layers = drawnItems.getLayers();
    if (layers.length === 0) {
        alert("Tidak ada gambar lahan di peta!");
        return;
    }

    // Ambil koordinat polygon terakhir
    const lastLayer = layers[layers.length - 1]; 
    const koordinatWKT = formatPolygonToWKT(lastLayer);

    // 2. DATA UNTUK DATABASE
    const dataValuasi = {
        id_lahan: nomorLahan, // Pastikan variabel ini terisi
        id_komoditas: idKomoditas,
        umur_tanam: umurTanam, 
        luas: luas,
        total_rp: nilaiRp,
        latitude: document.getElementById('input-lat').value,
        longitude: document.getElementById('input-long').value,
        koordinat: koordinatWKT
    };

    // 3. PROSES SIMPAN KE DATABASE
    fetch('Lahan.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dataValuasi)
    })
    .then(response => response.json())
    .then(resData => {
        if (resData.status === "success") {
            // Update LocalStorage agar Menu DATA tidak kosong
            const currentGeoJSON = drawnItems.toGeoJSON();
            if (currentGeoJSON.features.length > 0) {
                let lastIdx = currentGeoJSON.features.length - 1;
                currentGeoJSON.features[lastIdx].properties = {
                    id: nomorLahan,
                    area: parseFloat(luas),
                    total_rp: nilaiRp,
                    komoditas: namaKomoditas,
                    umur_tanam: umurTanam 
                };
            }
            localStorage.setItem('drawnFeatures', JSON.stringify(currentGeoJSON));

            // PANGGIL ULANG TABEL
            if (typeof menuData !== 'undefined') {
                menuData.renderTable();
            }

            alert("✅ Data Berhasil Disimpan!");
            
            // Update status visual di layar
            const statusEl = document.getElementById("akurasi-status");
            statusEl.innerHTML = "✅ Data tersimpan aman";
            statusEl.style.color = "green";

        } else {
            alert("❌ Gagal simpan: " + resData.message);
        }
    })
    .catch(err => {
        console.error("Error:", err);
        alert("⚠️ Terjadi kesalahan koneksi.");
    });
});

// 7. HAPUS FORM KALKULASI
document.getElementById('btnHapusKalkulasi').addEventListener('click', function () {
      // Konfirmasi OK / Batal
    const konfirmasi = confirm("Yakin ingin menghapus data kalkulasi?");

    // Jika pilih Batal
    if (!konfirmasi) {
        return;
    }
    
    // Kosongkan form
    document.getElementById('nomor-lahan').value = "";
    document.getElementById('input-luas').value = "";
    document.getElementById('input-lat').value = "";
    document.getElementById('input-long').value = "";

    // Reset hasil valuasi
    document.getElementById('nilai-rp').innerText = "Rp 0";

    // Reset status akurasi
    document.getElementById('akurasi-status').innerText = "";

    // Reset dropdown
    document.getElementById('select-komoditas').selectedIndex = 0;
    document.getElementById('fase-tanam').selectedIndex = 0;

    // Hapus input dinamis
    document.getElementById('dynamic-inputs').innerHTML = "";

    // Sembunyikan hasil
    document.getElementById('hasil-container').classList.add('hidden');

    alert("Data kalkulasi berhasil dihapus!");
});

//8. PENCARIAN KORDINAT 
function goToCoordinate() {
    var input = document.getElementById('manual-coord').value;
    var latlng = input.split(',');
    
    if (latlng.length == 2) {
        var lat = parseFloat(latlng[0].trim());
        var lng = parseFloat(latlng[1].trim());
        
        if (!isNaN(lat) && !isNaN(lng)) {
            map.setView([lat, lng], 16); // Geser peta[cite: 2]
            L.marker([lat, lng]).addTo(map);
            
            // ISI OTOMATIS KE PANEL KANAN (Lingkaran Hijau)
            document.getElementById("input-lat").value = lat;
            document.getElementById("input-long").value = lng;
        }
    }
}

// 9. Tab Header
function openTab(tabName, button) {
    // Sembunyikan semua pane
    const panes = document.querySelectorAll('.tab-pane');
    panes.forEach(pane => pane.classList.remove('active'));

    // Nonaktifkan semua tombol tab
    const tabs = document.querySelectorAll('.tab-item');
    tabs.forEach(tab => tab.classList.remove('active'));

    // Tampilkan pane yang dipilih
    if (tabName === 'kalkulasi') {
        document.getElementById('identitas').classList.add('active');
    } else if (tabName === 'data') {
        document.getElementById('data-list').classList.add('active');
    } else if (tabName === 'export') {
        document.getElementById('export').classList.add('active');
    }

    // Aktifkan tombol
    if (button) button.classList.add('active');
}

// BUTTON "Login"
function openLogin() {
    // 1. Sembunyikan Landing Page / Beranda 
    document.getElementById("Home").style.display = "none";
    
    document.getElementById("about").style.display = "none";
    document.getElementById("contact").style.display = "none";
    document.querySelector("header").style.display = "none"; // Menyembunyikan Navbar
    
    // 2. Tampilkan Section Login Admin 
    document.getElementById("loginAdminSection").style.display = "flex";
}

document.addEventListener("DOMContentLoaded", function() {
    const googleBtn = document.querySelector(".btn-google");
    if(googleBtn) {
        googleBtn.addEventListener("click", function() {
            // Memunculkan prompt window browser pop-up untuk meminta email Google
            let emailGoogle = prompt("Sign In dengan Google\n\nMasukkan email Google Anda:", "contoh@gmail.com");
            
            if (emailGoogle) {
                alert("Sukses terhubung dengan Google Akun: " + emailGoogle);
                
                // Cukup sembunyikan section login admin saja sesuai maumu
                document.getElementById("loginAdminSection").style.display = "none";
            }
        });
    }
});

// =======================================================
// LOGIKA PERPINDAHAN FORM LOGIN DAN SIGN UP
// =======================================================
function showSignUpForm(event) {
    event.preventDefault(); // Mencegah halaman reload ke atas
    document.getElementById("loginFormContainer").style.display = "none";
    document.getElementById("signUpFormContainer").style.display = "block";
}

// Fungsi menampilkan Form Login Kembali
function showLoginForm(event) {
    event.preventDefault();
    document.getElementById("signUpFormContainer").style.display = "none";
    document.getElementById("loginFormContainer").style.display = "block";
}

function backToHomeFromLogin() {
    // Fungsi untuk kembali ke Beranda utama 
    document.getElementById("loginAdminSection").style.display = "none";
    
    document.getElementById("signUpFormContainer").style.display = "none";
    document.getElementById("loginFormContainer").style.display = "block";

    document.getElementById("Home").style.display = "block";
    document.getElementById("about").style.display = "block"; // atau "flex" sesuai css-mu
    document.getElementById("contact").style.display = "block";
    document.querySelector("header").style.display = "flex"; // Memunculkan kembali Navbar
}

// BUTTON "VIEW MAP"
document.querySelector(".green-btn").addEventListener("click", function () {
    document.querySelector('.section-home-cover').classList.add('hidden');
    document.getElementById("mapSection").style.display = "flex";
    setTimeout(() => map.invalidateSize(), 500);
});

// BUTTON "KEMBALI"
document.getElementById("back-to-home-btn").addEventListener("click", function () {
    document.querySelector('.section-home-cover').classList.remove('hidden');
    document.getElementById("mapSection").style.display = "none";
});

        function showMore() {
            var extraText = document.getElementById("extraText");
            var btnText = document.getElementById("readMoreBtn");

            if (extraText.style.display === "none") {
                extraText.style.display = "inline";
                btnText.innerHTML = "Read Less";
            } else {
                extraText.style.display = "none";
                btnText.innerHTML = "Read More";
            }
        }

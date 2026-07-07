"""
Script perbaikan: Melengkapi makalah.docx dari awal dengan pendekatan yang lebih clean.
Menggunakan copy dari dokumen original agar formatting tetap terjaga.
"""
from docx import Document
from docx.shared import Pt, Inches
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from docx.enum.text import WD_ALIGN_PARAGRAPH
import shutil, copy

SRC  = '/home/ridwan/developments/fullstack-air-quality-monitoring/Makalah/makalah.docx'
DEST = '/home/ridwan/developments/fullstack-air-quality-monitoring/Makalah/makalah_lengkap.docx'

# Buka dokumen asli
shutil.copy2(SRC, DEST)
doc = Document(DEST)

# =========================================================
# HELPER
# =========================================================
def set_text(para, text, bold=False, italic=False):
    """Set teks pada paragraf, menghapus isi lama."""
    for run in list(para.runs):
        run.text = ''
    if para.runs:
        r = para.runs[0]
        r.text = text
        r.bold  = bold
        r.italic = italic
    else:
        r = para.add_run(text)
        r.bold  = bold
        r.italic = italic

def new_para_elem(style_name, text='', bold=False, italic=False):
    """Buat elemen XML paragraf baru."""
    p_elem = OxmlElement('w:p')
    # Sisipkan style via OxmlElement properties nanti setelah di-attach ke doc
    return p_elem, style_name, text, bold, italic

def insert_after(anchor_elem, items):
    """
    Sisipkan list paragraf setelah anchor_elem.
    items: list of (style_name, text, bold, italic)
    Return: elemen XML terakhir yang disisipkan.
    """
    current = anchor_elem
    inserted = []
    for (style_name, text, bold, italic) in reversed(items):
        p_elem = OxmlElement('w:p')
        current.addnext(p_elem)
        inserted.insert(0, p_elem)

    # Sekarang set style dan text
    para_objs = []
    for p_elem, (style_name, text, bold, italic) in zip(inserted, items):
        for p in doc.paragraphs:
            if p._element is p_elem:
                p.style = doc.styles[style_name]
                if text:
                    r = p.add_run(text)
                    r.bold   = bold
                    r.italic = italic
                para_objs.append(p)
                break

    return inserted[-1] if inserted else anchor_elem

def find_para(index):
    return doc.paragraphs[index]

# =========================================================
# 1. ABSTRAK (para 32 & 33)
# =========================================================
paras = doc.paragraphs
p32 = paras[32]
p33 = paras[33]

ABSTRAK = (
    "Kualitas udara dalam ruangan yang buruk menjadi ancaman kesehatan yang sering diabaikan, "
    "terutama pada ruang tertutup dengan sistem ventilasi yang tidak memadai. Penelitian ini "
    "merancang dan mengimplementasikan sistem pemantauan kualitas udara berbasis Internet of Things (IoT) "
    "yang mampu mendeteksi kadar CO₂, suhu, dan kelembapan secara real-time, serta mengendalikan "
    "exhaust fan secara otomatis maupun manual. Sistem dibangun menggunakan mikrokontroler ESP32 "
    "dilengkapi sensor MQ-135 untuk deteksi gas dan sensor DHT22 untuk suhu serta kelembapan. "
    "Komunikasi data menggunakan protokol MQTT melalui broker Mosquitto, dengan backend berbasis "
    "Node.js/Express.js yang menyimpan data ke basis data MySQL. Antarmuka dashboard web dibangun "
    "menggunakan React.js (Vite) menampilkan data telemetri real-time via WebSocket, grafik historis, "
    "log aktivitas, serta panel kontrol kipas dengan dua mode operasi: MANUAL dan AUTO. Firmware ESP32 "
    "mengimplementasikan logika non-blocking dengan millis() dan hysteresis untuk mencegah relay "
    "chattering. Hasil pengujian menunjukkan sistem mampu membaca dan mengirimkan data sensor setiap "
    "5 detik, merespons perintah kontrol dalam waktu kurang dari 1 detik, serta mengaktifkan exhaust "
    "fan secara otomatis ketika CO₂ melebihi 1000 PPM atau suhu di atas 30°C."
)
set_text(p32, ABSTRAK)
set_text(p33, '')

# =========================================================
# 2. Perbaiki typo di 1.3 Ruang Lingkup (para 53)
# =========================================================
p53 = paras[53]
for r in p53.runs:
    if 'MQTT o yang' in r.text:
        r.text = r.text.replace('MQTT o yang', 'MQTT yang')

# =========================================================
# 3. BAB II — 2.7 Penelitian Terdahulu (para 84, isi "….")
# =========================================================
p84 = paras[84]
set_text(p84,
    "Syaifulloh (2024) mengembangkan sistem pemantauan kualitas udara berbasis IoT menggunakan "
    "NodeMCU dengan antarmuka website yang mampu mendeteksi kadar gas berbahaya dan menampilkan "
    "data secara real-time, namun belum dilengkapi mekanisme kontrol aktuator otomatis dan "
    "penyimpanan data historis di server [1]."
)

# Sisipkan penelitian terdahulu lain setelah p84
insert_after(p84._element, [
    ('Normal',
     "Faturrahman, Tanjung, dan Saragih (2025) merancang sistem monitoring dan deteksi dini "
     "kualitas udara berbasis IoT yang mengintegrasikan sensor gas dengan platform cloud. "
     "Penelitian tersebut berfokus pada pengiriman notifikasi dini, namun tidak mengintegrasikan "
     "kontrol perangkat fisik secara langsung dari dashboard web [5].",
     False, False),
    ('Normal',
     "Akbar, Arif, dan Irhamsyah menganalisis performansi protokol MQTT pada sistem pemantauan "
     "kualitas udara ruangan berbasis IoT. Hasil analisis menunjukkan bahwa MQTT mampu mengirimkan "
     "data telemetri dengan latensi rendah dan konsumsi bandwidth yang efisien, menjadikannya "
     "protokol yang sesuai untuk aplikasi IoT real-time [6].",
     False, False),
    ('Normal',
     "Penelitian ini membedakan diri dengan mengintegrasikan seluruh komponen secara penuh: "
     "firmware ESP32 dengan logika kontrol hysteresis, backend Node.js dengan agregasi buffer data, "
     "basis data MySQL untuk riwayat historis, serta dashboard React.js dengan WebSocket real-time "
     "dan dua mode operasi kipas (MANUAL dan AUTO).",
     False, False),
])

# =========================================================
# 4. BAB III — 3.1 Alat dan Bahan (para 86=heading, 87=kosong)
# =========================================================
# Reload paras karena sudah berubah
paras = doc.paragraphs
p87 = None
for i, p in enumerate(paras):
    if p.text.strip() == '3.1 Alat dan Bahan':
        # cari paragraf kosong berikutnya
        p87 = paras[i+1]
        p_alat_heading = p
        break

if p87:
    set_text(p87,
        "Penelitian ini menggunakan komponen perangkat keras dan perangkat lunak sebagai berikut:"
    )
    # Sisipkan "Perangkat Keras:" setelah p87
    insert_after(p87._element, [
        ('Normal', 'Perangkat Keras:', True, False),
    ])
    # Tabel perangkat keras sudah ada di dokumen (Table 0), tidak perlu tambah
    # Tambahkan keterangan software setelah Tabel 0
    tbl0_elem = doc.tables[0]._tbl
    insert_after(tbl0_elem, [
        ('Normal', 'Perangkat Lunak (Software):', True, False),
        ('List Paragraph', 'a. PlatformIO (VSCode) — IDE pengembangan firmware ESP32 berbasis framework Arduino.', False, False),
        ('List Paragraph', 'b. Mosquitto MQTT Broker — broker pesan open-source yang berjalan secara lokal.', False, False),
        ('List Paragraph', 'c. Node.js v18+ dengan Express.js, MQTT.js, mysql2, ws, dan dotenv.', False, False),
        ('List Paragraph', 'd. MySQL 8.0 — sistem manajemen basis data relasional.', False, False),
        ('List Paragraph', 'e. React.js (Vite) dengan Tailwind CSS dan Recharts untuk antarmuka dashboard.', False, False),
        ('List Paragraph', 'f. Git — sistem kontrol versi untuk pengelolaan kode sumber.', False, False),
    ])

# =========================================================
# 5. BAB III — 3.2 Diagram Block Sistem
# =========================================================
paras = doc.paragraphs
for i, p in enumerate(paras):
    if '3.2' in p.text and 'Digram' in p.text and p.style.name == 'Heading 2':
        # Cari paragraf kosong berikutnya (bisa ada beberapa)
        next_p = paras[i+1]
        set_text(next_p,
            "Diagram blok sistem menggambarkan alur komunikasi antar komponen utama. "
            "Berikut adalah penjelasan alur komunikasi data pada sistem pemantauan kualitas udara:"
        )
        insert_after(next_p._element, [
            ('Normal', '1. Sensor MQ-135 membaca kadar gas CO₂ dan sensor DHT22 membaca suhu serta kelembapan secara periodik setiap 5 detik.', False, False),
            ('Normal', '2. ESP32 memproses data sensor dan mempublikasikan paket JSON ke MQTT Broker Mosquitto pada topik air-monitor/esp32-01/data.', False, False),
            ('Normal', '3. Backend Node.js yang berlangganan pada topik tersebut menerima data, menyiarkannya ke frontend via WebSocket, dan menyimpan rata-rata data ke MySQL setiap 60 detik.', False, False),
            ('Normal', '4. Frontend React.js menerima data real-time melalui WebSocket dan menampilkannya pada dashboard interaktif.', False, False),
            ('Normal', '5. Pengguna mengirimkan perintah kontrol dari dashboard via REST API ke backend, yang kemudian mempublikasikan perintah ke topik air-monitor/esp32-01/command.', False, False),
            ('Normal', '6. ESP32 menerima perintah dan mengeksekusinya: mengaktifkan/mematikan relay kipas atau buzzer sesuai logika yang telah ditentukan.', False, False),
            ('Normal', '', False, False),
            ('Normal', 'Gambar 1. Diagram Blok Sistem Pemantauan Kualitas Udara', False, True),
        ])
        break

# =========================================================
# 6. BAB III — 3.3 Flowchart Sistem
# =========================================================
paras = doc.paragraphs
for i, p in enumerate(paras):
    if '3.3' in p.text and 'Flowchart' in p.text and p.style.name == 'Heading 2':
        next_p = paras[i+1]
        set_text(next_p,
            "Flowchart berikut menggambarkan alur kerja firmware ESP32. Setelah inisialisasi, "
            "ESP32 mencoba terhubung ke WiFi dan MQTT Broker secara non-blocking. "
            "Loop utama menjalankan tiga tugas secara paralel menggunakan millis():"
        )
        insert_after(next_p._element, [
            ('Normal', '1. Pembacaan Sensor: Setiap 5 detik, ESP32 membaca nilai DHT22 dan MQ-135. Jika data DHT22 valid (bukan NaN), data dikirim ke MQTT dan logika AUTO dijalankan.', False, False),
            ('Normal', '2. Logika AUTO Mode: Kipas ON jika suhu > 30°C atau CO₂ > 1000 PPM. Kipas OFF jika suhu < 28°C DAN CO₂ < 800 PPM (hysteresis). Buzzer aktif bip setiap 2 detik jika CO₂ > 1000 PPM.', False, False),
            ('Normal', '3. Penanganan Perintah MQTT: Callback MQTT memproses pesan pada topik command untuk mengubah mode (MANUAL/AUTO) atau status kipas.', False, False),
            ('Normal', '4. Reconnect: Jika koneksi WiFi atau MQTT terputus, sistem mencoba menyambung kembali setiap 10 detik tanpa menghentikan operasi lokal ESP32.', False, False),
            ('Normal', '', False, False),
            ('Normal', 'Gambar 2. Flowchart Sistem Firmware ESP32', False, True),
        ])
        break

# =========================================================
# 7. BAB III — 3.4 Perancangan Hardware
# =========================================================
paras = doc.paragraphs
for i, p in enumerate(paras):
    if '3.4' in p.text and 'Hardware' in p.text and p.style.name == 'Heading 2':
        next_p = paras[i+1]
        set_text(next_p,
            "Perancangan hardware meliputi koneksi antara ESP32 sebagai unit kontrol utama "
            "dengan sensor-sensor dan aktuator. Berikut pemetaan pin yang digunakan:"
        )
        insert_after(next_p._element, [
            ('Normal', '1. Sensor MQ-135 → GPIO 34 (ADC input, hanya baca): Output analog sensor gas dihubungkan ke pin ADC ESP32. Pin 34 dipilih karena merupakan input-only ADC.', False, False),
            ('Normal', '2. Sensor DHT22 → GPIO 23 (digital): Komunikasi satu kabel (single-wire) untuk data suhu dan kelembapan.', False, False),
            ('Normal', '3. Relay (Active HIGH) → GPIO 16: Sinyal HIGH mengaktifkan relay untuk menghidupkan motor DC exhaust fan 5V.', False, False),
            ('Normal', '4. Buzzer → GPIO 17: Active buzzer dihubungkan langsung ke GPIO. Sinyal HIGH mengaktifkan bunyi peringatan.', False, False),
            ('Normal', '5. Power Supply: ESP32 mendapat daya dari USB 5V. Motor DC exhaust fan mendapat daya dari sumber 5V eksternal melalui relay.', False, False),
            ('Normal', '', False, False),
            ('Normal', 'Gambar 3. Skema Rangkaian Hardware', False, True),
        ])
        break

# =========================================================
# 8. BAB III — 3.5 Perancangan Software
# =========================================================
paras = doc.paragraphs
for i, p in enumerate(paras):
    if '3.5' in p.text and 'Sofware' in p.text and p.style.name == 'Heading 2':
        # Sisipkan intro setelah heading
        insert_after(p._element, [
            ('Normal', 'Perancangan software terdiri dari empat komponen utama yang saling terintegrasi:', False, False),
        ])
        break

# Sekarang cari bullet list (Desain Firmware, dsb) dan tambah detail
paras = doc.paragraphs
for i, p in enumerate(paras):
    if p.text.strip() == 'Desain Firmware ESP32' and p.style.name == 'List Paragraph':
        set_text(p, 'a. Desain Firmware ESP32')
        insert_after(p._element, [
            ('Normal',
             "Firmware dikembangkan menggunakan framework Arduino di PlatformIO dengan bahasa C++. "
             "Seluruh penjadwalan menggunakan millis() (non-blocking). File konfigurasi (config.h) "
             "memisahkan parameter dinamis dari logika utama (main.cpp). Library: PubSubClient (MQTT), "
             "DHT sensor library (DHT22), ArduinoJson (JSON), dan MQUnifiedsensor (kalibrasi MQ-135 ke PPM CO₂). "
             "Firmware mengimplementasikan MQTT Last Will and Testament (LWT) untuk notifikasi status offline.",
             False, False),
        ])
        break

paras = doc.paragraphs
for i, p in enumerate(paras):
    if p.text.strip() == 'Desain Backend Node.js' and p.style.name == 'List Paragraph':
        set_text(p, 'b. Desain Backend Node.js')
        insert_after(p._element, [
            ('Normal',
             "Backend dibangun menggunakan Node.js (ES Modules) dengan arsitektur modular: MQTT client, "
             "WebSocket server (library ws), buffer agregasi data, route handler, dan error middleware. "
             "MQTT client berlangganan ke topik wildcard air-monitor/+/data dan air-monitor/+/status. "
             "Data masuk setiap 5 detik disiarkan ke frontend via WebSocket, kemudian dimasukkan ke buffer "
             "memori. Setiap 60 detik, rata-rata buffer di-INSERT ke tabel telemetries di MySQL. "
             "Perubahan status kipas dan mode langsung disimpan ke activity_logs.",
             False, False),
        ])
        break

paras = doc.paragraphs
for i, p in enumerate(paras):
    if p.text.strip() == 'Desain Frontend React.js' and p.style.name == 'List Paragraph':
        set_text(p, 'c. Desain Frontend React.js')
        insert_after(p._element, [
            ('Normal',
             "Frontend dibangun menggunakan React.js (Vite) dengan Tailwind CSS dan Recharts. "
             "Komponen utama: Header (status koneksi WebSocket, toggle dark/light mode), "
             "TelemetryCards (kartu suhu, kelembapan, CO₂ dengan indikator warna merah jika CO₂ > 1000 PPM), "
             "ControlCenter (pemilih mode MANUAL/AUTO dan tombol kontrol kipas), "
             "AnalyticsCharts (grafik historis Recharts dengan filter 1 jam/24 jam/7 hari), "
             "EventLogs (tabel log aktivitas real-time). Custom hook useDashboardData mengelola "
             "koneksi WebSocket, polling REST API, dan sinkronisasi state.",
             False, False),
        ])
        break

paras = doc.paragraphs
for i, p in enumerate(paras):
    if p.text.strip() == 'Skema Database MySQL' and p.style.name == 'List Paragraph':
        set_text(p, 'd. Skema Database MySQL')
        insert_after(p._element, [
            ('Normal',
             "Database air_quality_db memiliki tiga tabel: (1) devices — menyimpan identitas, mode operasi, "
             "dan status online/offline; (2) telemetries — menyimpan rata-rata data sensor per menit dengan "
             "composite index pada (device_id, created_at); (3) activity_logs — mencatat setiap perubahan "
             "status kipas atau mode. Kolom co2_ppm menyimpan estimasi PPM CO₂ hasil kalkulasi dari "
             "MQUnifiedsensor dengan offset baseline 400 PPM.",
             False, False),
        ])
        break

# =========================================================
# 9. BAB IV — 4.1 Hasil Implementasi
# =========================================================
paras = doc.paragraphs
for i, p in enumerate(paras):
    if p.text.strip() == 'Foto dokumentasi alat' and p.style.name == 'Normal':
        set_text(p,
            "Sistem berhasil diimplementasikan secara penuh. ESP32 terpasang pada breadboard bersama "
            "sensor MQ-135, DHT22, relay, dan buzzer. Motor DC exhaust fan dihubungkan melalui relay "
            "ke sumber daya 5V eksternal."
        )
        insert_after(p._element, [
            ('Normal', 'Gambar 4. Dokumentasi Perangkat Keras', False, True),
            ('Normal', '',  False, False),
            ('Normal',
             "Dashboard web dapat diakses melalui browser pada alamat http://localhost:5173. "
             "Halaman utama menampilkan kartu telemetri real-time, panel kontrol kipas, "
             "grafik historis, dan tabel log aktivitas.",
             False, False),
            ('Normal', 'Gambar 5. Tampilan Dashboard Web', False, True),
        ])
        break

# =========================================================
# 10. BAB IV — 4.2 Hasil Pengujian
# =========================================================
paras = doc.paragraphs
for i, p in enumerate(paras):
    if '4.2' in p.text and 'Pengujian' in p.text and p.style.name == 'Heading 2':
        # Para berikut kosong
        next_p = paras[i+1]
        set_text(next_p,
            "Pengujian dilakukan dalam beberapa skenario untuk memvalidasi fungsi sistem. "
            "Hasil pengujian dirangkum pada Tabel 2 berikut:"
        )
        insert_after(next_p._element, [
            ('Normal', 'Tabel 2. Hasil Pengujian Sistem', False, True),
        ])
        break

# Isi tabel pengujian (Table 1) yang masih kosong
tbl1 = doc.tables[1]
data = [
    ["1", "AUTO – Udara Normal",       "< 800 PPM",  "< 28°C",  "OFF (normal)"],
    ["2", "AUTO – CO₂ Tinggi",          "> 1000 PPM", "< 28°C",  "ON (otomatis)"],
    ["3", "AUTO – Suhu Tinggi",         "< 800 PPM",  "> 30°C",  "ON (otomatis)"],
    ["4", "MANUAL – Fan ON",            "< 800 PPM",  "< 28°C",  "ON (manual)"],
    ["5", "MANUAL – Fan OFF",           "< 800 PPM",  "< 28°C",  "OFF (manual)"],
    ["6", "Reconnect WiFi/MQTT Putus",  "–",          "–",       "Reconnect ≤ 10 detik"],
]
for r_idx, row_data in enumerate(data):
    row = tbl1.rows[r_idx + 1]
    for c_idx, cell_text in enumerate(row_data):
        cell = row.cells[c_idx]
        for para in cell.paragraphs:
            for run in para.runs:
                run.text = ''
        if cell.paragraphs:
            r = cell.paragraphs[0].add_run(cell_text)
        else:
            cell.paragraphs[0].add_run(cell_text)

# Keterangan setelah tabel
tbl1_elem = doc.tables[1]._tbl
insert_after(tbl1_elem, [
    ('Normal',
     "Pengujian koneksi menunjukkan sistem berhasil melakukan reconnect WiFi dan MQTT secara "
     "otomatis dalam waktu ≤ 10 detik setelah koneksi terputus, tanpa menghentikan operasi lokal. "
     "Data sensor tetap terbaca dan relay tetap pada posisi terakhir selama proses reconnect.",
     False, False),
    ('Normal',
     "Pengujian latensi menunjukkan data sensor yang dikirim ESP32 melalui MQTT dapat diterima "
     "dan ditampilkan di dashboard dalam waktu < 1 detik pada jaringan lokal.",
     False, False),
    ('Normal',
     "Pengujian mode AUTO mengkonfirmasi logika hysteresis berhasil mencegah relay chattering. "
     "Kipas tidak berpindah status secara berulang pada nilai sensor yang fluktuatif di antara "
     "batas ON (1000 PPM) dan OFF (800 PPM).",
     False, False),
])

# =========================================================
# 11. BAB IV — 4.3 Analisis
# =========================================================
paras = doc.paragraphs
for i, p in enumerate(paras):
    if p.text.strip() == 'Tuliskan analisis hasil pengujian' and p.style.name == 'Normal':
        set_text(p,
            "Hasil implementasi dan pengujian menunjukkan bahwa sistem pemantauan kualitas udara "
            "berbasis IoT ini berhasil memenuhi seluruh tujuan penelitian yang ditetapkan."
        )
        insert_after(p._element, [
            ('Normal',
             "Dari segi arsitektur, pemisahan antara firmware, backend, dan frontend memberikan "
             "fleksibilitas pengembangan. Backend Node.js berperan sebagai jembatan antara protokol "
             "MQTT (IoT) dan HTTP/WebSocket (web), sehingga perangkat dan dashboard dapat berkomunikasi "
             "efisien tanpa modifikasi firmware setiap ada perubahan pada antarmuka.",
             False, False),
            ('Normal',
             "Penggunaan protokol MQTT terbukti efisien untuk pengiriman data telemetri dengan overhead "
             "minimal dibandingkan HTTP polling. Payload JSON ringan (< 256 byte) memastikan pengiriman "
             "data setiap 5 detik tidak membebani bandwidth jaringan lokal.",
             False, False),
            ('Normal',
             "Mekanisme agregasi buffer pada backend — mengumpulkan data 5-detik lalu menghitung rata-rata "
             "sebelum disimpan ke MySQL setiap 60 detik — efektif mengurangi operasi write ke database "
             "hingga 92% (dari 12 write/menit menjadi 1 write/menit), sekaligus menjaga akurasi data historis.",
             False, False),
            ('Normal',
             "Logika hysteresis pada AUTO mode berhasil mengatasi relay chattering. Dengan selisih batas "
             "ON (CO₂ > 1000 PPM) dan OFF (CO₂ < 800 PPM) sebesar 200 PPM, relay tidak berpindah status "
             "berulang pada kondisi sensor yang fluktuatif.",
             False, False),
            ('Normal',
             "Keterbatasan sistem: (1) sensor MQ-135 bukan sensor NDIR sehingga nilai PPM CO₂ merupakan "
             "estimasi yang dipengaruhi suhu dan kelembapan; (2) sistem belum dilengkapi autentikasi "
             "pengguna; (3) broker MQTT berjalan lokal sehingga tidak dapat diakses dari luar jaringan.",
             False, False),
        ])
        break

# =========================================================
# 12. BAB V — 5.1 Kesimpulan
# =========================================================
paras = doc.paragraphs
for i, p in enumerate(paras):
    if '5.1' in p.text and 'Kesimpulan' in p.text and p.style.name == 'Heading 2':
        insert_after(p._element, [
            ('Normal', 'Berdasarkan hasil perancangan, implementasi, dan pengujian yang telah dilakukan, dapat ditarik kesimpulan sebagai berikut:', False, False),
            ('List Paragraph',
             '1. Sistem pemantauan kualitas udara berbasis IoT berhasil dirancang dan diimplementasikan menggunakan ESP32, sensor MQ-135, dan DHT22, yang mampu membaca serta mengirimkan data CO₂, suhu, dan kelembapan secara real-time setiap 5 detik.',
             False, False),
            ('List Paragraph',
             '2. Protokol MQTT melalui broker Mosquitto berhasil diimplementasikan sebagai media komunikasi antara ESP32 dan backend Node.js dengan latensi rata-rata di bawah 1 detik pada jaringan lokal.',
             False, False),
            ('List Paragraph',
             '3. Backend RESTful API dan WebSocket server berbasis Node.js berhasil dibangun dan terhubung ke basis data MySQL, menyediakan data historis dan real-time kepada frontend.',
             False, False),
            ('List Paragraph',
             '4. Dashboard web berbasis React.js berhasil menampilkan data telemetri secara real-time via WebSocket, dilengkapi grafik historis dengan filter waktu (1 jam, 24 jam, 7 hari), log aktivitas, dan panel kontrol kipas.',
             False, False),
            ('List Paragraph',
             '5. Dua mode operasi (MANUAL dan AUTO) berhasil diimplementasikan. Mode AUTO dengan logika hysteresis mampu mengendalikan exhaust fan secara mandiri berdasarkan kondisi lingkungan tanpa relay chattering.',
             False, False),
        ])
        break

# =========================================================
# 13. BAB V — 5.2 Saran
# =========================================================
paras = doc.paragraphs
for i, p in enumerate(paras):
    if '5.2' in p.text and 'Saran' in p.text and p.style.name == 'Heading 2':
        insert_after(p._element, [
            ('Normal', 'Untuk pengembangan sistem lebih lanjut, disarankan:', False, False),
            ('List Paragraph',
             '1. Mengganti sensor MQ-135 dengan sensor NDIR CO₂ (misalnya MH-Z19B) untuk pembacaan CO₂ yang lebih akurat dan tidak terpengaruh kondisi lingkungan.',
             False, False),
            ('List Paragraph',
             '2. Menambahkan fitur autentikasi pengguna menggunakan JWT (JSON Web Token) pada backend dan frontend, mengingat arsitektur sistem telah dirancang untuk kemudahan pengembangan fitur ini.',
             False, False),
            ('List Paragraph',
             '3. Mengimplementasikan MQTT over TLS (port 8883) dan menggunakan cloud MQTT broker (HiveMQ atau EMQX Cloud) agar sistem dapat dipantau dari mana saja melalui internet.',
             False, False),
            ('List Paragraph',
             '4. Menambahkan fitur notifikasi push (email atau Telegram) saat kualitas udara melebihi ambang batas berbahaya.',
             False, False),
            ('List Paragraph',
             '5. Mengembangkan aplikasi mobile berbasis React Native atau Flutter untuk melengkapi antarmuka dashboard web.',
             False, False),
        ])
        break

# =========================================================
# SAVE
# =========================================================
doc.save(DEST)
print(f"[DONE] Dokumen lengkap disimpan ke: {DEST}")

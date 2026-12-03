import {
  Role,
  KostGender,
  VerificationStatus,
  FacilityCategory,
  NotificationType,
  InspectionCriterion,
} from "@prisma/client";
import { createPrismaClient } from "../src/lib/createPrismaClient";

const prisma = createPrismaClient();

/**
 * Menghitung jarak permukaan bumi (meter) menggunakan rumus Haversine.
 * Dikalikan faktor rute jalan 1.25 agar mendekati jarak tempuh riil di gang/jalan Sekaran.
 */
function calculateDistanceMetrics(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) {
  const R = 6371000; // Radius bumi dalam meter
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const straightMeters = R * c;
  const distanceMeters = Math.round(straightMeters * 1.25);

  const walkMinutes = Math.max(1, Math.round(distanceMeters / 75)); // ~4.5 km/jam
  const rideMinutes = Math.max(1, Math.round(distanceMeters / 350)); // ~21 km/jam area kampus

  return { distanceMeters, walkMinutes, rideMinutes };
}

async function main() {
  console.log("Memulai seeding database KlikKost UNNES...");

  // 1. SEED USERS (ADMIN & MAHASISWA)
  const admin = await prisma.user.upsert({
    where: { email: "admin@klikkost.id" },
    update: {},
    create: {
      name: "Tim Inspeksi KlikKost",
      email: "admin@klikkost.id",
      role: Role.ADMIN,
    },
  });

  const student = await prisma.user.upsert({
    where: { email: "mahasiswa@students.unnes.ac.id" },
    update: {},
    create: {
      name: "Nadia Putri",
      email: "mahasiswa@students.unnes.ac.id",
      role: Role.STUDENT,
    },
  });

  // 2. SEED CAMPUS LANDMARKS (UNNES SEKARAN)
  const landmarksData = [
    { code: "GERBANG_UTAMA", name: "Gerbang Utama UNNES", latitude: -7.0507, longitude: 110.3924 },
    { code: "FMIPA", name: "Fakultas MIPA (FMIPA)", latitude: -7.0517, longitude: 110.3948 },
    { code: "FT", name: "Fakultas Teknik (FT)", latitude: -7.0510, longitude: 110.3976 },
    { code: "FEB", name: "Fakultas Ekonomika & Bisnis (FEB)", latitude: -7.0528, longitude: 110.3910 },
    { code: "FIPP", name: "Fakultas Ilmu Pendidikan & Psikologi (FIPP)", latitude: -7.0493, longitude: 110.3916 },
    { code: "FBS", name: "Fakultas Bahasa & Seni (FBS)", latitude: -7.0526, longitude: 110.3965 },
    { code: "FISIP", name: "Fakultas Ilmu Sosial & Ilmu Politik (FISIP)", latitude: -7.0501, longitude: 110.3942 },
    { code: "FIK", name: "Fakultas Ilmu Keolahragaan (FIK)", latitude: -7.0539, longitude: 110.3982 },
    { code: "FH", name: "Fakultas Hukum (FH)", latitude: -7.0496, longitude: 110.3964 },
  ];

  const landmarks = await Promise.all(
    landmarksData.map((lm) =>
      prisma.campusLandmark.upsert({
        where: { code: lm.code },
        update: { name: lm.name, latitude: lm.latitude, longitude: lm.longitude },
        create: lm,
      })
    )
  );

  // 3. SEED MASTER FACILITIES (IKON LUCIDE REACT)
  const facilitiesData = [
    // Fasilitas Gedung (BUILDING)
    { name: "WiFi Cepat", iconName: "Wifi", category: FacilityCategory.BUILDING },
    { name: "Parkir Motor", iconName: "Bike", category: FacilityCategory.BUILDING },
    { name: "Parkir Mobil", iconName: "Car", category: FacilityCategory.BUILDING },
    { name: "Dapur Bersama", iconName: "CookingPot", category: FacilityCategory.BUILDING },
    { name: "CCTV 24 Jam", iconName: "Cctv", category: FacilityCategory.BUILDING },
    { name: "Laundry", iconName: "WashingMachine", category: FacilityCategory.BUILDING },
    { name: "Jemuran", iconName: "Sun", category: FacilityCategory.BUILDING },
    { name: "Ruang Tamu", iconName: "Sofa", category: FacilityCategory.BUILDING },
    // Fasilitas Kamar (ROOM)
    { name: "AC", iconName: "Snowflake", category: FacilityCategory.ROOM },
    { name: "Kamar Mandi Dalam", iconName: "Droplet", category: FacilityCategory.ROOM },
    { name: "Kasur & Dipan", iconName: "Bed", category: FacilityCategory.ROOM },
    { name: "Lemari Pakaian", iconName: "Archive", category: FacilityCategory.ROOM },
    { name: "Meja Belajar", iconName: "Layout", category: FacilityCategory.ROOM },
    { name: "Kipas Angin", iconName: "Fan", category: FacilityCategory.ROOM },
  ];

  const facilities = await Promise.all(
    facilitiesData.map((f) =>
      prisma.facility.upsert({
        where: { name: f.name },
        update: { iconName: f.iconName, category: f.category },
        create: { name: f.name, iconName: f.iconName, category: f.category },
      })
    )
  );

  const facId = (name: string) => facilities.find((f) => f.name === name)?.id;

  // 4. SEED KOST DATA (SEKARAN AREA)
  const kostsData = [
    {
      slug: "kost-green-residence",
      name: "Kost Green Residence",
      description:
        "Kost nyaman dengan lingkungan tenang dan akses dekat kampus. Fasilitas lengkap dengan AC, WiFi cepat, dan kamar mandi dalam. Cocok untuk mahasiswa yang mengutamakan kenyamanan belajar.",
      gender: KostGender.PUTRA,
      address: "Gang Cempaka, Sekaran, Gunungpati, Semarang",
      area: "Sekaran",
      latitude: -7.0517,
      longitude: 110.3903,
      rules: "Jam malam 23:00, tidak boleh menginap tamu lawan jenis, menjaga kebersihan area bersama",
      ownerName: "Bapak Santoso",
      ownerWhatsapp: "6281234567890",
      verificationStatus: VerificationStatus.VERIFIED,
      inspectionScore: 98,
      inspectionSummary:
        "Kamar bersih, ventilasi baik, dan fasilitas sesuai. Air PDAM lancar, WiFi stabil 35 Mbps.",
      buildingFacilities: ["WiFi Cepat", "Parkir Motor", "Dapur Bersama", "CCTV 24 Jam"],
      images: [
        { url: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=900", caption: "Foto Eksterior Kost", isPrimary: true, sortOrder: 0 },
        { url: "https://images.unsplash.com/photo-1615874959474-d609969a20ed?w=900", caption: "Tampilan Kamar", isPrimary: false, sortOrder: 1 },
      ],
      roomTypes: [
        {
          name: "Tipe AC + KM Dalam",
          priceMonthly: 750000,
          sizeDesc: "3x4 m",
          totalRooms: 8,
          availableRooms: 2,
          includeElectric: true,
          facilities: ["AC", "Kamar Mandi Dalam", "Kasur & Dipan", "Lemari Pakaian", "Meja Belajar"],
        },
      ],
      inspectionItems: [
        {
          criterion: InspectionCriterion.KEBERSIHAN_SANITASI,
          isPassed: true,
          note: "Kamar & kamar mandi bersih, tidak ada bau, AC bersih, lantai keramik rapi",
          detailValue: "Baik",
        },
        {
          criterion: InspectionCriterion.ALIRAN_AIR_KUALITAS,
          isPassed: true,
          note: "Air PDAM jernih, debit lancar 15L/menit, water heater berfungsi normal",
          detailValue: "Jernih & lancar",
        },
        {
          criterion: InspectionCriterion.VENTILASI_KELEMBAPAN,
          isPassed: true,
          note: "Jendela besar 2 arah, sirkulasi udara baik, kelembapan normal 65%",
          detailValue: "Baik",
        },
        {
          criterion: InspectionCriterion.KECEPATAN_WIFI,
          isPassed: true,
          note: "Speedtest: 38 Mbps download / 14 Mbps upload, ping 12ms, stabil untuk meeting",
          detailValue: "38 Mbps (Teruji)",
        },
        {
          criterion: InspectionCriterion.VALIDASI_PEMILIK,
          isPassed: true,
          note: "Pemilik Bapak Santoso terverifikasi KTP & NPWP, menjaga kost langsung di lokasi",
          detailValue: "Terverifikasi langsung",
        },
      ],
    },
    {
      slug: "kost-putri-melati",
      name: "Kost Putri Melati",
      description:
        "Kost khusus putri dengan lingkungan nyaman dan aman. Dilengkapi CCTV, akses kunci elektronik, dan ibu kost yang ramah. Dekat gerbang FMIPA.",
      gender: KostGender.PUTRI,
      address: "Gang Melati, Sekaran, Gunungpati, Semarang",
      area: "Sekaran",
      latitude: -7.0512,
      longitude: 110.3903,
      rules: "Jam malam 22:00, tidak boleh menginap tamu laki-laki, dilarok merokok di dalam kamar",
      ownerName: "Ibu Siti",
      ownerWhatsapp: "6281234567891",
      verificationStatus: VerificationStatus.VERIFIED,
      inspectionScore: 96,
      inspectionSummary:
        "Lingkungan bersih dan aman. Fasilitas kamar mandi dalam privat, WiFi memadai untuk kuliah online.",
      buildingFacilities: ["WiFi Cepat", "Parkir Motor", "Dapur Bersama", "CCTV 24 Jam", "Jemuran"],
      images: [
        { url: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=900", caption: "Halaman Depan", isPrimary: true, sortOrder: 0 },
      ],
      roomTypes: [
        {
          name: "Tipe Reguler + KM Dalam",
          priceMonthly: 650000,
          sizeDesc: "3x3 m",
          totalRooms: 12,
          availableRooms: 4,
          includeElectric: false,
          facilities: ["Kasur & Dipan", "Lemari Pakaian", "Meja Belajar", "Kamar Mandi Dalam", "Kipas Angin"],
        },
      ],
    },
    {
      slug: "kost-harmoni-sekaran",
      name: "Kost Harmoni Sekaran",
      description:
        "Kost campur dengan fasilitas lengkap dan lokasi strategis. Akses mudah ke FT dan FMIPA. Ada laundry in-house dan ruang tamu luas.",
      gender: KostGender.CAMPUR,
      address: "Jalan Sekaran Raya, Sekaran, Gunungpati, Semarang",
      area: "Sekaran",
      latitude: -7.0525,
      longitude: 110.3930,
      rules: "Jam malam 23:00, area bersama dijaga kebersihannya, tamu boleh hingga 21:00",
      ownerName: "Bapak Hadi",
      ownerWhatsapp: "6281234567892",
      verificationStatus: VerificationStatus.VERIFIED,
      inspectionScore: 94,
      inspectionSummary:
        "Bangunan terawat dan fasilitas berfungsi. Water heater di setiap kamar, listrik prabayar.",
      buildingFacilities: ["WiFi Cepat", "Parkir Motor", "Dapur Bersama", "CCTV 24 Jam", "Laundry", "Ruang Tamu"],
      images: [
        { url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=900", caption: "Tampilan Luar", isPrimary: true, sortOrder: 0 },
      ],
      roomTypes: [
        {
          name: "Tipe AC + KM Dalam + Water Heater",
          priceMonthly: 850000,
          sizeDesc: "3x4 m",
          totalRooms: 10,
          availableRooms: 1,
          includeElectric: true,
          facilities: ["AC", "Kamar Mandi Dalam", "Kasur & Dipan", "Lemari Pakaian", "Meja Belajar", "Kipas Angin"],
        },
      ],
    },
    {
      slug: "kost-bintang-residence",
      name: "Kost Bintang Residence",
      description:
        "Pilihan kost ekonomis untuk mahasiswa. Meskipun harga terjangkau, tetap dilengkapi kasur, lemari, dan meja belajar. Area parkir motor luas.",
      gender: KostGender.PUTRA,
      address: "Gang Bintang, Sekaran, Gunungpati, Semarang",
      area: "Sekaran",
      latitude: -7.0530,
      longitude: 110.3940,
      rules: "Jam malam 23:30, dilarang memasak di kamar (gunakan dapur bersama), menjaga kebisingan",
      ownerName: "Bapak Joko",
      ownerWhatsapp: "6281234567893",
      verificationStatus: VerificationStatus.VERIFIED,
      inspectionScore: 92,
      inspectionSummary:
        "Kondisi kamar cukup baik. Fasilitas dasar lengkap, cocok untuk mahasiswa penghemat.",
      buildingFacilities: ["Parkir Motor", "Dapur Bersama", "Jemuran"],
      images: [
        { url: "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=900", caption: "Foto Kost", isPrimary: true, sortOrder: 0 },
      ],
      roomTypes: [
        {
          name: "Tipe Standar",
          priceMonthly: 550000,
          sizeDesc: "3x3 m",
          totalRooms: 15,
          availableRooms: 5,
          includeElectric: false,
          facilities: ["Kasur & Dipan", "Lemari Pakaian", "Meja Belajar", "Kipas Angin"],
        },
      ],
    },
    {
      slug: "kost-amanda",
      name: "Kost Amanda",
      description:
        "Kost putri premium dengan kamar luas, AC, kamar mandi dalam, dan water heater. Lingkungan sangat tenang dan aman dengan satpam 24 jam.",
      gender: KostGender.PUTRI,
      address: "Gang Amanda, Sekaran, Gunungpati, Semarang",
      area: "Sekaran",
      latitude: -7.0509,
      longitude: 110.3903,
      rules: "Jam malam 22:00, keamanan ketat, tamu laki-laki tidak diperbolehkan masuk area kamar",
      ownerName: "Ibu Dewi",
      ownerWhatsapp: "6281234567894",
      verificationStatus: VerificationStatus.VERIFIED,
      inspectionScore: 97,
      inspectionSummary:
        "Fasilitas premium lengkap, kebersihan terjaga, WiFi sangat cepat cocok untuk riset/mahasiswa S2.",
      buildingFacilities: ["WiFi Cepat", "Parkir Motor", "Parkir Mobil", "Dapur Bersama", "CCTV 24 Jam", "Jemuran"],
      images: [
        { url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=900", caption: "Eksterior", isPrimary: true, sortOrder: 0 },
      ],
      roomTypes: [
        {
          name: "Tipe Premium AC + KM Dalam + Water Heater",
          priceMonthly: 950000,
          sizeDesc: "4x4 m",
          totalRooms: 6,
          availableRooms: 2,
          includeElectric: true,
          facilities: ["AC", "Kamar Mandi Dalam", "Kasur & Dipan", "Lemari Pakaian", "Meja Belajar", "Kipas Angin"],
        },
      ],
    },
    {
      slug: "kost-pak-budi",
      name: "Kost Pak Budi",
      description:
        "Kost putra sederhana dengan harga terjangkau. Fasilitas dasar: kasur, lemari, meja. Area dapur dan jemuran bersama. Cocok untuk mahasiswa angkatan baru.",
      gender: KostGender.PUTRA,
      address: "Gang Budi, Sekaran, Gunungpati, Semarang",
      area: "Sekaran",
      latitude: -7.0540,
      longitude: 110.3910,
      rules: "Jam malam 23:00, membersihkan kamar sendiri, dilarang bawa alat masak ke kamar",
      ownerName: "Bapak Budi",
      ownerWhatsapp: "6281234567895",
      verificationStatus: VerificationStatus.PENDING,
      inspectionScore: 0,
      inspectionSummary: null,
      buildingFacilities: ["Parkir Motor", "Dapur Bersama", "Jemuran"],
      images: [
        { url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900", caption: "Tampilan Kost", isPrimary: true, sortOrder: 0 },
      ],
      roomTypes: [
        {
          name: "Tipe Ekonomi",
          priceMonthly: 450000,
          sizeDesc: "3x3 m",
          totalRooms: 20,
          availableRooms: 8,
          includeElectric: false,
          facilities: ["Kasur & Dipan", "Lemari Pakaian", "Meja Belajar"],
        },
      ],
    },
    {
      slug: "kost-dahlia",
      name: "Kost Dahlia",
      description:
        "Kost putri dengan kamar bersih dan nyaman. Ibu kost ramah dan membantu mahasiswa baru beradaptasi. Dekat minimarket dan warung makan.",
      gender: KostGender.PUTRI,
      address: "Gang Dahlia, Sekaran, Gunungpati, Semarang",
      area: "Sekaran",
      latitude: -7.0545,
      longitude: 110.3925,
      rules: "Jam malam 22:30, ibu kost menjaga keamanan, tamu wanita boleh hingga 21:00",
      ownerName: "Ibu Dahlia",
      ownerWhatsapp: "6281234567896",
      verificationStatus: VerificationStatus.PENDING,
      inspectionScore: 0,
      inspectionSummary: null,
      buildingFacilities: ["Parkir Motor", "Dapur Bersama", "Jemuran", "Ruang Tamu"],
      images: [
        { url: "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=900", caption: "Halaman", isPrimary: true, sortOrder: 0 },
      ],
      roomTypes: [
        {
          name: "Tipe Standar",
          priceMonthly: 500000,
          sizeDesc: "3x3 m",
          totalRooms: 10,
          availableRooms: 3,
          includeElectric: false,
          facilities: ["Kasur & Dipan", "Lemari Pakaian", "Meja Belajar", "Kipas Angin"],
        },
      ],
    },
    {
      slug: "kost-sari-sekaran",
      name: "Kost Sari Sekaran",
      description:
        "Kost campur dengan harga menengah, fasilitas WiFi dan parkir motor. Lokasi dekat jalan raya akses ojek online mudah.",
      gender: KostGender.CAMPUR,
      address: "Jalan Sari, Sekaran, Gunungpati, Semarang",
      area: "Sekaran",
      latitude: -7.0535,
      longitude: 110.3925,
      rules: "Jam malam 23:00, area bersama dibersihkan bergantian, parkir motor rapi",
      ownerName: "Bapak Sari",
      ownerWhatsapp: "6281234567897",
      verificationStatus: VerificationStatus.PENDING,
      inspectionScore: 0,
      inspectionSummary: null,
      buildingFacilities: ["WiFi Cepat", "Parkir Motor", "Dapur Bersama"],
      images: [
        { url: "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=900", caption: "Foto Depan", isPrimary: true, sortOrder: 0 },
      ],
      roomTypes: [
        {
          name: "Tipe Reguler",
          priceMonthly: 600000,
          sizeDesc: "3x3 m",
          totalRooms: 12,
          availableRooms: 4,
          includeElectric: false,
          facilities: ["Kasur & Dipan", "Lemari Pakaian", "Meja Belajar", "Kipas Angin"],
        },
      ],
    },
    {
      slug: "kost-anggrek",
      name: "Kost Anggrek",
      description:
        "Kost putra dengan lingkungan asri dan tenang. Fasilitas dapur dan jemuran luas. Cocok yang suka masak sendiri.",
      gender: KostGender.PUTRA,
      address: "Gang Anggrek, Sekaran, Gunungpati, Semarang",
      area: "Sekaran",
      latitude: -7.0540,
      longitude: 110.3910,
      rules: "Jam malam 23:00, masak di dapur bersama, menjaga kebersihan halaman",
      ownerName: "Bapak Anggrek",
      ownerWhatsapp: "6281234567898",
      verificationStatus: VerificationStatus.PENDING,
      inspectionScore: 0,
      inspectionSummary: null,
      buildingFacilities: ["Parkir Motor", "Dapur Bersama", "Jemuran"],
      images: [
        { url: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=900", caption: "Halaman Depan Kost", isPrimary: true, sortOrder: 0 },
      ],
      roomTypes: [
        {
          name: "Tipe Standar",
          priceMonthly: 500000,
          sizeDesc: "3x3 m",
          totalRooms: 10,
          availableRooms: 3,
          includeElectric: true,
          facilities: ["Kasur & Dipan", "Lemari Pakaian"],
        },
      ],
    },
    {
      slug: "kost-cempaka",
      name: "Kost Cempaka",
      description:
        "Kost putri nyaman dengan kamar mandi dalam dan AC. Ibu kost peduli kebersihan dan keamanan penghuni.",
      gender: KostGender.PUTRI,
      address: "Gang Cempaka, Sekaran, Gunungpati, Semarang",
      area: "Sekaran",
      latitude: -7.0518,
      longitude: 110.3935,
      rules: "Jam malam 22:00, tidak boleh menginap tamu, AC matikan saat keluar kamar",
      ownerName: "Ibu Cempaka",
      ownerWhatsapp: "6281234567899",
      verificationStatus: VerificationStatus.PENDING,
      inspectionScore: 0,
      inspectionSummary: null,
      buildingFacilities: ["Parkir Motor", "Dapur Bersama", "Jemuran", "CCTV 24 Jam"],
      images: [
        { url: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=900", caption: "Tampilan Kost", isPrimary: true, sortOrder: 0 },
      ],
      roomTypes: [
        {
          name: "Tipe AC + KM Dalam",
          priceMonthly: 700000,
          sizeDesc: "3x4 m",
          totalRooms: 8,
          availableRooms: 2,
          includeElectric: true,
          facilities: ["AC", "Kamar Mandi Dalam", "Kasur & Dipan", "Lemari Pakaian", "Meja Belajar"],
        },
      ],
    },
    {
      slug: "kost-arjuna",
      name: "Kost Arjuna",
      description:
        "Kost putra dengan kamar nyaman dan fasilitas lengkap. Dekat akses ke FT dan FMIPA.",
      gender: KostGender.PUTRA,
      address: "Gang Arjuna, Sekaran, Gunungpati, Semarang",
      area: "Sekaran",
      latitude: -7.0522,
      longitude: 110.3942,
      rules: "Jam malam 23:00, dilarang merokok di kamar, parkir motor di tempat yang disediakan",
      ownerName: "Bapak Arjuna",
      ownerWhatsapp: "6281234567900",
      verificationStatus: VerificationStatus.PENDING,
      inspectionScore: 0,
      inspectionSummary: null,
      buildingFacilities: ["WiFi Cepat", "Parkir Motor", "Dapur Bersama", "Jemuran"],
      images: [
        { url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900", caption: "Foto Kost", isPrimary: true, sortOrder: 0 },
      ],
      roomTypes: [
        {
          name: "Tipe Reguler + WiFi",
          priceMonthly: 650000,
          sizeDesc: "3x3 m",
          totalRooms: 12,
          availableRooms: 5,
          includeElectric: false,
          facilities: ["Kasur & Dipan", "Lemari Pakaian", "Meja Belajar", "Kipas Angin"],
        },
      ],
    },
    {
      slug: "kost-cendana",
      name: "Kost Cendana",
      description:
        "Kost campur dengan lingkungan tenang. Fasilitas dapur dan parkir motor. Harga terjangkau untuk mahasiswa.",
      gender: KostGender.CAMPUR,
      address: "Gang Cendana, Sekaran, Gunungpati, Semarang",
      area: "Sekaran",
      latitude: -7.0550,
      longitude: 110.3940,
      rules: "Jam malam 23:00, area bersama dijaga kebersihannya, tamu hingga 21:00",
      ownerName: "Bapak Cendana",
      ownerWhatsapp: "6281234567901",
      verificationStatus: VerificationStatus.PENDING,
      inspectionScore: 0,
      inspectionSummary: null,
      buildingFacilities: ["Parkir Motor", "Dapur Bersama", "Jemuran"],
      images: [
        { url: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?w=900", caption: "Halaman", isPrimary: true, sortOrder: 0 },
      ],
      roomTypes: [
        {
          name: "Tipe Standar",
          priceMonthly: 750000,
          sizeDesc: "3x3 m",
          totalRooms: 10,
          availableRooms: 4,
          includeElectric: false,
          facilities: ["Kasur & Dipan", "Lemari Pakaian", "Meja Belajar"],
        },
      ],
    },
  ];

  const seededKosts = [];

  for (const data of kostsData) {
    const existing = await prisma.kost.findUnique({ where: { slug: data.slug } });
    if (existing) {
      seededKosts.push(existing);
      continue;
    }

    const minPrice = Math.min(...data.roomTypes.map((r) => r.priceMonthly));
    const totalAvailableRoom = data.roomTypes.reduce((acc, r) => acc + r.availableRooms, 0);

    const createdKost = await prisma.kost.create({
      data: {
        slug: data.slug,
        name: data.name,
        description: data.description,
        gender: data.gender,
        address: data.address,
        area: data.area,
        latitude: data.latitude,
        longitude: data.longitude,
        rules: data.rules,
        ownerName: data.ownerName,
        ownerWhatsapp: data.ownerWhatsapp,
        verificationStatus: data.verificationStatus,
        lastVerifiedAt:
          data.verificationStatus === VerificationStatus.VERIFIED ? new Date() : null,
        minPrice,
        totalAvailableRoom,
        images: {
          create: data.images,
        },
        facilities: {
          create: data.buildingFacilities.map((name) => ({
            facility: { connect: { id: facId(name) } },
          })),
        },
        roomTypes: {
          create: data.roomTypes.map((rt) => ({
            name: rt.name,
            priceMonthly: rt.priceMonthly,
            sizeDesc: rt.sizeDesc,
            totalRooms: rt.totalRooms,
            availableRooms: rt.availableRooms,
            includeElectric: rt.includeElectric,
            facilities: {
              create: rt.facilities.map((name) => ({
                facility: { connect: { id: facId(name) } },
              })),
            },
          })),
        },
        distances: {
          create: landmarks.map((lm) => {
            const metrics = calculateDistanceMetrics(
              data.latitude,
              data.longitude,
              lm.latitude,
              lm.longitude
            );
            return {
              landmarkId: lm.id,
              distanceMeters: metrics.distanceMeters,
              walkMinutes: metrics.walkMinutes,
              rideMinutes: metrics.rideMinutes,
            };
          }),
        },
        ...(data.verificationStatus === VerificationStatus.VERIFIED && {
          inspections: {
            create: {
              inspectorId: admin.id,
              status: VerificationStatus.VERIFIED,
              score: data.inspectionScore,
              summaryNote: data.inspectionSummary,
              items: {
                create: data.inspectionItems ??
                  [
                    {
                      criterion: InspectionCriterion.KEBERSIHAN_SANITASI,
                      isPassed: true,
                      note: "Kamar & kamar mandi bersih, tidak ada bau, AC bersih",
                      detailValue: "Baik",
                    },
                    {
                      criterion: InspectionCriterion.ALIRAN_AIR_KUALITAS,
                      isPassed: true,
                      note: "Air PDAM jernih, debit lancar, water heater berfungsi",
                      detailValue: "Jernih & lancar",
                    },
                    {
                      criterion: InspectionCriterion.VENTILASI_KELEMBAPAN,
                      isPassed: true,
                      note: "Jendela besar, sirkulasi udara baik, tidak lembab",
                      detailValue: "Baik",
                    },
                    {
                      criterion: InspectionCriterion.KECEPATAN_WIFI,
                      isPassed: true,
                      note: "Speedtest: 35 Mbps download / 12 Mbps upload, stabil",
                      detailValue: "35 Mbps (Teruji)",
                    },
                    {
                      criterion: InspectionCriterion.VALIDASI_PEMILIK,
                      isPassed: true,
                      note: "Pemilik terverifikasi KTP & NPWP, menjaga kost langsung",
                      detailValue: "Terverifikasi langsung",
                    },
                  ],
              },
            },
          },
        }),
      },
    });

    seededKosts.push(createdKost);
  }

  // 5. SEED CONTOH ULASAN, TERSIMPAN, & NOTIFIKASI UNTUK MAHASISWA
  const firstKost = seededKosts[0];
  if (firstKost) {
    await prisma.review.upsert({
      where: {
        userId_kostId: { userId: student.id, kostId: firstKost.id },
      },
      update: {},
      create: {
        userId: student.id,
        kostId: firstKost.id,
        rating: 5,
        comment: "Jalan kaki ke FMIPA cuma 4 menit, air lancar, ibu kost ramah banget.",
      },
    });

    await prisma.kost.update({
      where: { id: firstKost.id },
      data: { ratingAvg: 5, reviewCount: 1 },
    });

    await prisma.savedKost.upsert({
      where: {
        userId_kostId: { userId: student.id, kostId: firstKost.id },
      },
      update: {},
      create: {
        userId: student.id,
        kostId: firstKost.id,
      },
    });

    const existingNotif = await prisma.notification.findFirst({
      where: { userId: student.id, type: NotificationType.SYSTEM },
    });

    if (!existingNotif) {
      await prisma.notification.create({
        data: {
          userId: student.id,
          type: NotificationType.SYSTEM,
          title: "Selamat datang di KlikKost UNNES",
          message: "Semua kost berlabel Verified telah melalui inspeksi fisik tim kami.",
          linkUrl: `/kost/${firstKost.slug}`,
        },
      });
    }
  }

  console.log(
    `Seeding selesai: ${landmarks.length} landmark UNNES, ${facilities.length} fasilitas, dan ${seededKosts.length} kost siap digunakan.`
  );
}

main()
  .catch((e) => {
    console.error("Gagal menjalankan seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import pool from './pool.js';
import { initDatabase } from './initDb.js';

const __filename = fileURLToPath(import.meta.url);

// Fixed deterministic UUIDs so seeder is idempotent and easy to reference in testing
const IDS = {
  adminUser: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  petaniDanar: '550e8400-e29b-41d4-a716-446655440000',
  petaniSiti: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',

  plantCabai: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  plantTomat: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
  plantMonstera: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
  plantPadi: 'd4e5f6a7-b8c9-0123-defa-234567890123',

  diagCercospora: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  diagLateBlight: '11111111-2222-4333-8444-555555555555',
  diagKlorosis: '22222222-3333-4444-8555-666666666666',

  schedPemupukan: '9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
  schedPenyiraman: '33333333-4444-4555-8666-777777777777',
  schedPengobatan: '44444444-5555-4666-8777-888888888888',
  schedTomatSiram: '55555555-6666-4777-8888-999999999999',

  catAntraknosa: '3f2504e0-4f89-11d3-9a0c-0305e82c3301',
  catCercospora: '66666666-7777-4888-8999-aaaaaaaaaaaa',
  catLateBlight: '77777777-8888-4999-8aaa-bbbbbbbbbbbb',
  catPowderyMildew: '88888888-9999-4aaa-8bbb-cccccccccccc',
  catFusarium: '99999999-aaaa-4bbb-8ccc-dddddddddddd',
  catKutuKebul: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
};

export async function runSeeder({ reset = false } = {}) {
  const client = await pool.connect();
  try {
    await initDatabase();
    await client.query('BEGIN');

    if (reset) {
      await client.query(
        'TRUNCATE TABLE ai_diagnoses, care_schedules, disease_catalog, plants, users CASCADE'
      );
    }

    const adminHash = await bcrypt.hash('Admin123!', 10);
    const userHash = await bcrypt.hash('Petani123!', 10);

    // 1. Users
    const users = [
      [IDS.adminUser, 'Dr. Agr. Budi Santoso (Pakar)', 'pakar@agrisense.ai', adminHash, 'admin'],
      [IDS.petaniDanar, 'Danar Rohman Rozaqi', 'danar.petani@gmail.com', userHash, 'user'],
      [IDS.petaniSiti, 'Siti Aminah', 'siti.kebun@gmail.com', userHash, 'user'],
    ];

    for (const [id, name, email, passwordHash, role] of users) {
      await client.query(
        `INSERT INTO users (id, name, email, password_hash, role)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [id, name, email, passwordHash, role]
      );
    }

    // 2. Plants
    const plants = [
      [
        IDS.plantCabai,
        IDS.petaniDanar,
        'Cabai Rawit Teras',
        'Capsicum frutescens',
        'Pot Polybag Halaman Belakang',
        '/data/user/0/com.pam.agrisense/files/plant_cabai_01.jpg',
      ],
      [
        IDS.plantTomat,
        IDS.petaniDanar,
        'Tomat Cherry Balkon',
        'Solanum lycopersicum',
        'Pot Gantung Balkon Lantai 2',
        '/data/user/0/com.pam.agrisense/files/plant_tomat_02.jpg',
      ],
      [
        IDS.plantMonstera,
        IDS.petaniDanar,
        'Monstera Deliciosa',
        'Monstera deliciosa',
        'Teras Depan Rumah',
        '/data/user/0/com.pam.agrisense/files/plant_monstera_03.jpg',
      ],
      [
        IDS.plantPadi,
        IDS.petaniSiti,
        'Padi Varietas Ciherang',
        'Oryza sativa',
        'Sawah Blok B2',
        '/data/user/0/com.pam.agrisense/files/plant_padi_04.jpg',
      ],
    ];

    for (const [id, userId, plantName, species, location, localImagePath] of plants) {
      await client.query(
        `INSERT INTO plants (id, user_id, plant_name, species, location, local_image_path)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [id, userId, plantName, species, location, localImagePath]
      );
    }

    // 3. AI Diagnoses
    const diagnoses = [
      [
        IDS.diagCercospora,
        IDS.plantCabai,
        'Bercak Daun Cercospora',
        92.5,
        'Terdapat bercak bulat kecokelatan dengan pusat abu-abu pucat pada daun tua.',
        'Pangkas daun yang terinfeksi parah, kurangi kelembapan berlebih, dan semprot fungisida berbahan aktif mankozeb.',
        true,
        'Diagnosa akurat. Gunakan dosis fungisida 2 gram/liter air pada pagi hari.',
      ],
      [
        IDS.diagLateBlight,
        IDS.plantTomat,
        'Busuk Daun (Late Blight)',
        88.0,
        'Bercak basah berwarna hijau gelap hingga cokelat kehitaman di tepi daun disertai lapisan putih tipis di bawah daun.',
        'Segera buang daun terinfeksi, hindari penyiraman dari atas daun, dan aplikasikan fungisida berbahan aktif klorotalonil.',
        false,
        null,
      ],
      [
        IDS.diagKlorosis,
        IDS.plantMonstera,
        'Klorosis Defisiensi Nitrogen',
        81.4,
        'Daun tua menguning merata mulai dari ujung dan tepi daun sementara tulang daun mulai memudar.',
        'Berikan pupuk NPK seimbang atau pupuk daun tinggi nitrogen sesuai dosis anjuran, serta periksa drainase pot.',
        true,
        'Pastikan media tanam tidak terlalu padat agar penyerapan unsur hara optimal.',
      ],
    ];

    for (const [
      id,
      plantId,
      diseaseName,
      confidenceScore,
      symptoms,
      treatmentRecommendation,
      isVerified,
      expertNotes,
    ] of diagnoses) {
      await client.query(
        `INSERT INTO ai_diagnoses
           (id, plant_id, disease_name, confidence_score, symptoms, treatment_recommendation, is_verified_by_expert, expert_notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO NOTHING`,
        [
          id,
          plantId,
          diseaseName,
          confidenceScore,
          symptoms,
          treatmentRecommendation,
          isVerified,
          expertNotes,
        ]
      );
    }

    // 4. Care Schedules
    const schedules = [
      [
        IDS.schedPemupukan,
        IDS.plantCabai,
        'Pemupukan',
        '2026-12-15',
        false,
        'Berikan pupuk NPK 16-16-16 sebanyak 1 sendok teh dilarutkan dalam 1 liter air.',
      ],
      [
        IDS.schedPenyiraman,
        IDS.plantCabai,
        'Penyiraman',
        '2026-12-11',
        true,
        'Siram secukupnya pada pagi hari di area perakaran (hindari membasahi daun).',
      ],
      [
        IDS.schedPengobatan,
        IDS.plantTomat,
        'Pengobatan',
        '2026-12-12',
        false,
        'Semprot fungisida nabati atau berbahan aktif mankozeb dosis 2g/L pada sore hari.',
      ],
      [
        IDS.schedTomatSiram,
        IDS.plantMonstera,
        'Penyiraman',
        '2026-12-14',
        false,
        'Cek kelembapan media 3 cm teratas sebelum menyiram; lap debu pada permukaan daun.',
      ],
    ];

    for (const [id, plantId, actionType, scheduleDate, isCompleted, notes] of schedules) {
      await client.query(
        `INSERT INTO care_schedules (id, plant_id, action_type, schedule_date, is_completed, notes)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [id, plantId, actionType, scheduleDate, isCompleted, notes]
      );
    }

    // 5. Disease Catalog
    const catalog = [
      [
        IDS.catAntraknosa,
        'Antraknosa (Patek)',
        'Cabai, Tomat, Mangga',
        'Muncul bercak hitam cekung berair pada buah dan daun yang meluas saat musim hujan.',
        'Musnahkan bagian tanaman terinfeksi, atur jarak tanam, dan aplikasikan fungisida propineb atau azoksistrobin.',
        IDS.adminUser,
      ],
      [
        IDS.catCercospora,
        'Bercak Daun Cercospora',
        'Cabai, Tomat, Terung',
        'Bercak bulat kecil dengan tepi cokelat tua dan pusat berwarna abu-abu keputihan menyerupai mata katak.',
        'Sanitasi daun tua yang jatuh, perbaiki sirkulasi udara, dan semprot fungisida mankozeb secara berkala.',
        IDS.adminUser,
      ],
      [
        IDS.catLateBlight,
        'Busuk Daun (Phytophthora infestans)',
        'Tomat, Kentang',
        'Bercak basah hijau keabu-abuan yang cepat menghitam pada daun dan batang saat kelembapan tinggi.',
        'Kurangi penyiraman berlebih, pangkas bagian sakit, dan gunakan fungisida sistemik berbahan aktif simoksanil.',
        IDS.adminUser,
      ],
      [
        IDS.catPowderyMildew,
        'Embun Tepung (Powdery Mildew)',
        'Melon, Timun, Mawar',
        'Lapisan serbuk putih menyerupai tepung pada permukaan atas daun yang menyebabkan daun mengeriting.',
        'Pangkas tunas terinfeksi, tingkatkan paparan sinar matahari pagi, dan semprot sulfur atau fungisida triazol.',
        IDS.adminUser,
      ],
      [
        IDS.catFusarium,
        'Layu Fusarium',
        'Cabai, Pisang, Tomat',
        'Tanaman layu mendadak pada siang hari meski tanah lembap; pangkal batang menunjukkan cincin cokelat saat dibelah.',
        'Cabut dan bakar tanaman terinfeksi agar tidak menular, perbaiki drainase, dan aplikasikan Trichoderma sp. pada media tanam.',
        IDS.adminUser,
      ],
      [
        IDS.catKutuKebul,
        'Serangan Kutu Kebul (Bemisia tabaci)',
        'Cabai, Tomat, Kedelai',
        'Serangga kecil bersayap putih di balik daun, daun mengeriting kekuningan, dan berisiko menularkan virus gemini.',
        'Pasang perangkap likat kuning (yellow sticky trap), semprot minyak nimba (neem oil) atau insektisida abamektin.',
        IDS.adminUser,
      ],
    ];

    for (const [id, diseaseName, hostPlant, symptoms, treatmentGuide, updatedBy] of catalog) {
      await client.query(
        `INSERT INTO disease_catalog (id, disease_name, host_plant, symptoms, treatment_guide, updated_by)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [id, diseaseName, hostPlant, symptoms, treatmentGuide, updatedBy]
      );
    }

    await client.query('COMMIT');
    console.log('Seeder completed successfully.');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const reset = process.argv.includes('--reset');
  runSeeder({ reset })
    .then(() => pool.end())
    .catch((err) => {
      console.error('Seeder failed:', err);
      process.exit(1);
    });
}

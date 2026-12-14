import pool from '../db/pool.js';
import { analyzePlantDisease } from '../services/geminiService.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { isValidUuid, parseBase64Image } from '../utils/validators.js';

const AI_DISCLAIMER =
  'Hasil diagnosa AI dan rekomendasi penanganan bersifat saran awal. Periksa kembali label dosis produk pertanian atau konsultasikan dengan pakar agronomi sebelum aplikasi.';

export const getDiagnoses = asyncHandler(async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const plantId = typeof req.query.plant_id === 'string' ? req.query.plant_id.trim() : '';
  const verified = req.query.verified;

  const conditions = [];
  const params = [];

  if (req.user.role !== 'admin') {
    params.push(req.user.id);
    conditions.push(`p.user_id = $${params.length}`);
  }

  if (plantId) {
    if (!isValidUuid(plantId)) {
      throw new AppError('Invalid plant_id UUID', 400);
    }
    params.push(plantId);
    conditions.push(`d.plant_id = $${params.length}`);
  }

  if (verified === 'true' || verified === 'false') {
    params.push(verified === 'true');
    conditions.push(`d.is_verified_by_expert = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(d.disease_name ILIKE $${params.length} OR p.plant_name ILIKE $${params.length})`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT
      d.id,
      d.plant_id,
      p.plant_name,
      p.species,
      p.user_id,
      u.name AS owner_name,
      d.disease_name,
      d.confidence_score,
      d.symptoms,
      d.treatment_recommendation,
      d.is_verified_by_expert,
      d.expert_notes,
      d.scan_date
    FROM ai_diagnoses d
    INNER JOIN plants p ON d.plant_id = p.id
    INNER JOIN users u ON p.user_id = u.id
    ${whereClause}
    ORDER BY d.scan_date DESC
  `;

  const result = await pool.query(sql, params);
  res.status(200).json({
    success: true,
    disclaimer: AI_DISCLAIMER,
    data: result.rows,
  });
});

export const scanPlantDisease = asyncHandler(async (req, res) => {
  const { plant_id: plantId, image_base64: imageBase64, image, mime_type: mimeType } =
    req.body ?? {};

  if (!isValidUuid(plantId)) {
    throw new AppError('Valid plant_id UUID is required', 400);
  }

  const parsedImage = parseBase64Image(imageBase64 || image, mimeType || 'image/jpeg');
  if (!parsedImage) {
    throw new AppError('image_base64 is required', 400);
  }

  const plantResult = await pool.query(
    'SELECT id, user_id, plant_name, species FROM plants WHERE id = $1',
    [plantId]
  );
  const plant = plantResult.rows[0];
  if (!plant) {
    throw new AppError('Plant not found', 404);
  }
  if (req.user.role !== 'admin' && plant.user_id !== req.user.id) {
    throw new AppError('Forbidden: you do not own this plant', 403);
  }

  const aiResult = await analyzePlantDisease({
    base64Image: parsedImage.data,
    mimeType: parsedImage.mimeType,
    plantName: plant.plant_name,
    species: plant.species,
  });

  const insertResult = await pool.query(
    `INSERT INTO ai_diagnoses
       (plant_id, disease_name, confidence_score, symptoms, treatment_recommendation, is_verified_by_expert)
     VALUES ($1, $2, $3, $4, $5, false)
     RETURNING id, plant_id, disease_name, confidence_score, symptoms, treatment_recommendation, is_verified_by_expert, expert_notes, scan_date`,
    [
      plant.id,
      aiResult.disease_name,
      aiResult.confidence_score,
      aiResult.symptoms,
      aiResult.treatment_recommendation,
    ]
  );

  res.status(201).json({
    success: true,
    message: 'Plant disease scan completed and saved',
    disclaimer: AI_DISCLAIMER,
    data: {
      ...insertResult.rows[0],
      plant_name: plant.plant_name,
      species: plant.species,
    },
  });
});

export const verifyDiagnosis = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid diagnosis UUID', 400);
  }

  const { is_verified_by_expert: isVerified = true, expert_notes: expertNotes = null } =
    req.body ?? {};

  const result = await pool.query(
    `UPDATE ai_diagnoses
     SET is_verified_by_expert = $1,
         expert_notes = $2
     WHERE id = $3
     RETURNING id, plant_id, disease_name, confidence_score, symptoms, treatment_recommendation, is_verified_by_expert, expert_notes, scan_date`,
    [Boolean(isVerified), expertNotes !== null ? String(expertNotes).trim() : null, id]
  );

  if (!result.rows[0]) {
    throw new AppError('Diagnosis not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Diagnosis verification updated',
    data: result.rows[0],
  });
});

export const deleteDiagnosis = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid diagnosis UUID', 400);
  }

  let result;
  if (req.user.role === 'admin') {
    result = await pool.query('DELETE FROM ai_diagnoses WHERE id = $1 RETURNING id', [id]);
  } else {
    result = await pool.query(
      `DELETE FROM ai_diagnoses d
       USING plants p
       WHERE d.plant_id = p.id AND d.id = $1 AND p.user_id = $2
       RETURNING d.id`,
      [id, req.user.id]
    );
  }

  if (!result.rows[0]) {
    throw new AppError('Diagnosis not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Diagnosis deleted successfully',
  });
});

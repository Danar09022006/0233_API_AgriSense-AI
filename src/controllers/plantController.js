import pool from '../db/pool.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { isValidUuid } from '../utils/validators.js';

export const getPlants = asyncHandler(async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const params = [req.user.id];
  let sql = `
    SELECT id, user_id, plant_name, species, location, local_image_path, created_at
    FROM plants
    WHERE user_id = $1
  `;

  if (search) {
    params.push(`%${search}%`);
    sql += ` AND (plant_name ILIKE $2 OR species ILIKE $2 OR location ILIKE $2)`;
  }

  sql += ' ORDER BY created_at DESC';

  const result = await pool.query(sql, params);
  res.status(200).json({
    success: true,
    data: result.rows,
  });
});

export const getPlantById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid plant UUID', 400);
  }

  const result = await pool.query(
    `SELECT id, user_id, plant_name, species, location, local_image_path, created_at
     FROM plants
     WHERE id = $1 AND user_id = $2`,
    [id, req.user.id]
  );

  if (!result.rows[0]) {
    throw new AppError('Plant not found', 404);
  }

  res.status(200).json({
    success: true,
    data: result.rows[0],
  });
});

export const createPlant = asyncHandler(async (req, res) => {
  const { plant_name, species, location, local_image_path } = req.body ?? {};

  if (!plant_name || typeof plant_name !== 'string' || !plant_name.trim()) {
    throw new AppError('plant_name is required', 400);
  }
  if (!species || typeof species !== 'string' || !species.trim()) {
    throw new AppError('species is required', 400);
  }
  if (!location || typeof location !== 'string' || !location.trim()) {
    throw new AppError('location is required', 400);
  }

  const result = await pool.query(
    `INSERT INTO plants (user_id, plant_name, species, location, local_image_path)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, user_id, plant_name, species, location, local_image_path, created_at`,
    [
      req.user.id,
      plant_name.trim(),
      species.trim(),
      location.trim(),
      local_image_path ? String(local_image_path).trim() : null,
    ]
  );

  res.status(201).json({
    success: true,
    message: 'Plant created successfully',
    data: result.rows[0],
  });
});

export const updatePlant = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid plant UUID', 400);
  }

  const { plant_name, species, location, local_image_path } = req.body ?? {};
  if (!plant_name || !species || !location) {
    throw new AppError('plant_name, species, and location are required', 400);
  }

  const result = await pool.query(
    `UPDATE plants
     SET plant_name = $1,
         species = $2,
         location = $3,
         local_image_path = COALESCE($4, local_image_path)
     WHERE id = $5 AND user_id = $6
     RETURNING id, user_id, plant_name, species, location, local_image_path, created_at`,
    [
      String(plant_name).trim(),
      String(species).trim(),
      String(location).trim(),
      local_image_path !== undefined ? (local_image_path ? String(local_image_path).trim() : null) : null,
      id,
      req.user.id,
    ]
  );

  if (!result.rows[0]) {
    throw new AppError('Plant not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Plant updated successfully',
    data: result.rows[0],
  });
});

export const deletePlant = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid plant UUID', 400);
  }

  const result = await pool.query(
    'DELETE FROM plants WHERE id = $1 AND user_id = $2 RETURNING id',
    [id, req.user.id]
  );

  if (!result.rows[0]) {
    throw new AppError('Plant not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Plant deleted successfully',
  });
});

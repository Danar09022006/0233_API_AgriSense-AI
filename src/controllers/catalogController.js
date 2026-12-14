import pool from '../db/pool.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { isValidUuid } from '../utils/validators.js';

export const getCatalog = asyncHandler(async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const params = [];
  let whereClause = '';
  if (search) {
    params.push(`%${search}%`);
    whereClause = `
      WHERE c.disease_name ILIKE $1
         OR c.host_plant ILIKE $1
         OR c.symptoms ILIKE $1
    `;
  }

  const sql = `
    SELECT
      c.id,
      c.disease_name,
      c.host_plant,
      c.symptoms,
      c.treatment_guide,
      c.updated_by,
      u.name AS updated_by_name
    FROM disease_catalog c
    LEFT JOIN users u ON c.updated_by = u.id
    ${whereClause}
    ORDER BY c.disease_name ASC
  `;

  const result = await pool.query(sql, params);
  res.status(200).json({
    success: true,
    data: result.rows,
  });
});

export const createCatalogEntry = asyncHandler(async (req, res) => {
  const { disease_name, host_plant, symptoms, treatment_guide } = req.body ?? {};

  if (!disease_name || !host_plant || !symptoms || !treatment_guide) {
    throw new AppError(
      'disease_name, host_plant, symptoms, and treatment_guide are required',
      400
    );
  }

  const result = await pool.query(
    `INSERT INTO disease_catalog (disease_name, host_plant, symptoms, treatment_guide, updated_by)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, disease_name, host_plant, symptoms, treatment_guide, updated_by`,
    [
      String(disease_name).trim(),
      String(host_plant).trim(),
      String(symptoms).trim(),
      String(treatment_guide).trim(),
      req.user.id,
    ]
  );

  res.status(201).json({
    success: true,
    message: 'Catalog entry created successfully',
    data: result.rows[0],
  });
});

export const updateCatalogEntry = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid catalog UUID', 400);
  }

  const { disease_name, host_plant, symptoms, treatment_guide } = req.body ?? {};
  if (!disease_name || !host_plant || !symptoms || !treatment_guide) {
    throw new AppError(
      'disease_name, host_plant, symptoms, and treatment_guide are required',
      400
    );
  }

  const result = await pool.query(
    `UPDATE disease_catalog
     SET disease_name = $1,
         host_plant = $2,
         symptoms = $3,
         treatment_guide = $4,
         updated_by = $5
     WHERE id = $6
     RETURNING id, disease_name, host_plant, symptoms, treatment_guide, updated_by`,
    [
      String(disease_name).trim(),
      String(host_plant).trim(),
      String(symptoms).trim(),
      String(treatment_guide).trim(),
      req.user.id,
      id,
    ]
  );

  if (!result.rows[0]) {
    throw new AppError('Catalog entry not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Catalog entry updated successfully',
    data: result.rows[0],
  });
});

export const deleteCatalogEntry = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid catalog UUID', 400);
  }

  const result = await pool.query(
    'DELETE FROM disease_catalog WHERE id = $1 RETURNING id',
    [id]
  );

  if (!result.rows[0]) {
    throw new AppError('Catalog entry not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Catalog entry deleted successfully',
  });
});

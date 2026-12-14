import pool from '../db/pool.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { isValidUuid } from '../utils/validators.js';

export const getSchedules = asyncHandler(async (req, res) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  const plantId = typeof req.query.plant_id === 'string' ? req.query.plant_id.trim() : '';
  const actionType = typeof req.query.action_type === 'string' ? req.query.action_type.trim() : '';
  const isCompleted = req.query.is_completed;

  const params = [req.user.id];
  const conditions = ['p.user_id = $1'];

  if (plantId) {
    if (!isValidUuid(plantId)) {
      throw new AppError('Invalid plant_id UUID', 400);
    }
    params.push(plantId);
    conditions.push(`s.plant_id = $${params.length}`);
  }

  if (actionType) {
    params.push(actionType);
    conditions.push(`s.action_type ILIKE $${params.length}`);
  }

  if (isCompleted === 'true' || isCompleted === 'false') {
    params.push(isCompleted === 'true');
    conditions.push(`s.is_completed = $${params.length}`);
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(s.action_type ILIKE $${params.length} OR COALESCE(s.notes, '') ILIKE $${params.length} OR p.plant_name ILIKE $${params.length})`
    );
  }

  const sql = `
    SELECT
      s.id,
      s.plant_id,
      p.plant_name,
      p.species,
      s.action_type,
      s.schedule_date,
      s.is_completed,
      s.notes
    FROM care_schedules s
    INNER JOIN plants p ON s.plant_id = p.id
    WHERE ${conditions.join(' AND ')}
    ORDER BY s.is_completed ASC, s.schedule_date ASC
  `;

  const result = await pool.query(sql, params);
  res.status(200).json({
    success: true,
    data: result.rows,
  });
});

export const createSchedule = asyncHandler(async (req, res) => {
  const {
    plant_id: plantId,
    action_type: actionType,
    schedule_date: scheduleDate,
    is_completed: isCompleted = false,
    notes = null,
  } = req.body ?? {};

  if (!isValidUuid(plantId)) {
    throw new AppError('Valid plant_id UUID is required', 400);
  }
  if (!actionType || typeof actionType !== 'string' || !actionType.trim()) {
    throw new AppError('action_type is required', 400);
  }
  if (!scheduleDate || typeof scheduleDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(scheduleDate)) {
    throw new AppError('schedule_date is required in YYYY-MM-DD format', 400);
  }

  const plantCheck = await pool.query(
    'SELECT id, plant_name FROM plants WHERE id = $1 AND user_id = $2',
    [plantId, req.user.id]
  );
  if (!plantCheck.rows[0]) {
    throw new AppError('Plant not found', 404);
  }

  const result = await pool.query(
    `INSERT INTO care_schedules (plant_id, action_type, schedule_date, is_completed, notes)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, plant_id, action_type, schedule_date, is_completed, notes`,
    [
      plantId,
      actionType.trim(),
      scheduleDate,
      Boolean(isCompleted),
      notes !== null ? String(notes).trim() : null,
    ]
  );

  res.status(201).json({
    success: true,
    message: 'Care schedule created successfully',
    data: {
      ...result.rows[0],
      plant_name: plantCheck.rows[0].plant_name,
    },
  });
});

export const updateSchedule = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid schedule UUID', 400);
  }

  const { action_type: actionType, schedule_date: scheduleDate, is_completed: isCompleted, notes } =
    req.body ?? {};

  if (
    actionType === undefined &&
    scheduleDate === undefined &&
    isCompleted === undefined &&
    notes === undefined
  ) {
    throw new AppError('At least one field must be provided for update', 400);
  }

  if (scheduleDate !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(scheduleDate))) {
    throw new AppError('schedule_date must be in YYYY-MM-DD format', 400);
  }

  const existing = await pool.query(
    `SELECT s.id, s.plant_id, s.action_type, s.schedule_date, s.is_completed, s.notes
     FROM care_schedules s
     INNER JOIN plants p ON s.plant_id = p.id
     WHERE s.id = $1 AND p.user_id = $2`,
    [id, req.user.id]
  );

  const current = existing.rows[0];
  if (!current) {
    throw new AppError('Care schedule not found', 404);
  }

  const nextActionType = actionType !== undefined ? String(actionType).trim() : current.action_type;
  const nextScheduleDate = scheduleDate !== undefined ? String(scheduleDate) : current.schedule_date;
  const nextIsCompleted = isCompleted !== undefined ? Boolean(isCompleted) : current.is_completed;
  const nextNotes = notes !== undefined ? (notes !== null ? String(notes).trim() : null) : current.notes;

  const result = await pool.query(
    `UPDATE care_schedules
     SET action_type = $1,
         schedule_date = $2,
         is_completed = $3,
         notes = $4
     WHERE id = $5
     RETURNING id, plant_id, action_type, schedule_date, is_completed, notes`,
    [nextActionType, nextScheduleDate, nextIsCompleted, nextNotes, id]
  );

  res.status(200).json({
    success: true,
    message: 'Care schedule updated successfully',
    data: result.rows[0],
  });
});

export const deleteSchedule = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidUuid(id)) {
    throw new AppError('Invalid schedule UUID', 400);
  }

  const result = await pool.query(
    `DELETE FROM care_schedules s
     USING plants p
     WHERE s.plant_id = p.id AND s.id = $1 AND p.user_id = $2
     RETURNING s.id`,
    [id, req.user.id]
  );

  if (!result.rows[0]) {
    throw new AppError('Care schedule not found', 404);
  }

  res.status(200).json({
    success: true,
    message: 'Care schedule deleted successfully',
  });
});

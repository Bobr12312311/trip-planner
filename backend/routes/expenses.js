const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Получить расходы поездки
router.get('/:tripId', auth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT e.*, u.username FROM trip_expenses e
       JOIN users u ON e.user_id = u.id
       WHERE e.trip_id = $1
       ORDER BY e.expense_date DESC, e.created_at DESC`,
      [req.params.tripId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка получения расходов' });
  }
});

// Добавить расход
router.post('/:tripId', auth, async (req, res) => {
  const { amount, description, category, expense_date } = req.body;
  if (!amount) return res.status(400).json({ error: 'Не указана сумма' });
  try {
    const result = await db.query(
      `INSERT INTO trip_expenses (trip_id, user_id, amount, description, category, expense_date)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [req.params.tripId, req.userId, amount, description, category, expense_date || new Date()]
    );
    const full = await db.query(
      `SELECT e.*, u.username FROM trip_expenses e
       JOIN users u ON e.user_id = u.id
       WHERE e.id = $1`,
      [result.rows[0].id]
    );
    res.status(201).json(full.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка добавления расхода' });
  }
});

module.exports = router;
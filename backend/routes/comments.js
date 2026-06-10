const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Получить комментарии поездки
router.get('/:tripId', auth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT c.*, u.username FROM trip_comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.trip_id = $1
       ORDER BY c.created_at ASC`,
      [req.params.tripId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка получения комментариев' });
  }
});

// Добавить комментарий
router.post('/:tripId', auth, async (req, res) => {
  const { message } = req.body;
  if (!message) return res.status(400).json({ error: 'Пустое сообщение' });
  try {
    const result = await db.query(
      'INSERT INTO trip_comments (trip_id, user_id, message) VALUES ($1, $2, $3) RETURNING *',
      [req.params.tripId, req.userId, message]
    );
    const full = await db.query(
      `SELECT c.*, u.username FROM trip_comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.id = $1`,
      [result.rows[0].id]
    );
    res.status(201).json(full.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка добавления комментария' });
  }
});

module.exports = router;
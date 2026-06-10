const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Избранные поездки текущего пользователя
router.get('/', auth, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT t.*, u.username as creator_name FROM favourites f
       JOIN trips t ON f.trip_id = t.id
       JOIN users u ON t.creator_id = u.id
       WHERE f.user_id = $1
       ORDER BY f.created_at DESC`,
      [req.userId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка получения избранного' });
  }
});

// Добавить в избранное
router.post('/:tripId', auth, async (req, res) => {
  try {
    await db.query(
      'INSERT INTO favourites (user_id, trip_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [req.userId, req.params.tripId]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка добавления в избранное' });
  }
});

// Удалить из избранного
router.delete('/:tripId', auth, async (req, res) => {
  try {
    await db.query(
      'DELETE FROM favourites WHERE user_id = $1 AND trip_id = $2',
      [req.userId, req.params.tripId]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка удаления из избранного' });
  }
});

module.exports = router;
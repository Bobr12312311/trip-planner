const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

router.get('/:code', async (req, res) => {
  const { code } = req.params;
  const result = await db.query('SELECT * FROM trips WHERE invite_code = $1', [code]);
  const trip = result.rows[0];
  if (!trip) return res.status(404).json({ error: 'Неверная ссылка приглашения' });
  res.json(trip);
});

router.post('/:code/accept', auth, async (req, res) => {
  const { code } = req.params;
  const tripResult = await db.query('SELECT * FROM trips WHERE invite_code = $1', [code]);
  const trip = tripResult.rows[0];
  if (!trip) return res.status(404).json({ error: 'Приглашение не найдено' });

  try {
    // Добавляем участника
    await db.query(
      'INSERT INTO trip_participants (trip_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
      [trip.id, req.userId]
    );

    // Уведомление создателю, если это не он сам
    if (trip.creator_id != req.userId) {
      const joinerResult = await db.query('SELECT username FROM users WHERE id = $1', [req.userId]);
      const username = joinerResult.rows[0].username;
      await db.query(
        `INSERT INTO notifications (user_id, type, message, trip_id)
         VALUES ($1, 'join', $2, $3)`,
        [trip.creator_id, `Пользователь ${username} присоединился к поездке «${trip.title}»`, trip.id]
      );
    }

    res.json({ message: 'Приглашение принято', tripId: trip.id });
  } catch (err) {
    res.status(400).json({ error: 'Не удалось принять приглашение' });
  }
});

module.exports = router;
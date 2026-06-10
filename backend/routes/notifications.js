const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Получить уведомления текущего пользователя
router.get('/', auth, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC',
      [req.userId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка получения уведомлений' });
  }
});

// Отметить как прочитанное
router.put('/:id/read', auth, async (req, res) => {
  try {
    await db.query('UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2',
      [req.params.id, req.userId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка' });
  }
});

// Пригласить пользователя внутри сайта (по email или username)
router.post('/invite', auth, async (req, res) => {
  const { emailOrUsername, tripId } = req.body;
  if (!emailOrUsername || !tripId) return res.status(400).json({ error: 'Заполните поле' });

  // Проверка прав (только создатель может приглашать)
  const tripResult = await db.query('SELECT * FROM trips WHERE id = $1', [tripId]);
  const trip = tripResult.rows[0];
  if (!trip || trip.creator_id != req.userId)
    return res.status(403).json({ error: 'Только создатель может приглашать' });

  // Поиск пользователя
  const userResult = await db.query(
    'SELECT id, username, email FROM users WHERE email = $1 OR username = $1',
    [emailOrUsername]
  );
  const invitedUser = userResult.rows[0];
  if (!invitedUser) return res.status(404).json({ error: 'Пользователь не найден' });
  if (invitedUser.id === req.userId) return res.status(400).json({ error: 'Нельзя пригласить самого себя' });

  // Проверка, не участвует ли уже
  const part = await db.query(
    'SELECT * FROM trip_participants WHERE trip_id = $1 AND user_id = $2',
    [tripId, invitedUser.id]
  );
  if (part.rows.length > 0) return res.status(400).json({ error: 'Пользователь уже в поездке' });

  // Создаём уведомление
  await db.query(
    `INSERT INTO notifications (user_id, type, message, trip_id)
     VALUES ($1, 'invite', $2, $3)`,
    [invitedUser.id, `Вас пригласили в поездку «${trip.title}». Примите участие!`, tripId]
  );

  res.json({ message: 'Приглашение отправлено' });
});

module.exports = router;
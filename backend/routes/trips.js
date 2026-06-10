const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// ========== ОСНОВНЫЕ МАРШРУТЫ ==========

// Получить все поездки пользователя (созданные + участие)
router.get('/', auth, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT DISTINCT t.*, u.username as creator_name
      FROM trips t
      JOIN users u ON t.creator_id = u.id
      LEFT JOIN trip_participants tp ON t.id = tp.trip_id
      WHERE t.creator_id = $1 OR (tp.user_id = $1 AND tp.status = 'accepted')
      ORDER BY t.created_at DESC
    `, [req.userId]);
    res.json(result.rows);
  } catch (err) {
    console.error('GET /trips error:', err);
    res.status(500).json({ error: 'Ошибка получения поездок' });
  }
});

// Создать поездку
router.post('/', auth, async (req, res) => {
  const { title, description, destination, start_date, end_date, budget, transport_type, visibility, image_url } = req.body;
  const invite_code = uuidv4();

  if (!title || !destination) {
    return res.status(400).json({ error: 'Название и направление обязательны' });
  }

  try {
    const result = await db.query(
      `INSERT INTO trips (creator_id, title, description, destination, start_date, end_date, budget, transport_type, visibility, image_url, invite_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
      [req.userId, title, description, destination, start_date, end_date, budget || null, transport_type || null, visibility || 'private', image_url || null, invite_code]
    );
    const trip = result.rows[0];
    // Автоматически делаем создателя участником
    await db.query('INSERT INTO trip_participants (trip_id, user_id) VALUES ($1, $2)', [trip.id, req.userId]);
    res.status(201).json(trip);
  } catch (err) {
    console.error('POST /trips error:', err);
    res.status(500).json({ error: 'Ошибка создания поездки' });
  }
});

// Публичные поездки (должен быть перед /:id)
router.get('/public', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT t.*, u.username as creator_name
       FROM trips t
       JOIN users u ON t.creator_id = u.id
       WHERE t.visibility = 'public'
       ORDER BY t.created_at DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('GET /trips/public error:', err);
    res.status(500).json({ error: 'Ошибка загрузки публичных поездок' });
  }
});

// Получить конкретную поездку (с учётом прав)
router.get('/:id', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(
      `SELECT t.*, u.username as creator_name
       FROM trips t
       JOIN users u ON t.creator_id = u.id
       WHERE t.id = $1`,
      [id]
    );
    const trip = result.rows[0];
    if (!trip) {
      return res.status(404).json({ error: 'Поездка не найдена' });
    }

    // Публичная поездка доступна любому авторизованному
    if (trip.visibility === 'public') {
      return res.json(trip);
    }

    // Приватная – только создатель или участник
    if (trip.creator_id === req.userId) {
      return res.json(trip);
    }

    const part = await db.query(
      'SELECT * FROM trip_participants WHERE trip_id = $1 AND user_id = $2 AND status = $3',
      [id, req.userId, 'accepted']
    );
    if (part.rows.length > 0) {
      return res.json(trip);
    }

    return res.status(403).json({ error: 'Нет доступа' });
  } catch (err) {
    console.error('GET /trips/:id error:', err);
    res.status(500).json({ error: 'Ошибка получения поездки' });
  }
});

// Обновить поездку (только создатель)
router.put('/:id', auth, async (req, res) => {
  const { id } = req.params;
  const { title, description, destination, start_date, end_date, budget, transport_type, visibility, image_url } = req.body;

  try {
    const tripRes = await db.query('SELECT * FROM trips WHERE id = $1', [id]);
    const trip = tripRes.rows[0];
    if (!trip) return res.status(404).json({ error: 'Поездка не найдена' });
    if (trip.creator_id !== req.userId) {
      return res.status(403).json({ error: 'Только создатель может редактировать' });
    }

    await db.query(
      `UPDATE trips SET title=$1, description=$2, destination=$3, start_date=$4, end_date=$5,
       budget=$6, transport_type=$7, visibility=$8, image_url=$9 WHERE id=$10`,
      [title, description, destination, start_date, end_date, budget || null, transport_type || null, visibility || 'private', image_url || null, id]
    );
    const updated = await db.query('SELECT * FROM trips WHERE id = $1', [id]);
    res.json(updated.rows[0]);
  } catch (err) {
    console.error('PUT /trips/:id error:', err);
    res.status(500).json({ error: 'Ошибка обновления поездки' });
  }
});

// Удалить поездку / покинуть
router.delete('/:id', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const tripRes = await db.query('SELECT * FROM trips WHERE id = $1', [id]);
    const trip = tripRes.rows[0];
    if (!trip) return res.status(404).json({ error: 'Поездка не найдена' });

    if (trip.creator_id === req.userId) {
      // Удаляем поездку целиком (каскад сработает)
      await db.query('DELETE FROM trips WHERE id = $1', [id]);
      return res.json({ message: 'Поездка удалена' });
    } else {
      // Участник выходит
      await db.query('DELETE FROM trip_participants WHERE trip_id = $1 AND user_id = $2', [id, req.userId]);
      return res.json({ message: 'Вы покинули поездку' });
    }
  } catch (err) {
    console.error('DELETE /trips/:id error:', err);
    res.status(500).json({ error: 'Ошибка удаления поездки' });
  }
});

// ========== УЧАСТНИКИ ==========
router.get('/:id/participants', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(`
      SELECT u.id, u.username, u.email FROM users u
      JOIN trip_participants tp ON u.id = tp.user_id
      WHERE tp.trip_id = $1 AND tp.status = 'accepted'
      UNION
      SELECT u.id, u.username, u.email FROM users u WHERE u.id = (SELECT creator_id FROM trips WHERE id = $1)
    `, [id]);
    res.json(result.rows);
  } catch (err) {
    console.error('GET participants error:', err);
    res.status(500).json({ error: 'Ошибка получения участников' });
  }
});

// ========== ПРОГРАММА (ITINERARY) ==========
router.get('/:id/itinerary', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(
      'SELECT * FROM itinerary_items WHERE trip_id = $1 ORDER BY item_order, item_date, item_time',
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('GET itinerary error:', err);
    res.status(500).json({ error: 'Ошибка получения программы' });
  }
});

router.post('/:id/itinerary', auth, async (req, res) => {
  const { id } = req.params;
  const { title, description, item_date, item_time, item_order } = req.body;
  if (!title) return res.status(400).json({ error: 'Название обязательно' });
  try {
    const result = await db.query(
      `INSERT INTO itinerary_items (trip_id, title, description, item_date, item_time, item_order)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [id, title, description, item_date, item_time, item_order || 0]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('POST itinerary error:', err);
    res.status(500).json({ error: 'Ошибка добавления пункта' });
  }
});

router.delete('/:id/itinerary/:itemId', auth, async (req, res) => {
  const { itemId } = req.params;
  try {
    await db.query('DELETE FROM itinerary_items WHERE id = $1', [itemId]);
    res.json({ message: 'Пункт удалён' });
  } catch (err) {
    console.error('DELETE itinerary error:', err);
    res.status(500).json({ error: 'Ошибка удаления пункта' });
  }
});

// ========== ЗАЯВКИ НА ВСТУПЛЕНИЕ ==========

// Получить свою заявку для этой поездки
router.get('/:id/my-join-request', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(
      'SELECT * FROM join_requests WHERE trip_id = $1 AND user_id = $2 ORDER BY created_at DESC LIMIT 1',
      [id, req.userId]
    );
    res.json(result.rows[0] || null);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка получения заявки' });
  }
});

// Отправить заявку
router.post('/:id/join-request', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const tripRes = await db.query('SELECT creator_id, title FROM trips WHERE id = $1', [id]);
    if (!tripRes.rows[0]) return res.status(404).json({ error: 'Поездка не найдена' });
    const trip = tripRes.rows[0];

    if (trip.creator_id === req.userId) {
      return res.status(400).json({ error: 'Вы создатель поездки' });
    }

    const part = await db.query(
      'SELECT * FROM trip_participants WHERE trip_id = $1 AND user_id = $2 AND status = $3',
      [id, req.userId, 'accepted']
    );
    if (part.rows.length > 0) {
      return res.status(400).json({ error: 'Вы уже участник' });
    }

    const existing = await db.query(
      'SELECT * FROM join_requests WHERE trip_id = $1 AND user_id = $2 AND status = $3',
      [id, req.userId, 'pending']
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'У вас уже есть активная заявка' });
    }

    const newReq = await db.query(
      'INSERT INTO join_requests (trip_id, user_id, status) VALUES ($1, $2, $3) RETURNING *',
      [id, req.userId, 'pending']
    );

    // Уведомление создателю
    const userRes = await db.query('SELECT username FROM users WHERE id = $1', [req.userId]);
    const username = userRes.rows[0].username;
    await db.query(
      `INSERT INTO notifications (user_id, type, message, trip_id)
       VALUES ($1, 'join_request', $2, $3)`,
      [trip.creator_id, `Пользователь ${username} хочет присоединиться к поездке «${trip.title}»`, id]
    );

    res.status(201).json(newReq.rows[0]);
  } catch (err) {
    console.error('POST join-request error:', err);
    res.status(500).json({ error: 'Ошибка отправки заявки' });
  }
});

// Получить все заявки для поездки (только создатель)
router.get('/:id/join-requests', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const tripRes = await db.query('SELECT creator_id FROM trips WHERE id = $1', [id]);
    if (!tripRes.rows[0]) return res.status(404).json({ error: 'Поездка не найдена' });
    if (tripRes.rows[0].creator_id !== req.userId) {
      return res.status(403).json({ error: 'Нет доступа' });
    }
    const result = await db.query(
      `SELECT jr.*, u.username, u.email
       FROM join_requests jr
       JOIN users u ON jr.user_id = u.id
       WHERE jr.trip_id = $1
       ORDER BY jr.created_at DESC`,
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка получения заявок' });
  }
});

// Обработать заявку (принять/отклонить)
router.put('/:id/join-requests/:requestId', auth, async (req, res) => {
  const { id, requestId } = req.params;
  const { action } = req.body;
  if (!['accept', 'reject'].includes(action)) {
    return res.status(400).json({ error: 'Некорректное действие' });
  }
  try {
    const tripRes = await db.query('SELECT creator_id, title FROM trips WHERE id = $1', [id]);
    if (!tripRes.rows[0]) return res.status(404).json({ error: 'Поездка не найдена' });
    if (tripRes.rows[0].creator_id !== req.userId) {
      return res.status(403).json({ error: 'Только создатель может управлять заявками' });
    }

    const reqRes = await db.query('SELECT * FROM join_requests WHERE id = $1 AND trip_id = $2', [requestId, id]);
    if (!reqRes.rows[0]) return res.status(404).json({ error: 'Заявка не найдена' });
    const request = reqRes.rows[0];
    if (request.status !== 'pending') {
      return res.status(400).json({ error: 'Заявка уже обработана' });
    }

    if (action === 'accept') {
      await db.query('INSERT INTO trip_participants (trip_id, user_id, status) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [id, request.user_id, 'accepted']);
      await db.query('UPDATE join_requests SET status = $1 WHERE id = $2', ['accepted', requestId]);
      await db.query(
        `INSERT INTO notifications (user_id, type, message, trip_id)
         VALUES ($1, 'join_accepted', $2, $3)`,
        [request.user_id, `Ваша заявка на вступление в поездку «${tripRes.rows[0].title}» принята!`, id]
      );
    } else { // reject
      await db.query('UPDATE join_requests SET status = $1 WHERE id = $2', ['rejected', requestId]);
      await db.query(
        `INSERT INTO notifications (user_id, type, message, trip_id)
         VALUES ($1, 'join_rejected', $2, $3)`,
        [request.user_id, `Ваша заявка на вступление в поездку «${tripRes.rows[0].title}» отклонена.`, id]
      );
    }
    res.json({ message: 'Заявка обработана' });
  } catch (err) {
    console.error('PUT join-request error:', err);
    res.status(500).json({ error: 'Ошибка обработки заявки' });
  }
});

module.exports = router;
const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Middleware для проверки прав администратора
const adminAuth = async (req, res, next) => {
  try {
    const result = await db.query('SELECT role FROM users WHERE id = $1', [req.userId]);
    const user = result.rows[0];
    if (!user || user.role !== 'admin') {
      return res.status(403).json({ error: 'Доступ запрещён. Только для администраторов.' });
    }
    next();
  } catch (err) {
    res.status(500).json({ error: 'Ошибка проверки прав' });
  }
};

// Получить всех пользователей
router.get('/users', auth, adminAuth, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, username, email, role, created_at FROM users ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка получения пользователей' });
  }
});

// Получить все поездки
router.get('/trips', auth, adminAuth, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT t.*, u.username as creator_name, u.email as creator_email
      FROM trips t
      JOIN users u ON t.creator_id = u.id
      ORDER BY t.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Ошибка получения поездок' });
  }
});

// Удалить пользователя (каскадно)
router.delete('/users/:id', auth, adminAuth, async (req, res) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const userId = parseInt(req.params.id);

    // Нельзя удалить самого себя
    if (userId === req.userId) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Нельзя удалить самого себя' });
    }

    await client.query('DELETE FROM notifications WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM favourites WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM trip_expenses WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM trip_comments WHERE user_id = $1', [userId]);
    await client.query('DELETE FROM trip_participants WHERE user_id = $1', [userId]);
    const tripsRes = await client.query('SELECT id FROM trips WHERE creator_id = $1', [userId]);
    for (const trip of tripsRes.rows) {
      await client.query('DELETE FROM itinerary_items WHERE trip_id = $1', [trip.id]);
      await client.query('DELETE FROM trip_expenses WHERE trip_id = $1', [trip.id]);
      await client.query('DELETE FROM trip_comments WHERE trip_id = $1', [trip.id]);
      await client.query('DELETE FROM notifications WHERE trip_id = $1', [trip.id]);
      await client.query('DELETE FROM trip_participants WHERE trip_id = $1', [trip.id]);
      await client.query('DELETE FROM favourites WHERE trip_id = $1', [trip.id]);
      await client.query('DELETE FROM trips WHERE id = $1', [trip.id]);
    }

    // 7. Удаляем самого пользователя
    await client.query('DELETE FROM users WHERE id = $1', [userId]);

    await client.query('COMMIT');
    res.json({ message: 'Пользователь и все связанные данные удалены' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Delete user error:', err);
    res.status(500).json({ error: 'Ошибка удаления пользователя' });
  } finally {
    client.release();
  }
});

router.delete('/trips/:id', auth, adminAuth, async (req, res) => {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const tripId = parseInt(req.params.id);

    await client.query('DELETE FROM itinerary_items WHERE trip_id = $1', [tripId]);
    await client.query('DELETE FROM trip_expenses WHERE trip_id = $1', [tripId]);
    await client.query('DELETE FROM trip_comments WHERE trip_id = $1', [tripId]);
    await client.query('DELETE FROM notifications WHERE trip_id = $1', [tripId]);
    await client.query('DELETE FROM trip_participants WHERE trip_id = $1', [tripId]);
    await client.query('DELETE FROM favourites WHERE trip_id = $1', [tripId]);
    await client.query('DELETE FROM trips WHERE id = $1', [tripId]);

    await client.query('COMMIT');
    res.json({ message: 'Поездка и все связанные данные удалены' });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Delete trip error:', err);
    res.status(500).json({ error: 'Ошибка удаления поездки' });
  } finally {
    client.release();
  }
});

// Изменить роль пользователя
router.put('/users/:id/role', auth, adminAuth, async (req, res) => {
  const { role } = req.body;
  if (!['user', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Неверная роль' });
  }
  try {
    await db.query('UPDATE users SET role = $1 WHERE id = $2', [role, req.params.id]);
    res.json({ message: 'Роль обновлена' });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка обновления роли' });
  }
});

// Получить статистику
router.get('/stats', auth, adminAuth, async (req, res) => {
  try {
    const usersCount = await db.query('SELECT COUNT(*) FROM users');
    const tripsCount = await db.query('SELECT COUNT(*) FROM trips');
    const publicTripsCount = await db.query("SELECT COUNT(*) FROM trips WHERE visibility = 'public'");
    
    res.json({
      users: parseInt(usersCount.rows[0].count),
      trips: parseInt(tripsCount.rows[0].count),
      publicTrips: parseInt(publicTripsCount.rows[0].count)
    });
  } catch (err) {
    res.status(500).json({ error: 'Ошибка получения статистики' });
  }
});

module.exports = router;
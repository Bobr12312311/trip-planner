const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const auth = require('../middleware/auth');
const router = express.Router();

// Регистрация нового пользователя
router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Все поля обязательны' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Пароль должен быть не менее 6 символов' });
  }

  try {
    // Проверка уникальности имени и email
    const existCheck = await db.query(
      'SELECT id FROM users WHERE username = $1 OR email = $2',
      [username, email]
    );
    if (existCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Пользователь с таким именем или email уже существует' });
    }

    const hashed = await bcrypt.hash(password, 10);
    const result = await db.query(
      'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email, role',
      [username, email, hashed]
    );

    // Сразу выдаём токен, чтобы не заставлять логиниться после регистрации
    const token = jwt.sign({ id: result.rows[0].id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({
      token,
      user: result.rows[0]
    });
  } catch (err) {
    console.error('Register error:', err);
    if (err.code === '23505') {
      return res.status(400).json({ error: 'Пользователь или email уже существует' });
    }
    res.status(500).json({ error: 'Ошибка сервера при регистрации' });
  }
});

// Вход в систему
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email и пароль обязательны' });
  }

  try {
    const result = await db.query('SELECT * FROM users WHERE email = $1', [email]);
    const user = result.rows[0];

    if (!user) {
      return res.status(400).json({ error: 'Неверный email или пароль' });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(400).json({ error: 'Неверный email или пароль' });
    }

    const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Ошибка сервера при входе' });
  }
});

// Получить данные текущего пользователя
router.get('/me', auth, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, username, email, role, created_at FROM users WHERE id = $1',
      [req.userId]
    );
    const user = result.rows[0];

    if (!user) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    res.json(user);
  } catch (err) {
    console.error('Get me error:', err);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Обновить профиль
router.put('/profile', auth, async (req, res) => {
  const { username, email } = req.body;

  if (!username || !email) {
    return res.status(400).json({ error: 'Имя и email обязательны' });
  }

  try {
    // Проверяем, не заняты ли новые имя/email другими пользователями
    const existCheck = await db.query(
      'SELECT id FROM users WHERE (username = $1 OR email = $2) AND id != $3',
      [username, email, req.userId]
    );

    if (existCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Это имя или email уже используются другим пользователем' });
    }

    await db.query(
      'UPDATE users SET username = $1, email = $2 WHERE id = $3',
      [username, email, req.userId]
    );

    const updated = await db.query(
      'SELECT id, username, email, role, created_at FROM users WHERE id = $1',
      [req.userId]
    );

    res.json(updated.rows[0]);
  } catch (err) {
    console.error('Update profile error:', err);
    if (err.code === '23505') {
      return res.status(400).json({ error: 'Имя или email уже заняты' });
    }
    res.status(500).json({ error: 'Ошибка обновления профиля' });
  }
});

// Изменить пароль
router.put('/password', auth, async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Текущий и новый пароль обязательны' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Новый пароль должен быть не менее 6 символов' });
  }

  try {
    // Проверяем текущий пароль
    const result = await db.query('SELECT password_hash FROM users WHERE id = $1', [req.userId]);
    const user = result.rows[0];

    const match = await bcrypt.compare(currentPassword, user.password_hash);
    if (!match) {
      return res.status(400).json({ error: 'Неверный текущий пароль' });
    }

    // Хешируем и сохраняем новый пароль
    const hashed = await bcrypt.hash(newPassword, 10);
    await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hashed, req.userId]);

    res.json({ message: 'Пароль успешно изменён' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ error: 'Ошибка при смене пароля' });
  }
});

// Удалить аккаунт
router.delete('/user', auth, async (req, res) => {
  try {
    // Благодаря каскадному удалению в БД, все связанные данные тоже удалятся
    await db.query('DELETE FROM users WHERE id = $1', [req.userId]);
    res.json({ message: 'Аккаунт успешно удалён' });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ error: 'Ошибка при удалении аккаунта' });
  }
});

// Проверить доступность имени пользователя (для проверки при регистрации)
router.get('/check-username/:username', async (req, res) => {
  try {
    const result = await db.query('SELECT id FROM users WHERE username = $1', [req.params.username]);
    res.json({ available: result.rows.length === 0 });
  } catch (err) {
    console.error('Check username error:', err);
    res.status(500).json({ error: 'Ошибка проверки имени' });
  }
});

// Проверить доступность email
router.get('/check-email/:email', async (req, res) => {
  try {
    const result = await db.query('SELECT id FROM users WHERE email = $1', [req.params.email]);
    res.json({ available: result.rows.length === 0 });
  } catch (err) {
    console.error('Check email error:', err);
    res.status(500).json({ error: 'Ошибка проверки email' });
  }
});

module.exports = router;
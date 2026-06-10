import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import './Admin.css';

export default function Admin() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('stats');
  const [users, setUsers] = useState([]);
  const [trips, setTrips] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      navigate('/dashboard');
      return;
    }
    loadData();
  }, [user, tab]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      if (tab === 'users') {
        const res = await api.get('/admin/users');
        setUsers(res.data);
      } else if (tab === 'trips') {
        const res = await api.get('/admin/trips');
        setTrips(res.data);
      } else if (tab === 'stats') {
        const res = await api.get('/admin/stats');
        setStats(res.data);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка загрузки данных');
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (userId) => {
    if (!window.confirm('Удалить пользователя? Это действие необратимо.')) return;
    try {
      await api.delete(`/admin/users/${userId}`);
      loadData();
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка');
    }
  };

  const deleteTrip = async (tripId) => {
    if (!window.confirm('Удалить поездку?')) return;
    try {
      await api.delete(`/admin/trips/${tripId}`);
      loadData();
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка');
    }
  };

  const changeRole = async (userId, newRole) => {
    try {
      await api.put(`/admin/users/${userId}/role`, { role: newRole });
      loadData();
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка');
    }
  };

  if (!user || user.role !== 'admin') return null;

  return (
    <div className="admin-panel">
      <div className="admin-header">
        <h1 className="section-title">Админ-панель</h1>
        <p className="admin-welcome">Добро пожаловать, {user.username} (администратор)</p>
      </div>

      <div className="admin-tabs">
        <button className={`admin-tab ${tab === 'stats' ? 'active' : ''}`} onClick={() => setTab('stats')}>
          Статистика
        </button>
        <button className={`admin-tab ${tab === 'users' ? 'active' : ''}`} onClick={() => setTab('users')}>
          Пользователи
        </button>
        <button className={`admin-tab ${tab === 'trips' ? 'active' : ''}`} onClick={() => setTab('trips')}>
          Поездки
        </button>
      </div>

      {error && <div className="error-message">{error}</div>}

      {loading ? (
        <div className="loading">Загрузка...</div>
      ) : (
        <div className="admin-content">
          {tab === 'stats' && stats && (
            <div className="stats-grid">
              <div className="stat-card">
                <h3>👥 {stats.users}</h3>
                <p>Пользователей</p>
              </div>
              <div className="stat-card">
                <h3>✈️ {stats.trips}</h3>
                <p>Всего поездок</p>
              </div>
              <div className="stat-card">
                <h3>🌍 {stats.publicTrips}</h3>
                <p>Публичных поездок</p>
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Имя</th>
                    <th>Email</th>
                    <th>Роль</th>
                    <th>Дата регистрации</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id}>
                      <td>{u.id}</td>
                      <td>{u.username}</td>
                      <td>{u.email}</td>
                      <td>
                        <select
                          value={u.role}
                          onChange={(e) => changeRole(u.id, e.target.value)}
                          className="role-select"
                        >
                          <option value="user">Пользователь</option>
                          <option value="admin">Админ</option>
                        </select>
                      </td>
                      <td>{new Date(u.created_at).toLocaleDateString('ru-RU')}</td>
                      <td>
                        {u.id !== user.id && (
                          <button onClick={() => deleteUser(u.id)} className="btn-danger" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
                            Удалить
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'trips' && (
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Название</th>
                    <th>Создатель</th>
                    <th>Направление</th>
                    <th>Видимость</th>
                    <th>Дата создания</th>
                    <th>Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {trips.map(t => (
                    <tr key={t.id}>
                      <td>{t.id}</td>
                      <td>{t.title}</td>
                      <td>{t.creator_name}</td>
                      <td>{t.destination}</td>
                      <td>{t.visibility === 'public' ? 'Публичная' : 'Приватная'}</td>
                      <td>{new Date(t.created_at).toLocaleDateString('ru-RU')}</td>
                      <td>
                        <button onClick={() => deleteTrip(t.id)} className="btn-danger" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
                          Удалить
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
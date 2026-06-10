import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import './Notifications.css';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/notifications')
      .then(res => setNotifications(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const markAsRead = async (id) => {
    await api.put(`/notifications/${id}/read`);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
  };

  const goToTrip = (tripId, notifId) => {
    markAsRead(notifId);
    navigate(`/trip/${tripId}`);
  };

  if (loading) return <div className="loading">Загрузка...</div>;

  return (
    <div className="notifications-container">
      <h2 className="section-title">Уведомления</h2>

      {notifications.length === 0 ? (
        <div className="empty-state">
          <p>🔔 У вас пока нет уведомлений</p>
        </div>
      ) : (
        notifications.map(notif => (
          <div key={notif.id} className={`notification-card ${notif.is_read ? 'read' : 'unread'}`}>
            <div className="notification-content">
              <p>{notif.message}</p>
              <span className="notification-date">
                {new Date(notif.created_at).toLocaleString('ru-RU')}
              </span>
            </div>
            <div className="notification-actions">
              {!notif.is_read && (
                <button onClick={() => markAsRead(notif.id)} className="btn-secondary" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
                  Прочитано
                </button>
              )}
              {notif.trip_id && (
                <button onClick={() => goToTrip(notif.trip_id, notif.id)} className="btn-primary" style={{ padding: '6px 12px', fontSize: '0.85rem' }}>
                  Перейти
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
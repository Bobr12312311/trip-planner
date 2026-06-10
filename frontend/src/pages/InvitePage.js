import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import './InvitePage.css';

export default function InvitePage() {
  const { code } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [trip, setTrip] = useState(null);
  const [error, setError] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/invites/${code}`)
      .then(res => setTrip(res.data))
      .catch(() => setError('Приглашение не найдено или недействительно'))
      .finally(() => setLoading(false));
  }, [code]);

  const acceptInvite = async () => {
    if (!user) {
      navigate(`/login?redirect=/invite/${code}`);
      return;
    }
    try {
      await api.post(`/invites/${code}/accept`);
      setAccepted(true);
    } catch (err) {
      setError(err.response?.data?.error || 'Не удалось принять приглашение');
    }
  };

  if (loading) return <div className="loading">Загрузка...</div>;

  return (
    <div className="invite-container">
      <div className="invite-card">
        {error ? (
          <>
            <div className="invite-icon">❌</div>
            <h2>Ошибка</h2>
            <p>{error}</p>
          </>
        ) : accepted ? (
          <>
            <div className="invite-icon">✅</div>
            <h2>Приглашение принято!</h2>
            <p>Вы присоединились к поездке</p>
            <h3 className="invite-trip-title">{trip?.title}</h3>
            <div className="invite-actions">
              <button onClick={() => navigate(`/trip/${trip.id}`)} className="btn-primary">
                Перейти к поездке
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="invite-icon">✈️</div>
            <h2>Вас приглашают в поездку!</h2>
            <h3 className="invite-trip-title">{trip?.title}</h3>
            <p>📍 {trip?.destination}</p>
            <p>📅 {trip?.start_date} – {trip?.end_date}</p>
            {trip?.description && <p>{trip.description}</p>}
            
            <div className="invite-actions">
              {user ? (
                <button onClick={acceptInvite} className="btn-primary">
                  Принять приглашение
                </button>
              ) : (
                <button onClick={() => navigate(`/login?redirect=/invite/${code}`)} className="btn-primary">
                  Войти и принять
                </button>
              )}
              <button onClick={() => navigate('/')} className="btn-secondary">
                На главную
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import './Discover.css';

export default function Discover() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/trips/public')
      .then(res => setTrips(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Загрузка...</div>;

  return (
    <div className="discover">
      <div className="discover-header">
        <h2 className="section-title">Публичные поездки</h2>
        <p style={{ color: '#888', marginBottom: '20px' }}>
          Здесь вы можете найти открытые поездки других пользователей и присоединиться к ним
        </p>
      </div>

      {trips.length === 0 ? (
        <div className="empty-state">
          <p>😕 Пока нет публичных поездок</p>
          <Link to="/create-trip" className="btn-primary">Создать первую поездку</Link>
        </div>
      ) : (
        <div className="discover-grid">
          {trips.map(trip => (
            <Link to={`/trip/${trip.id}`} key={trip.id} className="discover-card">
              {trip.image_url && (
                <img src={trip.image_url} alt={trip.title} className="discover-card-image" />
              )}
              <div className="discover-card-body">
                <h3>{trip.title}</h3>
                <p>📍 {trip.destination}</p>
                <p>📅 {trip.start_date} – {trip.end_date}</p>
                {trip.budget && <p>💰 {trip.budget} ₽</p>}
                <p style={{ color: '#999', fontSize: '0.85rem', marginTop: '8px' }}>
                  Создатель: {trip.creator_name}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
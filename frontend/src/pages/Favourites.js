import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import './Favourites.css';

export default function Favourites() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFavourites();
  }, []);

  const loadFavourites = () => {
    api.get('/favourites')
      .then(res => setTrips(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  const removeFav = async (tripId) => {
    await api.delete(`/favourites/${tripId}`);
    loadFavourites();
  };

  if (loading) return <div className="loading">Загрузка...</div>;

  return (
    <div>
      <h2 className="section-title">Избранные поездки</h2>

      {trips.length === 0 ? (
        <div className="empty-state">
          <p>❤️ У вас пока нет избранных поездок</p>
          <p style={{ color: '#888', marginTop: '8px' }}>
            Добавляйте поездки в избранное, чтобы быстро к ним возвращаться
          </p>
        </div>
      ) : (
        <div className="favourites-grid">
          {trips.map(trip => (
            <div key={trip.id} className="favourite-card-wrapper">
              <Link to={`/trip/${trip.id}`} className="favourite-card">
                {trip.image_url && (
                  <img src={trip.image_url} alt={trip.title} className="favourite-card-image" />
                )}
                <div className="favourite-card-body">
                  <h3>{trip.title}</h3>
                  <p>📍 {trip.destination}</p>
                  <p>📅 {trip.start_date} – {trip.end_date}</p>
                  {trip.budget && <p>💰 {trip.budget} ₽</p>}
                  <p style={{ color: '#999', fontSize: '0.85rem' }}>
                    Создатель: {trip.creator_name}
                  </p>
                </div>
              </Link>
              <button onClick={() => removeFav(trip.id)} className="remove-fav-btn">
                Удалить из избранного
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
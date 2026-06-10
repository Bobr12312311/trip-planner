import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import './Dashboard.css';

export default function Dashboard() {
  const { user } = useAuth();
  const [trips, setTrips] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/trips')
      .then(res => setTrips(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filteredTrips = trips.filter(trip => {
    const matchesSearch = trip.title.toLowerCase().includes(search.toLowerCase()) ||
                          trip.destination?.toLowerCase().includes(search.toLowerCase());
    if (filter === 'created') return matchesSearch && trip.creator_id === user?.id;
    if (filter === 'joined') return matchesSearch && trip.creator_id !== user?.id;
    return matchesSearch;
  });

  if (loading) return <div className="loading">Загрузка...</div>;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h2 className="section-title">Мои поездки</h2>
        <Link to="/create-trip" className="btn-primary">+ Новая поездка</Link>
      </div>

      <div className="dashboard-controls">
        <input 
          type="text" 
          placeholder="🔍 Поиск по названию или направлению..." 
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="search-input"
        />
        <select value={filter} onChange={e => setFilter(e.target.value)} className="filter-select">
          <option value="all">Все поездки</option>
          <option value="created">Созданные мной</option>
          <option value="joined">Участвую</option>
        </select>
      </div>

      {filteredTrips.length === 0 ? (
        <div className="empty-state">
          <p>😕 Поездок не найдено</p>
          {trips.length === 0 && (
            <Link to="/create-trip" className="btn-primary">Создать первую поездку</Link>
          )}
        </div>
      ) : (
        <div className="trips-grid">
          {filteredTrips.map(trip => (
            <Link to={`/trip/${trip.id}`} key={trip.id} className="trip-card">
              {trip.image_url && <img src={trip.image_url} alt={trip.title} className="trip-card-image" />}
              <div className="trip-card-body">
                <h3>{trip.title}</h3>
                <p className="trip-destination">{trip.destination}</p>
                <p className="trip-dates">{trip.start_date} – {trip.end_date}</p>
                {trip.budget && <p className="trip-budget">💰 {trip.budget} ₽</p>}
                <span className="trip-creator">Создатель: {trip.creator_name}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
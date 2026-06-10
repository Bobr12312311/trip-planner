import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';
import './EditTrip.css';

export default function EditTrip() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: '',
    description: '',
    destination: '',
    start_date: '',
    end_date: '',
    budget: '',
    transport_type: '',
    visibility: 'private',
    image_url: ''
  });

  useEffect(() => {
    api.get(`/trips/${id}`)
      .then(res => {
        const trip = res.data;
        setForm({
          title: trip.title || '',
          description: trip.description || '',
          destination: trip.destination || '',
          start_date: trip.start_date || '',
          end_date: trip.end_date || '',
          budget: trip.budget || '',
          transport_type: trip.transport_type || '',
          visibility: trip.visibility || 'private',
          image_url: trip.image_url || ''
        });
      })
      .catch(() => navigate('/dashboard'));
  }, [id, navigate]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = {
        ...form,
        budget: form.budget ? parseFloat(form.budget) : null
      };
      await api.put(`/trips/${id}`, data);
      navigate(`/trip/${id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка обновления');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-card">
      <h2>Редактирование поездки</h2>
      <p className="form-subtitle">Измените информацию о путешествии</p>

      {error && <div className="error-message">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Название *</label>
          <input type="text" name="title" value={form.title} onChange={handleChange} required />
        </div>

        <div className="form-group">
          <label>Описание</label>
          <textarea name="description" value={form.description} onChange={handleChange} />
        </div>

        <div className="form-group">
          <label>Направление *</label>
          <input type="text" name="destination" value={form.destination} onChange={handleChange} required />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Дата начала</label>
            <input type="date" name="start_date" value={form.start_date} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Дата окончания</label>
            <input type="date" name="end_date" value={form.end_date} onChange={handleChange} />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Бюджет (₽)</label>
            <input type="number" name="budget" value={form.budget} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label>Транспорт</label>
            <select name="transport_type" value={form.transport_type} onChange={handleChange}>
              <option value="">Не выбрано</option>
              <option value="Самолёт">Самолёт</option>
              <option value="Поезд">Поезд</option>
              <option value="Автомобиль">Автомобиль</option>
              <option value="Автобус">Автобус</option>
              <option value="Корабль">Корабль</option>
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Видимость</label>
            <select name="visibility" value={form.visibility} onChange={handleChange}>
              <option value="private">Приватная</option>
              <option value="public">Публичная</option>
            </select>
          </div>
          <div className="form-group">
            <label>URL обложки</label>
            <input type="text" name="image_url" value={form.image_url} onChange={handleChange} />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Сохранение...' : 'Сохранить изменения'}
          </button>
          <button type="button" className="btn-secondary" onClick={() => navigate(`/trip/${id}`)}>
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
}
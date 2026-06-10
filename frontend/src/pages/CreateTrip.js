import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import './CreateTrip.css';

export default function CreateTrip() {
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
      const res = await api.post('/trips', data);
      navigate(`/trip/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Ошибка создания поездки');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-card">
      <h2>Создание поездки</h2>
      <p className="form-subtitle">Заполните информацию о вашем путешествии</p>

      {error && <div className="error-message">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Название *</label>
          <input
            type="text"
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="Например: Путешествие в Париж"
            required
          />
        </div>

        <div className="form-group">
          <label>Описание</label>
          <textarea
            name="description"
            value={form.description}
            onChange={handleChange}
            placeholder="Опишите вашу поездку, планы, ожидания..."
          />
        </div>

        <div className="form-group">
          <label>Направление *</label>
          <input
            type="text"
            name="destination"
            value={form.destination}
            onChange={handleChange}
            placeholder="Город, страна"
            required
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Дата начала</label>
            <input
              type="date"
              name="start_date"
              value={form.start_date}
              onChange={handleChange}
            />
          </div>
          <div className="form-group">
            <label>Дата окончания</label>
            <input
              type="date"
              name="end_date"
              value={form.end_date}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Бюджет (₽)</label>
            <input
              type="number"
              name="budget"
              value={form.budget}
              onChange={handleChange}
              placeholder="50000"
            />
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
              <option value="private">Приватная (только по приглашению)</option>
              <option value="public">Публичная (видна всем)</option>
            </select>
          </div>
          <div className="form-group">
            <label>URL обложки</label>
            <input
              type="text"
              name="image_url"
              value={form.image_url}
              onChange={handleChange}
              placeholder="https://example.com/image.jpg"
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Создание...' : 'Создать поездку'}
          </button>
          <button type="button" className="btn-secondary" onClick={() => navigate(-1)}>
            Отмена
          </button>
        </div>
      </form>
    </div>
  );
}
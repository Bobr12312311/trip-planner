import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Home.css';

export default function Home() {
  const { user } = useAuth();

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-content">
          <h1 className="hero-title">Планируйте путешествия <span className="highlight">вместе</span></h1>
          <p className="hero-text">
            Создавайте маршруты, приглашайте друзей, делитесь расходами и делайте каждую поездку незабываемой.
          </p>
          <div className="hero-actions">
            {user ? (
              <Link to="/dashboard" className="btn-primary btn-large">Мои поездки</Link>
            ) : (
              <>
                <Link to="/register" className="btn-primary btn-large">Начать бесплатно</Link>
                <Link to="/discover" className="btn-secondary btn-large">Смотреть поездки</Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="features">
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">📍</div>
            <h3>Маршруты</h3>
            <p>Создавайте детальные маршруты с программой по дням и временем</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">💰</div>
            <h3>Бюджет</h3>
            <p>Ведите учёт расходов и планируйте бюджет поездки</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">👥</div>
            <h3>Совместно</h3>
            <p>Приглашайте участников и планируйте вместе в реальном времени</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">🔗</div>
            <h3>Делитесь</h3>
            <p>Отправляйте ссылки на поездки или делайте их публичными</p>
          </div>
        </div>
      </section>
    </div>
  );
}
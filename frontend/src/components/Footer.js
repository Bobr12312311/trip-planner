import React from 'react';
import { Link } from 'react-router-dom';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-grid">
          <div className="footer-section">
            <h3 className="footer-logo">✦ TripPlanner</h3>
            <p>Сервис для совместного планирования путешествий. Создавайте маршруты, делитесь расходами и находите попутчиков.</p>
          </div>
          
          <div className="footer-section">
            <h4>Навигация</h4>
            <ul>
              <li><Link to="/">Главная</Link></li>
              <li><Link to="/discover">Публичные поездки</Link></li>
              <li><Link to="/dashboard">Мои поездки</Link></li>
              <li><Link to="/favourites">Избранное</Link></li>
            </ul>
          </div>
          
          <div className="footer-section">
            <h4>Сервис</h4>
            <ul>
              <li><Link to="/create-trip">Создать поездку</Link></li>
              <li><Link to="/profile">Профиль</Link></li>
              <li><Link to="/notifications">Уведомления</Link></li>
            </ul>
          </div>
          
          <div className="footer-section">
            <h4>Контакты</h4>
            <ul>
              <li>Email: support@tripplanner.ru</li>
              <li>Телефон: +7 (999) 123-45-67</li>
              <li>Telegram: @tripplanner</li>
            </ul>
          </div>
        </div>
        
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} TripPlanner. Дипломный проект. Все права защищены.</p>
        </div>
      </div>
    </footer>
  );
}
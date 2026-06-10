import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Header.css';

export default function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
    setMenuOpen(false);
  };

  const isActive = (path) => location.pathname === path ? 'nav-link active' : 'nav-link';

  return (
    <header className="header">
      <div className="header-container">
        <Link to="/" className="logo">
          <span className="logo-icon">✦</span> TripPlanner
        </Link>
        
        <button className="mobile-menu-btn" onClick={() => setMenuOpen(!menuOpen)}>
          ☰
        </button>

        <nav className={`nav-menu ${menuOpen ? 'open' : ''}`}>
          {user ? (
            <>
              <Link to="/dashboard" className={isActive('/dashboard')} onClick={() => setMenuOpen(false)}>
                Мои поездки
              </Link>
              <Link to="/discover" className={isActive('/discover')} onClick={() => setMenuOpen(false)}>
                Публичные
              </Link>
              <Link to="/favourites" className={isActive('/favourites')} onClick={() => setMenuOpen(false)}>
                Избранное
              </Link>
              <Link to="/notifications" className={isActive('/notifications')} onClick={() => setMenuOpen(false)}>
                Уведомления
              </Link>
              {user?.role === 'admin' && (
  <Link to="/admin" className={isActive('/admin')} onClick={() => setMenuOpen(false)}>
    Админ-панель
  </Link>
)}
              <Link to="/profile" className={isActive('/profile')} onClick={() => setMenuOpen(false)}>
                Профиль
              </Link>
              <button onClick={handleLogout} className="btn-logout">
                Выйти
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className={isActive('/login')} onClick={() => setMenuOpen(false)}>
                Войти
              </Link>
              <Link to="/register" className="btn-register" onClick={() => setMenuOpen(false)}>
                Регистрация
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
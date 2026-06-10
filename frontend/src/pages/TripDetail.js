import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import './TripDetail.css';

export default function TripDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [trip, setTrip] = useState(null);
  const [tab, setTab] = useState('overview');
  const [participants, setParticipants] = useState([]);
  const [itinerary, setItinerary] = useState([]);
  const [comments, setComments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [isFav, setIsFav] = useState(false);
  const [loading, setLoading] = useState(true);

  const [myRequest, setMyRequest] = useState(null);
  const [joinRequests, setJoinRequests] = useState([]);

  const [inviteInput, setInviteInput] = useState('');
  const [inviteMsg, setInviteMsg] = useState('');
  const [newItem, setNewItem] = useState({ title: '', description: '', item_date: '', item_time: '' });
  const [expForm, setExpForm] = useState({ amount: '', description: '', category: '', expense_date: '' });
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    loadTrip();
    loadParticipants();
    loadItinerary();
    loadComments();
    loadExpenses();
  }, [id]);

  const loadTrip = async () => {
    try {
      const res = await api.get(`/trips/${id}`);
      setTrip(res.data);
      checkFav();
    } catch (err) {
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const checkFav = async () => {
    try {
      const res = await api.get('/favourites');
      setIsFav(res.data.some(f => f.id === parseInt(id)));
    } catch {}
  };

  const loadParticipants = () => api.get(`/trips/${id}/participants`).then(res => setParticipants(res.data));
  const loadItinerary = () => api.get(`/trips/${id}/itinerary`).then(res => setItinerary(res.data));
  const loadComments = () => api.get(`/comments/${id}`).then(res => setComments(res.data));
  const loadExpenses = () => api.get(`/expenses/${id}`).then(res => setExpenses(res.data));

  const loadMyRequest = async () => {
    try {
      const res = await api.get(`/trips/${id}/my-join-request`);
      setMyRequest(res.data);
    } catch {}
  };

  const loadJoinRequests = async () => {
    try {
      const res = await api.get(`/trips/${id}/join-requests`);
      setJoinRequests(res.data);
    } catch {}
  };

  useEffect(() => {
    if (trip && user) {
      if (trip.creator_id !== user.id) {
        loadMyRequest();
      } else {
        loadJoinRequests();
      }
    }
  }, [trip, user, id]);

  const toggleFav = async () => {
    if (isFav) {
      await api.delete(`/favourites/${id}`);
      setIsFav(false);
    } else {
      await api.post(`/favourites/${id}`);
      setIsFav(true);
    }
  };

  const copyInviteLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/invite/${trip.invite_code}`);
    alert('Ссылка скопирована!');
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post('/notifications/invite', { emailOrUsername: inviteInput, tripId: id });
      setInviteMsg(res.data.message);
      setInviteInput('');
    } catch (err) {
      setInviteMsg(err.response?.data?.error || 'Ошибка');
    }
  };

  const addItineraryItem = async (e) => {
    e.preventDefault();
    await api.post(`/trips/${id}/itinerary`, newItem);
    setNewItem({ title: '', description: '', item_date: '', item_time: '' });
    loadItinerary();
  };

  const addExpense = async (e) => {
    e.preventDefault();
    await api.post(`/expenses/${id}`, { ...expForm, amount: parseFloat(expForm.amount) });
    setExpForm({ amount: '', description: '', category: '', expense_date: '' });
    loadExpenses();
  };

  const addComment = async (e) => {
    e.preventDefault();
    await api.post(`/comments/${id}`, { message: commentText });
    setCommentText('');
    loadComments();
  };

  const deleteTrip = async () => {
    if (window.confirm('Удалить поездку?')) {
      await api.delete(`/trips/${id}`);
      navigate('/dashboard');
    }
  };

  const leaveTrip = async () => {
    if (window.confirm('Покинуть поездку?')) {
      await api.delete(`/trips/${id}`);
      navigate('/dashboard');
    }
  };

  const sendJoinRequest = async () => {
    try {
      await api.post(`/trips/${id}/join-request`);
      loadMyRequest();
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка');
    }
  };

  const handleJoinRequestAction = async (requestId, action) => {
    try {
      await api.put(`/trips/${id}/join-requests/${requestId}`, { action });
      loadJoinRequests();
      loadParticipants();
    } catch (err) {
      alert(err.response?.data?.error || 'Ошибка');
    }
  };

  if (loading) return <div className="loading">Загрузка...</div>;
  if (!trip) return null;

  const isCreator = trip.creator_id === user?.id;
  const isParticipant = participants.some(p => p.id === user?.id);
  const totalExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);

  return (
    <div className="trip-detail">
      <div className="trip-header">
        <div className="trip-title-section">
          <h2>{trip.title}</h2>
          <p className="trip-meta">Создатель: {trip.creator_name}</p>
        </div>
        <button onClick={toggleFav} className={`btn-secondary btn-fav`}>
          {isFav ? '❤️ В избранном' : '🤍 Добавить в избранное'}
        </button>
      </div>

      {trip.image_url && <img src={trip.image_url} alt={trip.title} className="trip-cover" />}

      <div className="tabs">
        <button className={`tab-button ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>Обзор</button>
        <button className={`tab-button ${tab === 'itinerary' ? 'active' : ''}`} onClick={() => setTab('itinerary')}>Программа</button>
        <button className={`tab-button ${tab === 'expenses' ? 'active' : ''}`} onClick={() => setTab('expenses')}>Расходы</button>
        <button className={`tab-button ${tab === 'discussion' ? 'active' : ''}`} onClick={() => setTab('discussion')}>Обсуждение</button>
        <button className={`tab-button ${tab === 'participants' ? 'active' : ''}`} onClick={() => setTab('participants')}>Участники</button>
      </div>

      <div className="tab-content">
        {tab === 'overview' && (
          <div>
            <div className="info-grid">
              <div className="info-item"><strong>📍 Направление</strong><p>{trip.destination}</p></div>
              <div className="info-item"><strong>📅 Даты</strong><p>{trip.start_date} – {trip.end_date}</p></div>
              {trip.budget && <div className="info-item"><strong>💰 Бюджет</strong><p>{trip.budget} ₽</p></div>}
              {trip.transport_type && <div className="info-item"><strong>🚗 Транспорт</strong><p>{trip.transport_type}</p></div>}
              <div className="info-item"><strong>👁️ Видимость</strong><p>{trip.visibility === 'public' ? 'Публичная' : 'Приватная'}</p></div>
            </div>
            {trip.description && <div className="card"><h3>Описание</h3><p>{trip.description}</p></div>}

            <div className="actions">
              {isCreator ? (
                <>
                  <Link to={`/edit-trip/${trip.id}`} className="btn-primary">Редактировать</Link>
                  <button onClick={deleteTrip} className="btn-danger">Удалить</button>
                </>
              ) : isParticipant ? (
                <button onClick={leaveTrip} className="btn-danger">Покинуть поездку</button>
              ) : (
                <div className="join-request-area">
                  {myRequest && myRequest.status === 'pending' ? (
                    <p>⏳ Заявка отправлена, ожидайте решения.</p>
                  ) : myRequest && myRequest.status === 'rejected' ? (
                    <p>❌ Заявка отклонена. <button onClick={sendJoinRequest} className="btn-primary btn-small">Отправить снова</button></p>
                  ) : (
                    <button onClick={sendJoinRequest} className="btn-primary">Отправить заявку на вступление</button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'itinerary' && (
          <div>
            <h3 style={{ marginBottom: '20px' }}>Программа поездки</h3>
            {isParticipant || isCreator ? (
              <form onSubmit={addItineraryItem} className="itinerary-form">
                <input type="text" placeholder="Название пункта" value={newItem.title} onChange={e => setNewItem({...newItem, title: e.target.value})} required />
                <textarea placeholder="Описание" value={newItem.description} onChange={e => setNewItem({...newItem, description: e.target.value})} />
                <div className="datetime-row">
                  <input type="date" value={newItem.item_date} onChange={e => setNewItem({...newItem, item_date: e.target.value})} />
                  <input type="time" value={newItem.item_time} onChange={e => setNewItem({...newItem, item_time: e.target.value})} />
                </div>
                <button type="submit" className="btn-primary">Добавить пункт</button>
              </form>
            ) : (
              <p>Только участники могут редактировать программу.</p>
            )}
            <div className="itinerary-list">
              {itinerary.map(item => (
                <div key={item.id} className="itinerary-item">
                  <div>
                    <h4>{item.title} {item.item_date && `(${item.item_date} ${item.item_time || ''})`}</h4>
                    <p>{item.description}</p>
                  </div>
                  {(isParticipant || isCreator) && (
                    <button onClick={() => api.delete(`/trips/${id}/itinerary/${item.id}`).then(loadItinerary)} className="btn-secondary btn-small">Удалить</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'expenses' && (
          <div>
            <h3 style={{ marginBottom: '20px' }}>Расходы</h3>
            {isParticipant || isCreator ? (
              <>
                <div className="expense-summary">
                  <div className="expense-total"><h3>{totalExpenses} ₽</h3><p>Всего потрачено</p></div>
                  {trip.budget && <div className="expense-total"><h3>{trip.budget - totalExpenses} ₽</h3><p>Осталось</p></div>}
                </div>
                <form onSubmit={addExpense} className="expense-form">
                  <input type="number" placeholder="Сумма" value={expForm.amount} onChange={e => setExpForm({...expForm, amount: e.target.value})} required />
                  <input type="text" placeholder="Описание" value={expForm.description} onChange={e => setExpForm({...expForm, description: e.target.value})} />
                  <input type="text" placeholder="Категория" value={expForm.category} onChange={e => setExpForm({...expForm, category: e.target.value})} />
                  <input type="date" value={expForm.expense_date} onChange={e => setExpForm({...expForm, expense_date: e.target.value})} />
                  <button type="submit" className="btn-primary">Добавить</button>
                </form>
              </>
            ) : (
              <p>Только участники могут добавлять расходы.</p>
            )}
            <div className="expense-list">
              {expenses.map(exp => (
                <div key={exp.id} className="expense-item">
                  <div className="expense-info">
                    <span className="expense-desc">{exp.description || 'Без описания'}</span>
                    <span className="expense-meta">{exp.category} • {exp.username} • {exp.expense_date}</span>
                  </div>
                  <span className="expense-amount">{exp.amount} ₽</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'discussion' && (
          <div className="comments-section">
            <h3 style={{ marginBottom: '20px' }}>Обсуждение</h3>
            {isParticipant || isCreator ? (
              <form onSubmit={addComment} className="comment-form">
                <textarea value={commentText} onChange={e => setCommentText(e.target.value)} placeholder="Ваш комментарий..." required />
                <button type="submit" className="btn-primary">Отправить</button>
              </form>
            ) : (
              <p>Только участники могут оставлять комментарии.</p>
            )}
            <div className="comments-list">
              {comments.map(comment => (
                <div key={comment.id} className="comment">
                  <div className="comment-header">
                    <span className="comment-author">{comment.username}</span>
                    <span className="comment-date">{new Date(comment.created_at).toLocaleString('ru-RU')}</span>
                  </div>
                  <p className="comment-text">{comment.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'participants' && (
          <div>
            <h3 style={{ marginBottom: '20px' }}>Участники ({participants.length})</h3>
            <div className="participants-list">
              {participants.map(p => (
                <div key={p.id} className="participant-card">
                  <div className="participant-avatar">{p.username.charAt(0).toUpperCase()}</div>
                  <div className="participant-info"><p>{p.username}</p><span>{p.email}</span></div>
                </div>
              ))}
            </div>

            {isCreator && (
              <div className="invite-section">
                <h4>Пригласить участника</h4>
                <form onSubmit={handleInvite} className="invite-form">
                  <input type="text" value={inviteInput} onChange={e => setInviteInput(e.target.value)} placeholder="Email или имя пользователя" required />
                  <button type="submit" className="btn-primary">Пригласить</button>
                </form>
                {inviteMsg && <div className={inviteMsg.includes('Ошибка') ? 'error-message' : 'success-message'}>{inviteMsg}</div>}
                <div className="invite-divider">или</div>
                <button onClick={copyInviteLink} className="btn-secondary" style={{ width: '100%' }}>Копировать ссылку-приглашение</button>

                <div className="join-requests-block" style={{ marginTop: '30px' }}>
                  <h4>Заявки на вступление</h4>
                  {joinRequests.length === 0 && <p>Нет заявок.</p>}
                  {joinRequests.map(req => (
                    <div key={req.id} className="join-request-item">
                      <div>
                        <strong>{req.username}</strong> ({req.email})
                        <span className="request-status">
                          {req.status === 'pending' ? ' (на рассмотрении)' : req.status === 'accepted' ? ' (принята)' : ' (отклонена)'}
                        </span>
                      </div>
                      {req.status === 'pending' && (
                        <div className="request-actions">
                          <button onClick={() => handleJoinRequestAction(req.id, 'accept')} className="btn-primary btn-small">Принять</button>
                          <button onClick={() => handleJoinRequestAction(req.id, 'reject')} className="btn-secondary btn-small">Отклонить</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
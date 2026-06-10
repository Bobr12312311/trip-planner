require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/auth');
const tripRoutes = require('./routes/trips');
const inviteRoutes = require('./routes/invites');
const notificationRoutes = require('./routes/notifications');
const commentRoutes = require('./routes/comments');
const expenseRoutes = require('./routes/expenses');
const favouriteRoutes = require('./routes/favourites');
const adminRoutes = require('./routes/admin'); // <-- ДОБАВЬ ЭТУ СТРОКУ

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/invites', inviteRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/favourites', favouriteRoutes);
app.use('/api/admin', adminRoutes); // <-- ДОБАВЬ ЭТУ СТРОКУ

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
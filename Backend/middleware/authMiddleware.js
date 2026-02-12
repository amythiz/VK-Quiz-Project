const jwt = require('jsonwebtoken');

const authMiddleware = (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Токен отсутствует' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    req.userRole = decoded.role;

    req.user = {
      id: decoded.userId,
      role: decoded.role,
    };

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Неверный токен' });
  }
};

const requireOrganizer = async (req, res, next) => {
  try {

    if (req.user.role !== 'organizer') {
      return res.status(403).json({ 
        error: 'Доступ запрещен. Требуется роль организатора' 
      });
    }
    
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Ошибка проверки прав доступа' });
  }
};

module.exports = { authMiddleware, requireOrganizer };
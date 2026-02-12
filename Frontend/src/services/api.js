import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Интерцептор для добавления токена
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ===== Аутентификация =====
export const register = async (userData) => {
  const response = await api.post('/auth/register', userData);
  if (response.data.token) {
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data.user));
  }
  return response.data;
};

export const login = async (credentials) => {
  const response = await api.post('/auth/login', credentials);
  if (response.data.token) {
    localStorage.setItem('token', response.data.token);
    localStorage.setItem('user', JSON.stringify(response.data.user));
  }
  return response.data;
};

export const getProfile = async () => {
  const response = await api.get('/auth/profile');
  return response.data;
};

export const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

// ===== Квизы =====
export const createQuiz = async (quizData) => {
  const response = await api.post('/quiz', quizData);
  return response.data;
};

export const createQuestion = async (questionData) => {
  console.log('Sending question data:', JSON.stringify(questionData, null, 2));
  const response = await api.post('/quiz/questions', questionData);
  return response.data;
};

export const getQuizzes = async () => {
  const response = await api.get('/quiz');
  return response.data;
};

export const getQuizById = async (id) => {
  const response = await api.get(`/quiz/${id}`);
  return response.data;
};

export const getQuestionsByQuizId = async (quizId) => {
  const response = await api.get(`/quiz/${quizId}/questions`);
  return response.data;
};

export const createQuizSession = async (quizId) => {
  const response = await api.post('/quiz/sessions', { quiz_id: quizId });
  return response.data;
};

export const getSessionByCode = async (code) => {
  const response = await api.get(`/quiz/sessions/code/${code}`);
  return response.data;
};

export const getActiveSessionByQuizId = async (quizId) => {
  const response = await api.get(`/quiz/sessions/active/${quizId}`);
  return response.data;
};

export const getOrganizerSessions = async () => {
  const response = await api.get('/quiz/sessions');
  return response.data;
};

export const getUserSessions = async () => {
  const response = await api.get('/quiz/user/sessions');
  return response.data;
};

export default api;
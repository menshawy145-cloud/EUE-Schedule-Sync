import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_BASE_URL = 'https://eueapp.pythonanywhere.com/api/v1';

async function request(endpoint, options = {}) {
  const token = await AsyncStorage.getItem('@eue_auth_token');
  const headers = { ...(options.headers || {}) };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const timeoutMs = options.timeout || 12000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (response.status === 204) return null;

    const data = await response.json();
    if (!response.ok) {
      const detail = Array.isArray(data?.detail)
        ? data.detail.map((d) => d.msg).join(', ')
        : data?.detail || 'An error occurred';
      throw new Error(detail);
    }
    return data;
  } catch (err) {
    clearTimeout(timer);
    if (err.name === 'AbortError') {
      throw new Error('Network request timed out. Please check your connection and try again.');
    }
    if (err.message === 'Failed to fetch' || err.message?.toLowerCase().includes('networkerror')) {
      throw new Error('Unable to reach the server. Please check your internet connection or try again in a few seconds.');
    }
    throw err;
  }
}

export const api = {
  auth: {
    sendVerificationCode: (payload) => request('/auth/send-verification-code', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
    signup: (userData) => request('/auth/signup', { method: 'POST', body: JSON.stringify(userData) }),
    login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    forgotPassword: (payload) => request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
    resetPassword: (payload) => request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
    getMe: () => request('/auth/me'),
  },
  users: {
    searchByStudentId: (studentId) => request(`/users/search?student_id=${encodeURIComponent(studentId)}`),
    updateLocation: (payload) => request('/users/location', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  },
  messages: {
    getConversations: () => request('/messages/conversations'),
    getUnreadCount: () => request('/messages/unread-count'),
    markRead: (friendId) => request(`/messages/${friendId}/read`, { method: 'PUT' }),
    getMessages: (friendId) => request(`/messages/${friendId}`),
    sendMessage: (friendId, content) => request(`/messages/${friendId}`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
  },
  schedules: {
    getAll: (day) => request(day ? `/schedules/?day=${encodeURIComponent(day)}` : '/schedules/'),
    create: (courseData) => request('/schedules/', { method: 'POST', body: JSON.stringify(courseData) }),
    createBatch: (courses) => request('/schedules/batch', { method: 'POST', body: JSON.stringify({ courses }) }),
    toggleCancel: (id) => request(`/schedules/${id}/toggle-cancel`, { method: 'PUT' }),
    clearAll: () => request('/schedules/clear-all', { method: 'DELETE' }),
    uploadTimetableImage: (fileObj) => {
      const formData = new FormData();
      if (fileObj) formData.append('file', fileObj);
      return request('/schedules/upload-image', { method: 'POST', body: formData });
    },
    getFriendOverlap: (friendId) => request(`/schedules/friends/${friendId}/overlap`),
    getGroupOverlap: (friendIds) => request('/schedules/group-overlap', {
      method: 'POST',
      body: JSON.stringify({ friend_ids: friendIds }),
    }),
    delete: (id) => request(`/schedules/${id}`, { method: 'DELETE' }),
  },
  friends: {
    sendRequest: (targetStudentId) => request('/friends/requests', { method: 'POST', body: JSON.stringify({ target_student_id: targetStudentId }) }),
    getPendingRequests: () => request('/friends/requests/pending'),
    getSentRequests: () => request('/friends/requests/sent'),
    respondRequest: (requestId, action) => request(`/friends/requests/${requestId}/respond`, { method: 'POST', body: JSON.stringify({ action }) }),
    getAll: () => request('/friends/'),
    getFriendSchedule: (friendId) => request(`/friends/${friendId}/schedule`),
    removeFriend: (friendId) => request(`/friends/${friendId}`, { method: 'DELETE' }),
  },
  dashboard: {
    getDashboard: (dayOffset = 0, targetTime = null) => {
      let url = `/dashboard/?day_offset=${dayOffset}`;
      if (targetTime) {
        url += `&target_time=${encodeURIComponent(targetTime)}`;
      }
      return request(url);
    },
  },
};

// Gọi REST API bằng fetch() với cookie phiên HttpOnly (credentials: 'include').
export async function request(path, { method = 'GET', body, isForm = false } = {}) {
  const options = { method, credentials: 'include', headers: {} };
  if (body !== undefined) {
    if (isForm) {
      options.body = body;
    } else {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);
    }
  }
  const res = await fetch(`/api${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Lỗi ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const authService = {
  me: () => request('/auth/me'),
  login: (body) => request('/auth/login', { method: 'POST', body }),
  sendRegisterOtp: (body) => request('/auth/register/send-otp', { method: 'POST', body }),
  register: (body) => request('/auth/register', { method: 'POST', body }),
  sendResetOtp: (body) => request('/auth/forgot-password/send-otp', { method: 'POST', body }),
  resetPassword: (body) => request('/auth/forgot-password/reset', { method: 'POST', body }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  demoAccounts: () => request('/auth/demo-accounts'),
  demoSwitch: (userId) => request('/auth/demo-switch', { method: 'POST', body: { userId } }),
};

export const userService = {
  getMe: () => request('/users/me'),
  warnings: () => request('/users/me/warnings'),
  updateMe: (body) => request('/users/me', { method: 'PUT', body }),
  uploadAvatar: (file) => {
    const fd = new FormData();
    fd.append('avatar', file);
    return request('/users/me/avatar', { method: 'POST', body: fd, isForm: true });
  },
  changePassword: (body) => request('/users/me/password', { method: 'PUT', body }),
  getPublic: (id) => request(`/users/${id}`),
};

export const postService = {
  list: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') qs.set(k, v);
    });
    const q = qs.toString();
    return request(`/posts${q ? `?${q}` : ''}`);
  },
  mine: () => request('/posts/mine'),
  get: (id) => request(`/posts/${id}`),
  create: (formData) => request('/posts', { method: 'POST', body: formData, isForm: true }),
  update: (id, formData) => request(`/posts/${id}`, { method: 'PUT', body: formData, isForm: true }),
  setVisibility: (id, hidden) => request(`/posts/${id}/visibility`, { method: 'PATCH', body: { hidden } }),
  remove: (id) => request(`/posts/${id}`, { method: 'DELETE' }),
};

export const requestService = {
  sent: () => request('/requests/sent'),
  received: () => request('/requests/received'),
  create: (body) => request('/requests', { method: 'POST', body }),
  withdraw: (id) => request(`/requests/${id}/withdraw`, { method: 'POST' }),
  accept: (id) => request(`/requests/${id}/accept`, { method: 'POST' }),
  reject: (id) => request(`/requests/${id}/reject`, { method: 'POST' }),
};

export const tripService = {
  list: () => request('/trips'),
  reportLate: (id, body) => request(`/trips/${id}/late`, { method: 'POST', body }),
  respondLate: (id, decision) => request(`/trips/${id}/late/respond`, { method: 'POST', body: { decision } }),
  cancel: (id, payload) => {
    if (payload instanceof FormData) {
      return request(`/trips/${id}/cancel`, { method: 'POST', body: payload, isForm: true });
    }
    const body = typeof payload === 'string' ? { reason: payload } : payload;
    return request(`/trips/${id}/cancel`, { method: 'POST', body });
  },
  complete: (id) => request(`/trips/${id}/complete`, { method: 'POST' }),
  review: (id, body) => request(`/trips/${id}/review`, { method: 'POST', body }),
};

export const conversationService = {
  list: () => request('/conversations'),
  unreadCount: () => request('/conversations/unread-count'),
  open: (userId) => request('/conversations', { method: 'POST', body: { userId } }),
  messages: (id) => request(`/conversations/${id}/messages`),
  send: (id, text) => request(`/conversations/${id}/messages`, { method: 'POST', body: { text } }),
};

export const reportService = {
  create: (body) => request('/reports', { method: 'POST', body }),
};

export const adminService = {
  stats: () => request('/admin/stats'),
  posts: (moderation = 'pending') => request(`/admin/posts?moderation=${moderation}`),
  moderatePost: (id, decision, note = '') =>
    request(`/admin/posts/${id}/moderate`, { method: 'POST', body: { decision, note } }),
  checkPostWithAi: (postId) => request('/ai/check-post', { method: 'POST', body: { postId } }),
  removePost: (id, note = '') => request(`/admin/posts/${id}/remove`, { method: 'POST', body: { note } }),
  users: ({ q = '', status = '' } = {}) => {
    const qs = new URLSearchParams();
    if (q) qs.set('q', q);
    if (status) qs.set('status', status);
    const s = qs.toString();
    return request(`/admin/users${s ? `?${s}` : ''}`);
  },
  setUserStatus: (id, status, reason = '') =>
    request(`/admin/users/${id}/status`, { method: 'PATCH', body: { status, reason } }),
  reports: (status = 'pending') => request(`/admin/reports?status=${status}`),
  resolveReport: (id, action, note = '') =>
    request(`/admin/reports/${id}/resolve`, { method: 'POST', body: { action, note } }),
};

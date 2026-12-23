// TODO: Replace with backend JWT/session auth for production

const ADMIN_SESSION_KEY = 'kartline_admin_session_v2';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export function getAdminSession() {
  try {
    const raw = window.localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.role !== 'admin') return null;
    if (parsed.expiresAt && Date.now() > Number(parsed.expiresAt)) {
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function isAdminAuthenticated() {
  return Boolean(getAdminSession());
}

export async function loginAdmin(email, password) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const rawPassword = String(password || '');

  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Please enter a valid email address.');
  }
  if (!rawPassword) {
    throw new Error('Please enter your password.');
  }

  const expectedEmail = String(import.meta.env.VITE_ADMIN_EMAIL || '').trim().toLowerCase();
  const expectedPassword = String(import.meta.env.VITE_ADMIN_PASSWORD || '');

  // Brief delay for realistic loading state feedback
  await new Promise((resolve) => setTimeout(resolve, 300));

  if (!expectedEmail || !expectedPassword) {
    throw new Error('Admin credentials are not configured in environment.');
  }

  // Generic error message so neither email nor password existence is leaked
  if (normalizedEmail !== expectedEmail || rawPassword !== expectedPassword) {
    throw new Error('Invalid email or password.');
  }

  const now = Date.now();
  const session = {
    email: expectedEmail,
    name: 'Store Admin',
    role: 'admin',
    loggedInAt: new Date(now).toISOString(),
    expiresAt: now + SESSION_TTL_MS,
  };

  window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
  return session;
}

export function logoutAdmin() {
  try {
    window.localStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

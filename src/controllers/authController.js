import AuthService from '../services/AuthService.js';

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === 'true',
  sameSite: 'strict',
  maxAge: 60 * 60 * 1000,
};

export default {
  showLogin: (_req, res) => res.render('auth/login', { error: null }),
  showRegister: (_req, res) => res.render('auth/register', { error: null }),

  async register(req, res) {
    try {
      const { token } = await AuthService.register(req.body);
      res.cookie('token', token, COOKIE_OPTS).redirect('/chat');
    } catch (err) {
      res.render('auth/register', { error: err.message });
    }
  },

  async login(req, res) {
    try {
      const { token } = await AuthService.login(req.body);
      res.cookie('token', token, COOKIE_OPTS).redirect('/chat');
    } catch (err) {
      res.render('auth/login', { error: err.message });
    }
  },

  logout(_req, res) {
    res.clearCookie('token').redirect('/auth/login');
  },
};
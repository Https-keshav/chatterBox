import AuthService from '../services/AuthService.js';

export default (req, res, next) => {
  try {
    const token = req.cookies?.token;
    if (!token) return res.redirect('/auth/login');

    req.user = AuthService.verifyToken(token);
    next();
  } catch {
    res.clearCookie('token');
    res.redirect('/auth/login');
  }
};
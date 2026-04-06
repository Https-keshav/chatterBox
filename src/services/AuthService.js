import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import UserModel from '../models/User.js';

const SALT_ROUNDS = 12;

const AuthService = {
  async register({ username, email, password }) {
    const existing = await UserModel.findByEmail(email);
    if (existing) {
      throw Object.assign(new Error('Email already in use'), { statusCode: 409 });
    }

    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await UserModel.create({ username, email, password: hash });
    return { user, token: AuthService.signToken(user) };
  },

  async login({ email, password }) {
    const user = await UserModel.findByEmail(email);
    if (!user) {
      throw Object.assign(new Error('Invalid credentials'), { statusCode: 401 });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      throw Object.assign(new Error('Invalid credentials'), { statusCode: 401 });
    }

    return { user, token: AuthService.signToken(user) };
  },

  signToken(user) {
    return jwt.sign(
      { userId: user.id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRY ?? '1h' }
    );
  },

  verifyToken(token) {
    return jwt.verify(token, process.env.JWT_SECRET);
  },
};

export default AuthService;
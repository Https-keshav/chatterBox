import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import ctrl from '../controllers/authController.js';

const router = Router();

const validateRegister = [
  body('username')
    .trim()
    .isLength({ min: 3, max: 30 })
    .withMessage('Username must be 3-30 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Letters, numbers, underscore only'),
  body('email')
    .normalizeEmail()
    .isEmail()
    .withMessage('Valid email required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters'),
];

const validateLogin = [
  body('email').normalizeEmail().isEmail(),
  body('password').notEmpty(),
];

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const view = req.path.includes('register') ? 'auth/register' : 'auth/login';
    return res.render(view, { error: errors.array()[0].msg });
  }
  next();
};

router.get('/login', ctrl.showLogin);
router.get('/register', ctrl.showRegister);
router.post('/register', validateRegister, handleValidation, ctrl.register);
router.post('/login', validateLogin, handleValidation, ctrl.login);
router.post('/logout', ctrl.logout);

export default router;
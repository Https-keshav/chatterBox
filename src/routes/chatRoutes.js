import { Router } from 'express';
import ctrl from '../controllers/chatController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

router.use(authMiddleware);

router.get('/chat', ctrl.index);
router.get('/api/conversations', ctrl.getConversations);
router.post('/api/conversations', ctrl.createConversation);
router.get('/api/conversations/:id/messages', ctrl.getMessages);
router.get('/api/users/search', ctrl.searchUsers);

export default router;
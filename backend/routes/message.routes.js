import express from 'express';
import protectedRoute from '../middleware/protectedRoute.js';
import { getRoomMessages, sendMessage } from '../controllers/message.controllers.js';

const router = express.Router();

router.use(protectedRoute);

router.get('/:roomId', getRoomMessages);
router.post('/message/send', sendMessage);

export default router;

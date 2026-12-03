import express from 'express';
import protectedRoute from '../middleware/protectedRoute.js';
import {
  acceptFriendRequest,
  acceptGameRequest,
  declineFriendRequest,
  declineGameRequest,
  getUnreadRequests,
  markAllAsRead,
  markNotificationAsRead,
  sendFriendRequest,
  sendGameRequest,
} from '../controllers/notification.controllers.js';

const router = express.Router();

router.use(protectedRoute);

router.get('/requests', getUnreadRequests);
router.delete('/markAsRead/:id', markNotificationAsRead);
router.delete('/markAsRead', markAllAsRead);
router.post('/send/friend-request/:id', sendFriendRequest);
router.post('/send/accept-request/:id', acceptFriendRequest);
router.post('/send/deny-request/:id', declineFriendRequest);
router.post('/game/send/:id', sendGameRequest);
router.post('/game/accept/:id', acceptGameRequest);
router.post('/game/decline/:id', declineGameRequest);

export default router;

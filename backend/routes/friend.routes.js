import express from 'express';
import protectedRoute from '../middleware/protectedRoute.js';
import {
  acceptFriendRequest,
  declineFriendRequest,
  removeFriend,
  sendFriendRequest,
} from '../controllers/friend.controllers.js';

const router = express.Router();

router.use(protectedRoute);

router.delete('/remove/:id', removeFriend);
router.post('/request/:id', sendFriendRequest);
router.post('/accept/:id', acceptFriendRequest);
router.post('/decline/:id', declineFriendRequest);

export default router;

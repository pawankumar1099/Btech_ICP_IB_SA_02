import express from 'express';
import protectedRoute from '../middleware/protectedRoute.js';
import {
  acceptFriendRequest,
  acceptGameRequest,
  changeSettings,
  checkSavedGameState,
  declineFriendRequest,
  declineGameRequest,
  editProfile,
  getAdminStatus,
  getFriendRequests,
  getFriends,
  getGameHistoryAnalytics,
  getGamePlayersDetails,
  getGameRequests,
  getLeaderboard,
  getPlayerById,
  getProfile,
  getSettings,
  listAllGames,
  listAllUsers,
  listOtherUsers,
  listUserNotifications,
  loadStatusByRoomId,
  markNotificationTypesRead,
  markSingleNotificationRead,
  saveAiGameDetails,
  saveGameDetails,
  saveGameReconnectState,
  saveStatusByRoomAndColor,
  searchUsers,
  sendFriendRequest,
  sendGameRequest,
} from '../controllers/user.controllers.js';

const router = express.Router();

router.use(protectedRoute);

router.get('/search', searchUsers);
router.get('/requests', getFriendRequests);
router.post('/send/friend-request/:id', sendFriendRequest);
router.post('/send/accept-request/:id', acceptFriendRequest);
router.post('/send/deny-request/:id', declineFriendRequest);

router.get('/game/get', getGameRequests);
router.post('/game/send/:id', sendGameRequest);
router.post('/game/accept/:id', acceptGameRequest);
router.post('/game/decline/:id', declineGameRequest);
router.post('/game/save', saveGameDetails);
router.post('/game/save-ai', saveAiGameDetails);
router.post('/game/players/details', getGamePlayersDetails);
router.post('/game/reconnect', saveGameReconnectState);
router.get('/game/check', checkSavedGameState);
router.post('/game/save-status', saveStatusByRoomAndColor);
router.post('/game/load-status/:roomId', loadStatusByRoomId);

router.get('/get/player/:id', getPlayerById);
router.get('/profile', getProfile);
router.get('/', listOtherUsers);
router.put('/edit/profile', editProfile);
router.get('/leaderboard', getLeaderboard);
router.get('/friends', getFriends);
router.put('/notifications/read', markNotificationTypesRead);
router.post('/notification/read/:id', markSingleNotificationRead);
router.get('/gameHistory', getGameHistoryAnalytics);
router.get('/all', listAllUsers);
router.get('/notifications', listUserNotifications);
router.get('/games', listAllGames);
router.get('/settings', getSettings);
router.post('/settings/change', changeSettings);
router.get('/admin', getAdminStatus);

export default router;

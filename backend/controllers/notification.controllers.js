import Notification from '../models/notification.model.js';
import Challenge from '../models/challenge.model.js';
import {
  acceptFriendRequest,
  declineFriendRequest,
  sendFriendRequest,
} from './friend.controllers.js';

export const getUnreadRequests = async (req, res) => {
  try {
    const userId = req.user._id;
    const [notifications, challenges] = await Promise.all([
      Notification.find({ to: userId, isRead: false })
        .populate('from', 'username elo profileImg')
        .sort({ createdAt: -1 }),
      Challenge.find({ guest: userId, status: 'pending', isRead: false })
        .populate('host', 'username elo profileImg')
        .sort({ createdAt: -1 }),
    ]);

    return res.status(200).json({ notifications, challenges });
  } catch (error) {
    console.error('getUnreadRequests error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const markNotificationAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    await Notification.findOneAndDelete({ _id: id, to: req.user._id });
    return res.status(200).json({ message: 'Notification marked as read' });
  } catch (error) {
    console.error('markNotificationAsRead error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany({ to: req.user._id, isRead: false }, { isRead: true });
    return res.status(200).json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error('markAllAsRead error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const sendGameRequest = async (req, res) => {
  try {
    const sender = req.user;
    const { id: receiverId } = req.params;
    const { gameId, roomId, timeControl = 600, mode = 'rated', color = 'random' } = req.body || {};

    const resolvedRoomId = roomId || gameId || `room_${sender._id}_${receiverId}_${Date.now()}`;

    const notification = await Notification.create({
      from: sender._id,
      to: receiverId,
      gameId: resolvedRoomId,
      type: 'game-request',
      message: `${sender.username} challenged you to a chess match`,
    });

    const challenge = await Challenge.create({
      host: sender._id,
      guest: receiverId,
      hostInfo: {
        username: sender.username,
        elo: sender.elo,
        profileImg: sender.profileImg,
      },
      roomId: resolvedRoomId,
      timeControl,
      mode,
      color,
      status: 'pending',
    });

    return res.status(201).json({ notification, challenge, roomId: resolvedRoomId });
  } catch (error) {
    console.error('sendGameRequest error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const acceptGameRequest = async (req, res) => {
  try {
    const { id: senderId } = req.params;
    const { roomId } = req.body || {};

    const challenge = await Challenge.findOneAndUpdate(
      { host: senderId, guest: req.user._id, status: 'pending' },
      { status: 'accepted', isRead: true, ...(roomId ? { roomId } : {}) },
      { new: true, sort: { createdAt: -1 } }
    );

    await Notification.deleteMany({
      from: senderId,
      to: req.user._id,
      type: 'game-request',
    });

    await Notification.create({
      from: req.user._id,
      to: senderId,
      gameId: challenge?.roomId || roomId || null,
      type: 'game-accept',
      message: `${req.user.username} accepted your game challenge`,
    });

    return res.status(200).json({ message: 'Game request accepted', challenge });
  } catch (error) {
    console.error('acceptGameRequest error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const declineGameRequest = async (req, res) => {
  try {
    const { id: senderId } = req.params;

    await Challenge.updateMany(
      { host: senderId, guest: req.user._id, status: 'pending' },
      { status: 'declined', isRead: true }
    );

    await Notification.deleteMany({
      from: senderId,
      to: req.user._id,
      type: 'game-request',
    });

    return res.status(200).json({ message: 'Game request declined' });
  } catch (error) {
    console.error('declineGameRequest error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export { sendFriendRequest, acceptFriendRequest, declineFriendRequest };

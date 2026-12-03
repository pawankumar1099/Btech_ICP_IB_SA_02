import User from '../models/user.model.js';
import FriendRequest from '../models/friendRequest.model.js';
import Notification from '../models/notification.model.js';

export const sendFriendRequest = async (req, res) => {
  try {
    const senderId = req.user._id;
    const { id: receiverId } = req.params;

    if (String(senderId) === String(receiverId)) {
      return res.status(400).json({ error: 'Cannot add yourself as a friend' });
    }

    const receiver = await User.findById(receiverId);
    if (!receiver) {
      return res.status(404).json({ error: 'User not found' });
    }

    const alreadyFriends = req.user.friends.some((fid) => String(fid) === String(receiverId));
    if (alreadyFriends) {
      return res.status(400).json({ error: 'Users are already friends' });
    }

    const existing = await FriendRequest.findOne({
      from: senderId,
      to: receiverId,
      type: 'send',
    });
    if (existing) {
      return res.status(200).json({ message: 'Friend request already pending', request: existing });
    }

    const request = await FriendRequest.create({
      from: senderId,
      to: receiverId,
      type: 'send',
    });

    await Notification.create({
      from: senderId,
      to: receiverId,
      type: 'friend-request',
      message: `${req.user.username} sent you a friend request`,
    });

    return res.status(201).json({ message: 'Friend request sent', request });
  } catch (error) {
    console.error('sendFriendRequest error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const acceptFriendRequest = async (req, res) => {
  try {
    const receiverId = req.user._id;
    const { id: senderId } = req.params;

    await User.findByIdAndUpdate(receiverId, { $addToSet: { friends: senderId } });
    await User.findByIdAndUpdate(senderId, { $addToSet: { friends: receiverId } });

    await FriendRequest.deleteMany({
      $or: [
        { from: senderId, to: receiverId },
        { from: receiverId, to: senderId },
      ],
    });

    await Notification.deleteMany({
      from: senderId,
      to: receiverId,
      type: 'friend-request',
    });

    await Notification.create({
      from: receiverId,
      to: senderId,
      type: 'friend-accept',
      message: `${req.user.username} accepted your friend request`,
    });

    return res.status(200).json({ message: 'Friend request accepted', friendId: senderId });
  } catch (error) {
    console.error('acceptFriendRequest error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const declineFriendRequest = async (req, res) => {
  try {
    const receiverId = req.user._id;
    const { id: senderId } = req.params;

    await FriendRequest.deleteMany({ from: senderId, to: receiverId, type: 'send' });
    await Notification.deleteMany({ from: senderId, to: receiverId, type: 'friend-request' });

    return res.status(200).json({ message: 'Friend request declined' });
  } catch (error) {
    console.error('declineFriendRequest error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const removeFriend = async (req, res) => {
  try {
    const currentId = req.user._id;
    const { id: friendId } = req.params;

    await User.findByIdAndUpdate(currentId, { $pull: { friends: friendId } });
    await User.findByIdAndUpdate(friendId, { $pull: { friends: currentId } });

    return res.status(200).json({ message: 'Friend removed', friendId });
  } catch (error) {
    console.error('removeFriend error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

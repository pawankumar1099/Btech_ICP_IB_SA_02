import bcrypt from 'bcryptjs';
import User from '../models/user.model.js';
import Games from '../models/game.model.js';
import GameStatus from '../models/gameStatus.model.js';
import Settings from '../models/settings.model.js';
import Notification from '../models/notification.model.js';
import { calculateEloRatings } from '../utils/lib/elo.js';
import {
  acceptFriendRequest,
  declineFriendRequest,
  sendFriendRequest,
} from './friend.controllers.js';
import {
  acceptGameRequest,
  declineGameRequest,
  sendGameRequest,
} from './notification.controllers.js';

function isAdminUser(user) {
  const admins = (process.env.ADMIN_USERNAMES || 'admin')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes((user?.username || '').toLowerCase());
}

export const searchUsers = async (req, res) => {
  try {
    const query = (req.query.query || '').trim();
    if (!query) {
      return res.status(200).json([]);
    }

    const users = await User.find({
      _id: { $ne: req.user._id },
      username: { $regex: query, $options: 'i' },
    })
      .select('-password')
      .limit(30);

    return res.status(200).json(users);
  } catch (error) {
    console.error('searchUsers error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getFriendRequests = async (req, res) => {
  try {
    const requests = await Notification.find({
      to: req.user._id,
      type: 'friend-request',
      isRead: false,
    })
      .populate('from', 'username elo profileImg')
      .sort({ createdAt: -1 });
    return res.status(200).json(requests);
  } catch (error) {
    console.error('getFriendRequests error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getGameRequests = async (req, res) => {
  try {
    const requests = await Notification.find({
      to: req.user._id,
      type: 'game-request',
      isRead: false,
    })
      .populate('from', 'username elo profileImg')
      .sort({ createdAt: -1 });
    return res.status(200).json(requests);
  } catch (error) {
    console.error('getGameRequests error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getPlayerById = async (req, res) => {
  try {
    const player = await User.findById(req.params.id).select('-password');
    if (!player) {
      return res.status(404).json({ error: 'Player not found' });
    }
    return res.status(200).json(player);
  } catch (error) {
    console.error('getPlayerById error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const [user, games] = await Promise.all([
      User.findById(userId).select('-password').populate('friends', 'username elo profileImg'),
      Games.find({ $or: [{ white: userId }, { black: userId }] })
        .sort({ createdAt: -1 })
        .limit(30),
    ]);

    return res.status(200).json({ user, games });
  } catch (error) {
    console.error('getProfile error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const listOtherUsers = async (req, res) => {
  try {
    const users = await User.find({ _id: { $ne: req.user._id } })
      .select('-password')
      .sort({ elo: -1 });
    return res.status(200).json(users);
  } catch (error) {
    console.error('listOtherUsers error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const listAllUsers = async (req, res) => {
  try {
    const users = await User.find().select('-password').sort({ elo: -1 });
    return res.status(200).json(users);
  } catch (error) {
    console.error('listAllUsers error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const editProfile = async (req, res) => {
  try {
    const { username, email, profileImg, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (username && username.trim() !== user.username) {
      const taken = await User.findOne({ username: username.trim(), _id: { $ne: user._id } });
      if (taken) return res.status(400).json({ error: 'Username is already taken' });
      user.username = username.trim();
    }

    if (email && email.trim().toLowerCase() !== user.email) {
      const taken = await User.findOne({
        email: email.trim().toLowerCase(),
        _id: { $ne: user._id },
      });
      if (taken) return res.status(400).json({ error: 'Email is already in use' });
      user.email = email.trim().toLowerCase();
    }

    if (profileImg !== undefined) {
      user.profileImg = profileImg;
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password is required to change password' });
      }
      const ok = await bcrypt.compare(currentPassword, user.password);
      if (!ok) {
        return res.status(400).json({ error: 'Current password is incorrect' });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'New password must be at least 6 characters' });
      }
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(newPassword, salt);
    }

    await user.save();
    const safeUser = await User.findById(user._id).select('-password');
    return res.status(200).json(safeUser);
  } catch (error) {
    console.error('editProfile error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getLeaderboard = async (req, res) => {
  try {
    const topPlayers = await User.find()
      .select('username elo rapid profileImg gender createdAt')
      .sort({ elo: -1, createdAt: 1 })
      .limit(50);

    const allOrderedIds = await User.find().select('_id').sort({ elo: -1, createdAt: 1 });
    const rankIndex = allOrderedIds.findIndex(
      (entry) => String(entry._id) === String(req.user._id)
    );

    return res.status(200).json({
      leaderboard: topPlayers,
      currentUserRank: rankIndex >= 0 ? rankIndex + 1 : null,
      currentUser: req.user,
    });
  } catch (error) {
    console.error('getLeaderboard error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const saveGameDetails = async (req, res) => {
  try {
    const {
      white,
      black,
      won = null,
      board = [],
      turn = 'white',
      moves = [],
      roomId,
      notation = [],
      maxTime = 600,
      resultType,
    } = req.body;

    if (!white || !black || !roomId || !resultType) {
      return res.status(400).json({ error: 'white, black, roomId, and resultType are required' });
    }

    const existingGame = await Games.findOne({ roomId });
    if (existingGame) {
      return res.status(200).json({ message: 'Game already saved', game: existingGame });
    }

    const [whiteUser, blackUser] = await Promise.all([
      User.findById(white),
      User.findById(black),
    ]);
    if (!whiteUser || !blackUser) {
      return res.status(404).json({ error: 'White or Black player not found' });
    }

    let outcome = 'draw';
    if (won && String(won) === String(whiteUser._id)) outcome = 'white';
    else if (won && String(won) === String(blackUser._id)) outcome = 'black';

    const ratings = calculateEloRatings(whiteUser.elo, blackUser.elo, outcome);

    whiteUser.elo = ratings.whiteRatingAfter;
    blackUser.elo = ratings.blackRatingAfter;

    if (outcome === 'white') {
      whiteUser.rapid.win += 1;
      blackUser.rapid.loss += 1;
    } else if (outcome === 'black') {
      blackUser.rapid.win += 1;
      whiteUser.rapid.loss += 1;
    } else {
      whiteUser.rapid.draw += 1;
      blackUser.rapid.draw += 1;
    }

    await Promise.all([whiteUser.save(), blackUser.save()]);

    const savedGame = await Games.create({
      white: whiteUser._id,
      black: blackUser._id,
      won: outcome === 'draw' ? null : won,
      board,
      turn,
      moves,
      roomId,
      notation,
      maxTime,
      whiteRatingBefore: ratings.whiteRatingBefore,
      whiteRatingAfter: ratings.whiteRatingAfter,
      blackRatingBefore: ratings.blackRatingBefore,
      blackRatingAfter: ratings.blackRatingAfter,
      whiteUsername: whiteUser.username,
      blackUsername: blackUser.username,
      resultType,
    });

    await GameStatus.updateMany({ roomId }, { isActive: false });

    return res.status(201).json({ game: savedGame, ratings });
  } catch (error) {
    console.error('saveGameDetails error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const saveAiGameDetails = async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      playerColor = 'white',
      aiLevel = 3,
      outcome = 'draw', // 'win' | 'loss' | 'draw'
      board = [],
      turn = 'white',
      moves = [],
      roomId,
      notation = [],
      resultType = 'checkmate',
    } = req.body || {};

    if (!roomId || !['win', 'loss', 'draw'].includes(outcome)) {
      return res.status(400).json({ error: 'roomId and valid outcome (win|loss|draw) are required' });
    }

    const existing = await Games.findOne({ roomId });
    if (existing) {
      return res.status(200).json({ message: 'AI game already saved', game: existing });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!user.vsAI) {
      user.vsAI = { win: 0, loss: 0, draw: 0 };
    }
    user.vsAI[outcome] += 1;
    await user.save();

    const aiLabel = `ChessNerds AI (Lv ${aiLevel})`;
    const savedGame = await Games.create({
      white: playerColor === 'white' ? user._id : null,
      black: playerColor === 'black' ? user._id : null,
      isAiGame: true,
      aiLevel,
      won: outcome === 'win' ? user._id : null,
      board,
      turn,
      moves,
      roomId,
      notation,
      maxTime: 0,
      whiteRatingBefore: user.elo,
      whiteRatingAfter: user.elo,
      blackRatingBefore: user.elo,
      blackRatingAfter: user.elo,
      whiteUsername: playerColor === 'white' ? user.username : aiLabel,
      blackUsername: playerColor === 'black' ? user.username : aiLabel,
      resultType,
    });

    return res.status(201).json({ game: savedGame, vsAI: user.vsAI });
  } catch (error) {
    console.error('saveAiGameDetails error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getGamePlayersDetails = async (req, res) => {
  try {
    const { whiteId, blackId, opponentId } = req.body || {};
    if (opponentId) {
      const opponent = await User.findById(opponentId).select('-password');
      return res.status(200).json({ currentUser: req.user, opponent });
    }

    const [whiteUser, blackUser] = await Promise.all([
      whiteId ? User.findById(whiteId).select('-password') : null,
      blackId ? User.findById(blackId).select('-password') : null,
    ]);
    return res.status(200).json({ white: whiteUser, black: blackUser });
  } catch (error) {
    console.error('getGamePlayersDetails error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getFriends = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate(
      'friends',
      'username email elo profileImg rapid'
    );
    return res.status(200).json(user?.friends || []);
  } catch (error) {
    console.error('getFriends error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const markNotificationTypesRead = async (req, res) => {
  try {
    const { types } = req.body || {};
    const filter = { to: req.user._id, isRead: false };
    if (Array.isArray(types) && types.length > 0) {
      filter.type = { $in: types };
    }
    await Notification.updateMany(filter, { isRead: true });
    return res.status(200).json({ message: 'Notifications updated' });
  } catch (error) {
    console.error('markNotificationTypesRead error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const markSingleNotificationRead = async (req, res) => {
  try {
    await Notification.findOneAndUpdate(
      { _id: req.params.id, to: req.user._id },
      { isRead: true }
    );
    return res.status(200).json({ message: 'Notification marked as read' });
  } catch (error) {
    console.error('markSingleNotificationRead error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const saveGameReconnectState = async (req, res) => {
  try {
    const { white, black, board, turn, notation, playerColor, roomId, history = [] } = req.body;
    if (!roomId || !playerColor) {
      return res.status(400).json({ error: 'roomId and playerColor are required' });
    }

    const statusDoc = await GameStatus.findOneAndUpdate(
      { roomId, playerColor },
      {
        white: white || req.user._id,
        black: black || req.user._id,
        board,
        turn,
        notation,
        playerColor,
        roomId,
        history,
        isActive: true,
      },
      { upsert: true, new: true }
    );

    return res.status(200).json(statusDoc);
  } catch (error) {
    console.error('saveGameReconnectState error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const checkSavedGameState = async (req, res) => {
  try {
    const userId = req.user._id;
    const saved = await GameStatus.findOne({
      $or: [{ white: userId }, { black: userId }],
      isActive: true,
    }).sort({ updatedAt: -1 });

    if (!saved) {
      return res.status(200).json({ hasActiveGame: false, game: null });
    }
    return res.status(200).json({ hasActiveGame: true, game: saved });
  } catch (error) {
    console.error('checkSavedGameState error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const saveStatusByRoomAndColor = async (req, res) => {
  return saveGameReconnectState(req, res);
};

export const loadStatusByRoomId = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { playerColor } = req.body || {};

    const query = playerColor ? { roomId, playerColor } : { roomId };
    const status = await GameStatus.findOne(query).sort({ updatedAt: -1 });
    if (!status) {
      return res.status(404).json({ error: 'Saved game status not found' });
    }
    return res.status(200).json(status);
  } catch (error) {
    console.error('loadStatusByRoomId error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getGameHistoryAnalytics = async (req, res) => {
  try {
    const userId = req.user._id;
    const games = await Games.find({ $or: [{ white: userId }, { black: userId }] }).sort({
      createdAt: 1,
    });

    const eloTimeline = games
      .filter((g) => !g.isAiGame)
      .map((g) => {
        const isWhite = String(g.white) === String(userId);
        return {
          gameId: g._id,
          date: g.createdAt,
          elo: isWhite ? g.whiteRatingAfter : g.blackRatingAfter,
          opponent: isWhite ? g.blackUsername : g.whiteUsername,
          result: !g.won ? 'draw' : String(g.won) === String(userId) ? 'win' : 'loss',
        };
      });

    return res.status(200).json({
      totalGames: games.length,
      rapid: req.user.rapid,
      vsAI: req.user.vsAI || { win: 0, loss: 0, draw: 0 },
      eloTimeline,
    });
  } catch (error) {
    console.error('getGameHistoryAnalytics error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const listUserNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ to: req.user._id })
      .populate('from', 'username elo profileImg')
      .sort({ createdAt: -1 })
      .limit(50);
    return res.status(200).json(notifications);
  } catch (error) {
    console.error('listUserNotifications error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const listAllGames = async (req, res) => {
  try {
    const games = await Games.find().sort({ createdAt: -1 }).limit(100);
    return res.status(200).json(games);
  } catch (error) {
    console.error('listAllGames error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getSettings = async (req, res) => {
  try {
    let settings = await Settings.findOne({ userId: req.user._id });
    if (!settings) {
      settings = await Settings.create({ userId: req.user._id });
    }
    return res.status(200).json(settings);
  } catch (error) {
    console.error('getSettings error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const changeSettings = async (req, res) => {
  try {
    const { sound, boardColorName, lightSquareColor, darkSquareColor, pieceType } = req.body;
    const updates = {};
    if (sound !== undefined) updates.sound = Boolean(sound);
    if (boardColorName) updates.boardColorName = boardColorName;
    if (lightSquareColor) updates.lightSquareColor = lightSquareColor;
    if (darkSquareColor) updates.darkSquareColor = darkSquareColor;
    if (pieceType) updates.pieceType = pieceType;

    const settings = await Settings.findOneAndUpdate(
      { userId: req.user._id },
      { $set: updates },
      { upsert: true, new: true }
    );
    return res.status(200).json(settings);
  } catch (error) {
    console.error('changeSettings error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAdminStatus = async (req, res) => {
  try {
    const authorized = isAdminUser(req.user);
    if (!authorized) {
      return res.status(200).json({ isAdmin: false });
    }

    const [totalUsers, totalGames, recentGames, topPlayers] = await Promise.all([
      User.countDocuments(),
      Games.countDocuments(),
      Games.find().sort({ createdAt: -1 }).limit(20),
      User.find().select('username elo rapid createdAt').sort({ elo: -1 }).limit(10),
    ]);

    return res.status(200).json({
      isAdmin: true,
      stats: { totalUsers, totalGames },
      recentGames,
      topPlayers,
    });
  } catch (error) {
    console.error('getAdminStatus error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export {
  sendFriendRequest,
  acceptFriendRequest,
  declineFriendRequest,
  sendGameRequest,
  acceptGameRequest,
  declineGameRequest,
};

import ChessGame from '../models/chessGame.model.js';
import Challenge from '../models/challenge.model.js';
import User from '../models/user.model.js';

export const createNewGame = async (req, res) => {
  try {
    const { white, black, ranked = true } = req.body;
    if (!white || !black) {
      return res.status(400).json({ error: 'Both white and black player IDs are required' });
    }

    const game = await ChessGame.create({
      players: { white, black },
      ranked: Boolean(ranked),
      status: 'active',
    });

    return res.status(201).json(game);
  } catch (error) {
    console.error('createNewGame error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getPlayersForGame = async (req, res) => {
  try {
    const { id: opponentId } = req.params;
    const opponent = await User.findById(opponentId).select('-password');
    if (!opponent) {
      return res.status(404).json({ error: 'Opponent not found' });
    }

    return res.status(200).json({
      currentUser: req.user,
      opponent,
    });
  } catch (error) {
    console.error('getPlayersForGame error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const checkGameExists = async (req, res) => {
  try {
    const game = await ChessGame.findById(req.params.id).populate(
      'players.white players.black',
      'username elo profileImg'
    );
    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }
    return res.status(200).json(game);
  } catch (error) {
    console.error('checkGameExists error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const playedMove = async (req, res) => {
  try {
    const { move, fen, analytics = {} } = req.body;
    const game = await ChessGame.findById(req.params.id);
    if (!game) {
      return res.status(404).json({ error: 'Game not found' });
    }

    game.moveHistory.push({ move, fen, analytics, timestamp: new Date() });
    if (fen) game.fen = fen;
    await game.save();

    return res.status(200).json(game);
  } catch (error) {
    console.error('playedMove error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const createChallenge = async (req, res) => {
  try {
    const host = req.user;
    const { id: guestId } = req.params;
    const { timeControl = 600, color = 'random', mode = 'rated', roomId } = req.body || {};

    const guest = await User.findById(guestId).select('-password');
    if (!guest) {
      return res.status(404).json({ error: 'Target player not found' });
    }

    const resolvedRoomId = roomId || `challenge_${host._id}_${guest._id}_${Date.now()}`;

    const challenge = await Challenge.create({
      host: host._id,
      guest: guest._id,
      hostInfo: {
        username: host.username,
        elo: host.elo,
        profileImg: host.profileImg,
      },
      guestInfo: {
        username: guest.username,
        elo: guest.elo,
        profileImg: guest.profileImg,
      },
      status: 'pending',
      timeControl,
      color,
      mode,
      roomId: resolvedRoomId,
    });

    return res.status(201).json(challenge);
  } catch (error) {
    console.error('createChallenge error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

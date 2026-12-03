import GameMessage from '../models/gameMessage.model.js';

export const getRoomMessages = async (req, res) => {
  try {
    const { roomId } = req.params;
    const messages = await GameMessage.find({ roomId })
      .populate('senderId', 'username profileImg')
      .sort({ createdAt: 1 });
    return res.status(200).json(messages);
  } catch (error) {
    console.error('getRoomMessages error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { roomId, message, messageType = 'text' } = req.body;
    if (!roomId || !message?.trim()) {
      return res.status(400).json({ error: 'roomId and non-empty message are required' });
    }

    const created = await GameMessage.create({
      roomId,
      senderId: req.user._id,
      message: message.trim(),
      messageType,
    });

    const populated = await created.populate('senderId', 'username profileImg');
    return res.status(201).json(populated);
  } catch (error) {
    console.error('sendMessage error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

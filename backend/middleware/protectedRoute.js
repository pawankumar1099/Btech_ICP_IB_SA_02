import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';

const protectedRoute = async (req, res, next) => {
  try {
    const token = req.cookies?.jwtToken;
    if (!token) {
      return res.status(401).json({ error: 'Unauthorized - No token provided' });
    }

    const secret = process.env.JWT_SECRET || 'chessnerds_local_dev_secret_change_in_prod';
    const decoded = jwt.verify(token, secret);
    if (!decoded?.userId) {
      return res.status(401).json({ error: 'Unauthorized - Invalid token' });
    }

    const user = await User.findById(decoded.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    req.user = user;
    return next();
  } catch (error) {
    return res.status(401).json({ error: 'Unauthorized - Token verification failed' });
  }
};

export default protectedRoute;

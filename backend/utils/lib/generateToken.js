import jwt from 'jsonwebtoken';

const generateTokenAndSetCookie = (userId, res) => {
  const secret = process.env.JWT_SECRET || 'chessnerds_local_dev_secret_change_in_prod';
  const token = jwt.sign({ userId }, secret, {
    expiresIn: '7d',
  });

  res.cookie('jwtToken', token, {
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });

  return token;
};

export default generateTokenAndSetCookie;

import bcrypt from 'bcryptjs';
import User from '../models/user.model.js';
import Settings from '../models/settings.model.js';
import generateTokenAndSetCookie from '../utils/lib/generateToken.js';

function sanitizeUser(userDoc) {
  return {
    _id: userDoc._id,
    username: userDoc.username,
    email: userDoc.email,
    profileImg: userDoc.profileImg,
    gender: userDoc.gender,
    elo: userDoc.elo,
    rapid: userDoc.rapid,
    vsAI: userDoc.vsAI || { win: 0, loss: 0, draw: 0 },
    friends: userDoc.friends,
    createdAt: userDoc.createdAt,
  };
}

export const signup = async (req, res) => {
  try {
    const { username, email, password, confirmPassword, gender } = req.body;

    if (!username || !email || !password || !gender) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    if (!['male', 'female', 'other'].includes(gender)) {
      return res.status(400).json({ error: 'Invalid gender selection' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    const existingUser = await User.findOne({
      $or: [{ username: username.trim() }, { email: email.trim().toLowerCase() }],
    });
    if (existingUser) {
      return res.status(400).json({ error: 'Username or email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      username: username.trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      gender,
      profileImg: '',
    });

    await Settings.create({
      userId: newUser._id,
      sound: true,
      boardColorName: 'Classic Green',
      lightSquareColor: '#eeeed2',
      darkSquareColor: '#769656',
      pieceType: 'classic',
    });

    generateTokenAndSetCookie(newUser._id, res);
    return res.status(201).json(sanitizeUser(newUser));
  } catch (error) {
    console.error('Signup error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const login = async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const user = await User.findOne({
      $or: [{ username: username.trim() }, { email: username.trim().toLowerCase() }],
    });
    if (!user) {
      return res.status(400).json({ error: 'Invalid username or password' });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({ error: 'Invalid username or password' });
    }

    generateTokenAndSetCookie(user._id, res);
    return res.status(200).json(sanitizeUser(user));
  } catch (error) {
    console.error('Login error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const logout = async (req, res) => {
  try {
    res.cookie('jwtToken', '', {
      maxAge: 0,
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });
    return res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

export const getMe = async (req, res) => {
  try {
    return res.status(200).json(req.user);
  } catch (error) {
    console.error('GetMe error:', error.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

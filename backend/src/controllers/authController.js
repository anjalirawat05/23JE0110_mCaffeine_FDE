import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import {
  AUTH_COOKIE_NAME,
  TOKEN_LIFETIME_SECONDS,
  getCookieOptions,
  signAccessToken,
} from '../config/jwt.js';

const dummyHash = await bcrypt.hash('unused-comparison-password', 12);

function publicUser(user) {
  return {
    id: String(user._id),
    username: user.username,
    roles: [...user.roles],
  };
}

export async function login(req, res) {
  const { username, password } = req.body ?? {};

  if (
    typeof username !== 'string' ||
    !username.trim() ||
    username.length > 100 ||
    typeof password !== 'string' ||
    !password ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    return res.status(400).json({
      message: 'Enter a valid username and password.',
    });
  }

  const user = await User.findOne({
    username: username.trim().toLowerCase(),
  }).select('+passwordHash');

  const matches = await bcrypt.compare(
    password,
    user?.passwordHash ?? dummyHash,
  );

  if (!user || !matches) {
    return res.status(401).json({
      message: 'Invalid username or password.',
    });
  }

  const token = signAccessToken(user);
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getCookieOptions(),
    maxAge: TOKEN_LIFETIME_SECONDS * 1000,
  });

  res.json({ user: publicUser(user) });
}

export function getCurrentUser(req, res) {
  res.json({ user: publicUser(req.user) });
}

export async function logout(req, res) {
  await User.updateOne(
    { _id: req.user._id },
    { $inc: { tokenVersion: 1 } },
  );
  res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());
  res.sendStatus(204);
}

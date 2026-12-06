const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const Post = require('../models/Post');
const Argument = require('../models/Argument');
const auth = require('../middleware/auth');
const { getUserArguments, deleteUserArguments } = require('../data/topicsStore');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function isTrustedProxyRequest(req) {
  if (process.env.TRUST_SSO_PROXY === 'true') return true;
  const remote = req.socket?.remoteAddress || '';
  return (
    remote === '127.0.0.1' ||
    remote === '::1' ||
    remote === '::ffff:127.0.0.1' ||
    remote.startsWith('172.17.') ||
    remote.startsWith('::ffff:172.17.') ||
    remote.startsWith('172.18.') ||
    remote.startsWith('::ffff:172.18.')
  );
}

function signUserToken(userId) {
  return jwt.sign({ user: { id: userId } }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function serializeUser(user) {
  return {
    id: user._id,
    username: user.username,
    email: user.email,
    authProvider: user.authProvider,
    createdAt: user.createdAt
  };
}

// ─── Reverse-Proxy Google SSO (cfor-infra oauth2-proxy) ─────────────

router.get('/sso', async (req, res) => {
  if (!isTrustedProxyRequest(req)) {
    return res.json({ sso: false });
  }

  const ssoEmail = (req.header('x-auth-request-email') || '').trim().toLowerCase();
  const ssoUser = (req.header('x-auth-request-user') || '').trim();

  if (!ssoEmail) {
    return res.json({ sso: false });
  }

  try {
    let user = await User.findOne({ email: ssoEmail });
    let needsUsername = false;

    if (!user) {
      user = new User({
        username: null,
        email: ssoEmail,
        googleId: ssoUser || undefined,
        authProvider: 'google'
      });
      await user.save();
      needsUsername = true;
    } else {
      if (ssoUser && !user.googleId) {
        user.googleId = ssoUser;
        user.authProvider = 'google';
        await user.save();
      }
      if (!user.username) {
        needsUsername = true;
      }
    }

    const token = signUserToken(user._id);
    res.json({
      sso: true,
      token,
      needsUsername,
      user: serializeUser(user)
    });
  } catch (error) {
    console.error('SSO auth error:', error.message);
    res.status(500).json({ message: 'Failed to synchronize Google SSO session' });
  }
});

// ─── Local Registration ─────────────────────────────────────────────

router.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  try {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = new User({
      username: username?.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      authProvider: 'local'
    });

    await user.save();

    res.status(201).json({
      message: 'User registered successfully',
      user: serializeUser(user)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── Local Login ────────────────────────────────────────────────────

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(400).json({ message: 'User does not exist' });
    }

    if (!user.password) {
      return res.status(400).json({ message: 'This account uses Google sign-in. Please use the Google button.' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Incorrect password' });
    }

    const token = signUserToken(user._id);
    res.json({
      token,
      user: serializeUser(user)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── Direct Google Identity Services Sign-In ────────────────────────

router.post('/google', async (req, res) => {
  const { idToken } = req.body;

  if (!idToken) {
    return res.status(400).json({ message: 'ID token is required' });
  }

  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const { sub: googleId } = payload;
    const email = (payload.email || '').trim().toLowerCase();

    let user = await User.findOne({ $or: [{ googleId }, { email }] });
    let needsUsername = false;

    if (user) {
      if (!user.googleId) {
        user.googleId = googleId;
        user.authProvider = 'google';
        await user.save();
      }
    } else {
      user = new User({
        username: null,
        email,
        googleId,
        authProvider: 'google'
      });
      await user.save();
      needsUsername = true;
    }

    if (!user.username) {
      needsUsername = true;
    }

    const token = signUserToken(user._id);
    res.json({
      token,
      needsUsername,
      user: serializeUser(user)
    });
  } catch (error) {
    console.error('Google auth error:', error.message);
    res.status(401).json({ message: 'Invalid Google token' });
  }
});

// ─── Set Public Debate Username ─────────────────────────────────────

router.post('/set-username', auth, async (req, res) => {
  const { username } = req.body;

  if (!username || username.trim().length < 3) {
    return res.status(400).json({ message: 'Username must be at least 3 characters' });
  }

  if (username.trim().length > 30) {
    return res.status(400).json({ message: 'Username must be 30 characters or less' });
  }

  try {
    const cleanUsername = username.trim();
    const existing = await User.findOne({ username: cleanUsername });
    if (existing && existing._id.toString() !== req.user.id) {
      return res.status(400).json({ message: 'Username is already taken' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.username = cleanUsername;
    user.updatedAt = new Date();
    await user.save();

    res.json({ user: serializeUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── Current User Data & Self-Service Deletion (GDPR) ───────────────

router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const postedArguments = getUserArguments(user._id, user.username);
    res.json({
      user: serializeUser(user),
      arguments: postedArguments
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/me/arguments', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const deletedArgumentsCount = deleteUserArguments(user._id, user.username);

    // Also clean any MongoDB Post/Argument records if present
    await Promise.allSettled([
      Argument.deleteMany({ author: user._id }),
      Post.deleteMany({ author: user._id })
    ]);

    res.json({
      deletedArgumentsCount,
      message: `Deleted ${deletedArgumentsCount} stated ${deletedArgumentsCount === 1 ? 'opinion' : 'opinions'}.`
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.delete('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const deletedArgumentsCount = deleteUserArguments(user._id, user.username);

    await Promise.allSettled([
      Argument.deleteMany({ author: user._id }),
      Post.deleteMany({ author: user._id })
    ]);

    await User.findByIdAndDelete(user._id);

    res.json({
      deletedAccount: true,
      deletedArgumentsCount,
      message: 'Your account and all stated opinions have been permanently deleted.'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;

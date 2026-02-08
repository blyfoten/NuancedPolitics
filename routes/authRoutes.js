const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const auth = require('../middleware/auth');

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

router.post('/register', async (req, res) => {
    const { username, email, password } = req.body;

    try {
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: "User already exists" });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = new User({
            username,
            email,
            password: hashedPassword,
            authProvider: 'local'
        });

        await user.save();

        res.status(201).json({
            message: "User registered successfully",
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// User Login Route
router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(400).json({ message: "User does not exist" });
        }

        if (!user.password) {
            return res.status(400).json({ message: "This account uses Google sign-in. Please use the Google button." });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Incorrect password" });
        }

        const payload = {
            user: {
                id: user._id
            }
        };

        jwt.sign(
            payload,
            process.env.JWT_SECRET,
            { expiresIn: '1h' },
            (err, token) => {
                if (err) throw err;
                res.json({
                    token,
                    user: {
                        id: user._id,
                        username: user.username,
                        email: user.email
                    }
                });
            }
        );
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Google Sign-In Route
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
        const { sub: googleId, email } = payload;

        let user = await User.findOne({ $or: [{ googleId }, { email }] });
        let needsUsername = false;

        if (user) {
            if (!user.googleId) {
                user.googleId = googleId;
                user.authProvider = 'google';
                await user.save();
            }
        } else {
            // New Google user -- leave username null so they pick one
            user = new User({
                username: null,
                email,
                googleId,
                authProvider: 'google'
            });
            await user.save();
            needsUsername = true;
        }

        // Also flag if returning user still has no username
        if (!user.username) {
            needsUsername = true;
        }

        const jwtPayload = {
            user: {
                id: user._id
            }
        };

        jwt.sign(
            jwtPayload,
            process.env.JWT_SECRET,
            { expiresIn: '1h' },
            (err, token) => {
                if (err) throw err;
                res.json({
                    token,
                    needsUsername,
                    user: {
                        id: user._id,
                        username: user.username,
                        email: user.email
                    }
                });
            }
        );
    } catch (error) {
        console.error('Google auth error:', error.message);
        res.status(401).json({ message: 'Invalid Google token' });
    }
});

// Set username (for Google users who need to pick one)
router.post('/set-username', auth, async (req, res) => {
    const { username } = req.body;

    if (!username || username.trim().length < 3) {
        return res.status(400).json({ message: 'Username must be at least 3 characters' });
    }

    if (username.trim().length > 30) {
        return res.status(400).json({ message: 'Username must be 30 characters or less' });
    }

    try {
        // Check uniqueness
        const existing = await User.findOne({ username: username.trim() });
        if (existing && existing._id.toString() !== req.user.id) {
            return res.status(400).json({ message: 'Username is already taken' });
        }

        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        user.username = username.trim();
        await user.save();

        res.json({
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;

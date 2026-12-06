require('dotenv').config();
const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const postRoutes = require('./routes/postRoutes');
const topicRoutes = require('./routes/topicRoutes');
const argumentRoutes = require('./routes/argumentRoutes');
const adminRoutes = require('./routes/adminRoutes');
const errorHandler = require('./middleware/errorHandler');
const { detectCliProviders } = require('./utils/aiRunner');

const app = express();

// Connect to MongoDB
require('./config/db');

// Middleware
app.use(express.json());
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://accounts.google.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://accounts.google.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", 'https://accounts.google.com'],
        frameSrc: ["'self'", 'https://accounts.google.com']
      }
    },
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' }
  })
);
app.use(cors());

// Health / status endpoint
app.get('/api/health', (req, res) => {
  const cliStatus = detectCliProviders();
  res.json({
    ok: true,
    aiBackend: 'headless-cli',
    providers: {
      agy: cliStatus.providers.agy.available,
      claude: cliStatus.providers.claude.available,
      default: cliStatus.defaultProvider
    }
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/topics', topicRoutes);
app.use('/api/arguments', argumentRoutes);
app.use('/api/admin', adminRoutes);

// Serve the built React client, if present (production)
const clientBuildDir = path.join(__dirname, 'client', 'build');
if (fs.existsSync(clientBuildDir)) {
  app.use(express.static(clientBuildDir));
  app.get('*', (req, res) => {
    res.sendFile(path.join(clientBuildDir, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    const cliStatus = detectCliProviders();
    res.json({
      message: 'Welcome to the Nuanced Politics API',
      aiBackend: 'headless-cli',
      providers: {
        agy: cliStatus.providers.agy.available,
        claude: cliStatus.providers.claude.available,
        default: cliStatus.defaultProvider
      }
    });
  });
}

// Error handling middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';
app.listen(PORT, HOST, () => {
  const cliStatus = detectCliProviders();
  console.log(`Server running on http://${HOST}:${PORT}`);
  console.log(
    `Headless AI CLIs — agy: ${cliStatus.providers.agy.available ? 'ready' : 'not found'}, ` +
    `claude: ${cliStatus.providers.claude.available ? 'ready' : 'not found'} (default: ${cliStatus.defaultProvider})`
  );
});

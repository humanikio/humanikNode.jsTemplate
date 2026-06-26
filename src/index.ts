import 'dotenv/config';
import app from './config/app.js';

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📦 Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown handling
process.on('SIGTERM', async () => {
  console.log('[server] SIGTERM received, starting graceful shutdown...');
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('[server] SIGINT received, starting graceful shutdown...');
  process.exit(0);
});

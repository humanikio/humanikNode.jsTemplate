import express, { Application } from 'express';
import cors from 'cors';
import routes from '../routes/index.js';

const app: Application = express();

// CORS
app.use(cors());

// Request logging
app.use((req, _res, next) => {
  console.log(`[app] ${req.method} ${req.path}`);
  next();
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Mount routes
app.use('/api/v1', routes);

export default app;

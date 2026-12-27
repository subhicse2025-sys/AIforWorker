import 'dotenv/config';
import express from 'express';
import { connectToDatabase, handleApi } from './dataApi.js';

const app = express();
app.use(express.json({ limit: '15mb' }));
app.use('/api', handleApi);

if (!process.env.MONGODB_URI) {
  console.error('Missing MONGODB_URI. Copy .env.example to .env and set your MongoDB URI.');
  process.exit(1);
}

try {
  await connectToDatabase();
  const port = Number(process.env.PORT) || 3001;
  app.listen(port, '127.0.0.1', () => {
    console.log(`MongoDB API ready at http://127.0.0.1:${port}`);
  });
} catch (error) {
  console.error('Could not connect to MongoDB:', error.message);
  process.exit(1);
}
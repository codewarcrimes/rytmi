require('dotenv').config();
const express = require('express');
const path = require('path');
const tasksRouter = require('./routes/tasks');
require('./scheduler');

const app = express();
const PORT = process.env.PORT || 3000;
const BASE_PATH = process.env.BASE_PATH || 'rytmi';

app.use(express.json());

// API routes
app.use(`/${BASE_PATH}/api`, tasksRouter);

// Serve Vite build
app.use(`/${BASE_PATH}`, express.static(path.join(__dirname, 'client/dist')));

// SPA fallback for client-side routing
app.get(`/${BASE_PATH}/*`, (req, res) => {
  res.sendFile(path.join(__dirname, 'client/dist/index.html'));
});

app.get('/', (req, res) => res.redirect(`/${BASE_PATH}`));

app.listen(PORT, () => {
  console.log(`Rytmi running at http://localhost:${PORT}/${BASE_PATH}`);
});

const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = 3000;

// Enable CORS for API calls to backend
app.use(cors({
  origin: 'http://localhost:3030',
  credentials: true
}));

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'build')));

// Serve the test page for Task Notes feature
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'test_notes_frontend.html'));
});

// Serve the React app for other routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'test_notes_frontend.html'));
});

app.listen(PORT, () => {
  console.log(`Frontend server running on http://localhost:${PORT}`);
  console.log('Task Notes feature is ready for testing!');
});

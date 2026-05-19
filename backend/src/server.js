const express    = require('express');
const cors       = require('cors');
const bodyParser = require('body-parser');
const routes     = require('./routes/api');
require('dotenv').config();

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: 'http://localhost:4200', credentials: true }));
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use('/api', routes);
app.get('/health', (_, res) => res.json({ status: 'ok', time: new Date() }));

app.listen(PORT, () => {
  console.log(`🚀 SmartPark API → http://localhost:${PORT}`);
  console.log(`📋 Endpoints: /api/auth, /api/zones, /api/spots, /api/sessions, /api/algorithm`);
});

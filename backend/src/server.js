const config = require('./config/env');
const { createApp } = require('./app');

// Fail fast if required secrets are missing
config.jwtSecret;
config.databaseUrl;

const app = createApp();

app.listen(config.port, () => {
  console.log(`ServeEase API running on http://localhost:${config.port} (${config.env})`);
});

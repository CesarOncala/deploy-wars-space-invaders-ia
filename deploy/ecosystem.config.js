// PM2: pm2 start deploy/ecosystem.config.js && pm2 save && pm2 startup
module.exports = {
  apps: [{
    name: 'start-wars',
    script: 'server/index.js',
    cwd: __dirname + '/..',
    env: { NODE_ENV: 'production', PORT: 3000, BASE_PATH: '/dupla08/' },
    max_restarts: 20,
  }],
};

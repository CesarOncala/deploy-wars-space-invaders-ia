'use strict';
// Entrypoint para o Vercel (preset Express): exporta o app existente.
const { createApp } = require('./server/app');

module.exports = createApp();




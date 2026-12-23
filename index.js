'use strict';
// Entrypoint para o Vercel (preset Express): exporta o app existente.
// O import de express aqui e necessario para o Vercel detectar o entrypoint.
const express = require('express');
const { createApp } = require('./server/app');

const app = createApp();
app.locals.express = express;

module.exports = app;

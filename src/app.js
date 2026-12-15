const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const routes = require('./routes');
const importacionRoutes = require('./modules/documentos/importacion.routes');
const { issueApplicationToken } = require('./modules/auth/application');
const { notFound, errorHandler } = require('./middlewares/error.middleware');

const app = express();

app.use(helmet());
app.use(cors({ origin: env.clientOrigin }));
// Autorizar y comprobar el tipo de la carga antes del lector JSON de la API.
app.use('/api', importacionRoutes);
app.use(express.json({ limit: '1mb' }));
app.post('/oauth/token', express.urlencoded({ extended: false, limit: '4kb' }), issueApplicationToken);
app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;

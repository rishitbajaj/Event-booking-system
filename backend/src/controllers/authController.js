const authService = require('../services/authService');

/** HTTP adapters for the auth service. Express 5 forwards rejected promises to the error handler. */

async function register(req, res) {
  res.status(201).json(await authService.register(req.body));
}

async function login(req, res) {
  res.json(await authService.login(req.body));
}

module.exports = { register, login };

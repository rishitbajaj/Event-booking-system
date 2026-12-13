const User = require('../models/User');

/**
 * Data access for users. Services depend on these intention-revealing
 * functions instead of Mongoose, so persistence can change without
 * touching business rules (Dependency Inversion).
 */

const emailExists = (email) => User.exists({ email }).then(Boolean);

const create = (data) => User.create(data);

/** Includes the password hash, which is hidden by default. */
const findByEmailWithPassword = (email) => User.findOne({ email }).select('+passwordHash');

const findById = (id) => User.findById(id);

module.exports = { emailExists, create, findByEmailWithPassword, findById };

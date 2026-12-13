const mongoose = require('mongoose');

const ROLES = ['user', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Never returned by queries unless explicitly selected with .select('+passwordHash').
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'user' },
  },
  { timestamps: true },
);

/** Public JSON shape: { id, name, email, role } (no hash, no Mongo internals). */
userSchema.set('toJSON', {
  versionKey: false,
  transform(doc, ret) {
    return { id: ret._id.toString(), name: ret.name, email: ret.email, role: ret.role };
  },
});

const User = mongoose.model('User', userSchema);

module.exports = User;
module.exports.ROLES = ROLES;

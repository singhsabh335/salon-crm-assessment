const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { ROLES } = require('../config/constants');

const SALT_ROUNDS = 10;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email'],
    },
    password: { type: String, required: true, minlength: 8, select: false },
    role: {
      type: String,
      required: true,
      enum: Object.values(ROLES),
    },
    salonId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Salon',
      default: null,
    },
  },
  { timestamps: true }
);

userSchema.index({ salonId: 1, role: 1 });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
  next();
});

userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    salonId: this.salonId ? this.salonId.toString() : null,
  };
};

userSchema.pre('validate', function requireSalonForNonAdmin(next) {
  if (this.role !== ROLES.SUPER_ADMIN && !this.salonId) {
    return next(new Error('salonId is required for SALON_OWNER and RECEPTIONIST'));
  }
  if (this.role === ROLES.SUPER_ADMIN) {
    this.salonId = null;
  }
  next();
});

module.exports = mongoose.model('User', userSchema);

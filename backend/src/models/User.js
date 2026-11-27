import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: 'Token version must be an integer.',
      },
    },
    roles: {
      type: [{ type: String, enum: ['CREATOR', 'APPROVER'] }],
      required: true,
      validate: {
        validator: (roles) =>
          roles.length > 0 && new Set(roles).size === roles.length,
        message: 'At least one role is required; roles cannot repeat.',
      },
    },
  },
  { timestamps: true },
);

export default mongoose.model('User', userSchema);

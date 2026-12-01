import mongoose from 'mongoose';
import crypto from 'crypto';

const projectSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    apiKey: {
      type: String,
      unique: true,
      index: true,
      default: () => `tf_${crypto.randomBytes(24).toString('hex')}`,
    },
    webhookUrl: {
      type: String,
      default: null,
    },
    errorThreshold: {
      type: Number,
      default: 5,
    },
  },
  { timestamps: true }
);

export const Project = mongoose.model('Project', projectSchema);

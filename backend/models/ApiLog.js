import mongoose from 'mongoose';

const apiLogSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    method: {
      type: String,
      required: true,
      uppercase: true,
    },
    endpoint: {
      type: String,
      required: true,
    },
    statusCode: {
      type: Number,
      required: true,
    },
    responseTimeMs: {
      type: Number,
      required: true,
    },
    errorStack: {
      type: String,
      default: null,
    },
    requestPayload: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  {
    timeseries: {
      timeField: 'timestamp',
      metaField: 'projectId',
      granularity: 'seconds',
    },
    expireAfterSeconds: 604800, // 7 days (7 * 24 * 60 * 60)
  }
);

export const ApiLog = mongoose.model('ApiLog', apiLogSchema);

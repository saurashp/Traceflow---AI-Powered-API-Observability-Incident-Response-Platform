import mongoose from 'mongoose';

const incidentSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    errorHash: {
      type: String,
      required: true,
    },
    endpoint: {
      type: String,
      required: true,
    },
    method: {
      type: String,
      required: true,
      uppercase: true,
    },
    statusCode: {
      type: Number,
      required: true,
    },
    errorMessage: {
      type: String,
      required: true,
    },
    stackTrace: {
      type: String,
      default: null,
    },
    aiAnalysis: {
      explanation: { type: String, default: null },
      suggestedFix: { type: String, default: null },
      analyzedAt: { type: Date, default: null },
    },
    status: {
      type: String,
      enum: ['open', 'resolved'],
      default: 'open',
    },
    occurrenceCount: {
      type: Number,
      default: 1,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

incidentSchema.index({ projectId: 1, errorHash: 1 }, { unique: true });

export const Incident = mongoose.model('Incident', incidentSchema);

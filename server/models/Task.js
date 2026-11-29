const mongoose = require('mongoose');
const { STATUSES, PRIORITIES } = require('../utils/constants');

const taskSchema = new mongoose.Schema(
  {
    // Every task belongs to exactly one user. All queries filter on this field.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: STATUSES, default: 'todo' },
    priority: { type: String, enum: PRIORITIES, default: 'medium' },
    deadline: { type: Date, default: null }, // stored as midnight UTC of the chosen day
    completedAt: { type: Date, default: null },
  },
  {
    timestamps: true, // adds createdAt and updatedAt
    toJSON: {
      transform(doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.user; // the client doesn't need the owner id
        return ret;
      },
    },
  }
);

taskSchema.index({ user: 1, status: 1, createdAt: -1 });
taskSchema.index({ user: 1, deadline: 1 });

module.exports = mongoose.model('Task', taskSchema);

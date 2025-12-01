import mongoose from 'mongoose';

const releaseSchema = new mongoose.Schema({
  releaseId: { type: Number, required: true }, // unique per project, auto-incremented
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  version: { type: String, required: true },
  date: { type: Date, default: null },
  sprints: [{ type: Number }],
  tasks: [{ type: Number }],
  status: { type: String, enum: ['Planned', 'In Progress', 'Released', 'Cancelled'], default: 'Planned' },
  createdAt: { type: Date, default: Date.now },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
});

releaseSchema.index({ projectId: 1, releaseId: 1 }, { unique: true });

const Release = mongoose.model('Release', releaseSchema);

export default Release;

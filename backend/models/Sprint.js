import mongoose from 'mongoose';

const sprintSchema = new mongoose.Schema({
  sprintId: { type: Number, required: true }, // unique per project
  name: { type: String, required: true },
  description: { type: String, default: '' },
  userStories: [{ type: Number }], // store issueId numbers (issueId in UserStory)
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  createdAt: { type: Date, default: Date.now },
  // Keep statuses aligned with frontend and routes ('In Progress' used in UI)
  status: { type: String, enum: ['Planned', 'In Progress', 'Completed'], default: 'Planned' }
});

sprintSchema.index({ projectId: 1, sprintId: 1 }, { unique: true });

const Sprint = mongoose.model('Sprint', sprintSchema);

export default Sprint;
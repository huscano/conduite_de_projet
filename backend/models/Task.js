import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  taskId: { type: Number, required: true }, // unique per project
  title: { type: String, required: true },
  description: { type: String, default: '' },
  userStoryId: { type: Number, required: true }, // links to UserStory.issueId
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  developerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  status: { type: String, enum: ['Todo', 'In Progress', 'Done'], default: 'Todo' },
  createdAt: { type: Date, default: Date.now }
});

taskSchema.index({ projectId: 1, taskId: 1 }, { unique: true });

const Task = mongoose.model('Task', taskSchema);

export default Task;

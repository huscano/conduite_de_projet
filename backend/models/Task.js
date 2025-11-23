import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  taskId: { type: Number, required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  userStoryId: { type: Number, required: true },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  developerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  testerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  status: {
    type: String,
    enum: ['open', 'in-progress', 'validated'], // ajout 'validated'
    default: 'open'
  },
  createdAt: { type: Date, default: Date.now }
});

taskSchema.index({ projectId: 1, taskId: 1 }, { unique: true });

const Task = mongoose.model('Task', taskSchema);

export default Task;

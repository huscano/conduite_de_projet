import mongoose from 'mongoose';

const userStorySchema = new mongoose.Schema({
  issueId: { type: Number, required: true }, // unique per project
  title: { type: String, required: true },
  description: { type: String, default: '' },
  priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  status: { type: String, enum: ['Open', 'In Progress', 'Done'], default: 'Open' },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now }
});

userStorySchema.index({ projectId: 1, issueId: 1 }, { unique: true });
userStorySchema.index({ projectId: 1, title: 1 }, { unique: true });

const UserStory = mongoose.model('UserStory', userStorySchema);

export default UserStory;
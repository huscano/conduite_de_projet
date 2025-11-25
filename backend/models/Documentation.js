import mongoose from 'mongoose';

const documentationSchema = new mongoose.Schema({
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
  category: { type: String, enum: ['user', 'admin', 'dev'], required: true }, // User, Admin, Dev
  title: { type: String, required: true },
  content: { type: String, required: true }, // Markdown content
  releaseVersion: { type: String }, // version of release it came from
  releaseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Release' }, // link to release
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

documentationSchema.index({ projectId: 1, category: 1 });

const Documentation = mongoose.model('Documentation', documentationSchema);

export default Documentation;

import mongoose from 'mongoose';

const memberSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  role: {
    type: String,
    enum: ["Admin", "Modérateur", "Collaborateur"],
    default: "Collaborateur",
  },
  job: {
    type: String,
    enum: ['Product Owner', 'Developper', 'Manager'],
    required: false
  },
});

const projectSchema = new mongoose.Schema({
  nom: { type: String, required: true },
  description: { type: String, required: true },
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  membres: [memberSchema],
  dateCreation: { type: Date, default: Date.now },
});

const Project = mongoose.model('Project', projectSchema);

export default Project;

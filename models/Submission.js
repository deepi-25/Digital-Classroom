const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  assignment: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Assignment',
    required: true
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  textSubmission: {
    type: String
  },
  fileSubmission: {
    filename: String,
    originalName: String,
    path: String
  },
  status: {
    type: String,
    enum: ['submitted', 'pending', 'graded'],
    default: 'submitted'
  },
  grade: {
    type: String
  },
  feedback: {
    type: String
  },
  submittedAt: {
    type: Date,
    default: Date.now
  }
});

// Ensure one submission per student per assignment
submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

module.exports = mongoose.model('Submission', submissionSchema);
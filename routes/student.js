const express = require('express');
const multer = require('multer');
const path = require('path');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Video = require('../models/Video');
const LeaveRequest = require('../models/LeaveRequest');
const { auth, roleAuth } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /pdf|doc|docx|txt|jpg|jpeg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only documents and images are allowed'));
    }
  }
});

// Apply auth and role middleware to all student routes
router.use(auth);
router.use(roleAuth(['student']));

// Get assignments for student's class
router.get('/assignments', async (req, res) => {
  try {
    const assignments = await Assignment.find({ class: req.user.class })
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    // Get submission status for each assignment
    const assignmentsWithStatus = await Promise.all(
      assignments.map(async (assignment) => {
        const submission = await Submission.findOne({
          assignment: assignment._id,
          student: req.user._id
        });

        return {
          ...assignment.toObject(),
          submissionStatus: submission ? submission.status : 'not_submitted',
          submissionId: submission ? submission._id : null
        };
      })
    );

    res.json(assignmentsWithStatus);
  } catch (error) {
    console.error('Error fetching assignments:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit assignment
router.post('/assignments/:id/submit', upload.single('file'), async (req, res) => {
  try {
    const { textSubmission } = req.body;
    const assignment = await Assignment.findById(req.params.id);

    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found' });
    }

    // Check if already submitted
    const existingSubmission = await Submission.findOne({
      assignment: assignment._id,
      student: req.user._id
    });

    if (existingSubmission) {
      return res.status(400).json({ message: 'Assignment already submitted' });
    }

    const submissionData = {
      assignment: assignment._id,
      student: req.user._id,
      textSubmission
    };

    if (req.file) {
      submissionData.fileSubmission = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        path: req.file.path
      };
    }

    const submission = new Submission(submissionData);
    await submission.save();

    res.status(201).json({ message: 'Assignment submitted successfully', submission });
  } catch (error) {
    console.error('Error submitting assignment:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get study videos for student's class
router.get('/videos', async (req, res) => {
  try {
    const videos = await Video.find({ class: req.user.class })
      .populate('uploadedBy', 'name')
      .sort({ createdAt: -1 });

    res.json(videos);
  } catch (error) {
    console.error('Error fetching videos:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Submit leave request
router.post('/leave-requests', async (req, res) => {
  try {
    const { date, reason } = req.body;

    const leaveRequest = new LeaveRequest({
      student: req.user._id,
      date,
      reason
    });

    await leaveRequest.save();
    res.status(201).json({ message: 'Leave request submitted successfully', leaveRequest });
  } catch (error) {
    console.error('Error submitting leave request:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get student's leave requests
router.get('/leave-requests', async (req, res) => {
  try {
    const leaveRequests = await LeaveRequest.find({ student: req.user._id })
      .populate('reviewedBy', 'name')
      .sort({ createdAt: -1 });

    res.json(leaveRequests);
  } catch (error) {
    console.error('Error fetching leave requests:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
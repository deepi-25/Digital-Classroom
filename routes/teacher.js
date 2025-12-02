const express = require('express');
const multer = require('multer');
const path = require('path');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Video = require('../models/Video');
const LeaveRequest = require('../models/LeaveRequest');
const Attendance = require('../models/Attendance');
const User = require('../models/User');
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
});

// Apply auth and role middleware to all teacher routes
router.use(auth);
router.use(roleAuth(['teacher']));

// Create assignment
router.post('/assignments', upload.array('files', 5), async (req, res) => {
  try {
    const { title, description, deadline, class: assignmentClass } = req.body;

    const assignmentData = {
      title,
      description,
      deadline,
      class: assignmentClass,
      createdBy: req.user._id
    };

    if (req.files && req.files.length > 0) {
      assignmentData.attachments = req.files.map(file => ({
        filename: file.filename,
        originalName: file.originalname,
        path: file.path
      }));
    }

    const assignment = new Assignment(assignmentData);
    await assignment.save();

    res.status(201).json({ message: 'Assignment created successfully', assignment });
  } catch (error) {
    console.error('Error creating assignment:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get teacher's assignments
router.get('/assignments', async (req, res) => {
  try {
    const assignments = await Assignment.find({ createdBy: req.user._id })
      .sort({ createdAt: -1 });

    res.json(assignments);
  } catch (error) {
    console.error('Error fetching assignments:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get submissions for an assignment
router.get('/assignments/:id/submissions', async (req, res) => {
  try {
    const submissions = await Submission.find({ assignment: req.params.id })
      .populate('student', 'name rollNumber')
      .sort({ submittedAt: -1 });

    res.json(submissions);
  } catch (error) {
    console.error('Error fetching submissions:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Grade submission
router.patch('/submissions/:id/grade', async (req, res) => {
  try {
    const { grade, feedback } = req.body;

    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    submission.grade = grade;
    submission.feedback = feedback;
    submission.status = 'graded';

    await submission.save();
    res.json({ message: 'Submission graded successfully', submission });
  } catch (error) {
    console.error('Error grading submission:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add study video
router.post('/videos', async (req, res) => {
  try {
    const { title, description, url, class: videoClass } = req.body;

    const video = new Video({
      title,
      description,
      url,
      class: videoClass,
      uploadedBy: req.user._id
    });

    await video.save();
    res.status(201).json({ message: 'Video added successfully', video });
  } catch (error) {
    console.error('Error adding video:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get teacher's videos
router.get('/videos', async (req, res) => {
  try {
    const videos = await Video.find({ uploadedBy: req.user._id })
      .sort({ createdAt: -1 });

    res.json(videos);
  } catch (error) {
    console.error('Error fetching videos:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get students for attendance
router.get('/students/:class', async (req, res) => {
  try {
    const students = await User.find({ 
      role: 'student',
      class: req.params.class
    }).select('name rollNumber');

    res.json(students);
  } catch (error) {
    console.error('Error fetching students:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark attendance
router.post('/attendance', async (req, res) => {
  try {
    const { attendanceData } = req.body; // Array of {studentId, status, date, class}

    const attendanceRecords = attendanceData.map(record => ({
      student: record.studentId,
      class: record.class,
      date: new Date(record.date),
      status: record.status,
      markedBy: req.user._id
    }));

    await Attendance.insertMany(attendanceRecords, { ordered: false });
    res.json({ message: 'Attendance marked successfully' });
  } catch (error) {
    if (error.code === 11000) {
      res.status(400).json({ message: 'Attendance already marked for this date' });
    } else {
      console.error('Error marking attendance:', error);
      res.status(500).json({ message: 'Server error' });
    }
  }
});

// Get attendance records
router.get('/attendance/:class/:date', async (req, res) => {
  try {
    const { class: attendanceClass, date } = req.params;
    const queryDate = new Date(date);

    const attendance = await Attendance.find({
      class: attendanceClass,
      date: queryDate
    }).populate('student', 'name rollNumber');

    res.json(attendance);
  } catch (error) {
    console.error('Error fetching attendance:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get leave requests for teacher's classes
router.get('/leave-requests', async (req, res) => {
  try {
    const students = await User.find({
      role: 'student',
      class: { $in: req.user.classesHandled }
    }).select('_id');

    const studentIds = students.map(student => student._id);

    const leaveRequests = await LeaveRequest.find({
      student: { $in: studentIds }
    }).populate('student', 'name rollNumber class')
      .sort({ createdAt: -1 });

    res.json(leaveRequests);
  } catch (error) {
    console.error('Error fetching leave requests:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Review leave request
router.patch('/leave-requests/:id', async (req, res) => {
  try {
    const { status } = req.body;

    const leaveRequest = await LeaveRequest.findById(req.params.id);
    if (!leaveRequest) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    leaveRequest.status = status;
    leaveRequest.reviewedBy = req.user._id;
    leaveRequest.reviewDate = new Date();

    await leaveRequest.save();
    res.json({ message: 'Leave request updated successfully', leaveRequest });
  } catch (error) {
    console.error('Error updating leave request:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
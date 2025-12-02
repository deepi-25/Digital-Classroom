import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const TeacherDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('assignments');
  const [assignments, setAssignments] = useState([]);
  const [videos, setVideos] = useState([]);
  const [students, setStudents] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [assignmentData, setAssignmentData] = useState({
    title: '',
    description: '',
    deadline: '',
    class: user?.classesHandled?.[0] || ''
  });
  
  const [videoData, setVideoData] = useState({
    title: '',
    description: '',
    url: '',
    class: user?.classesHandled?.[0] || ''
  });

  const [selectedClass, setSelectedClass] = useState(user?.classesHandled?.[0] || '');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState({});

  useEffect(() => {
    loadData();
  }, [activeTab, selectedClass]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'assignments') {
        const response = await axios.get('/api/teacher/assignments');
        setAssignments(response.data);
      } else if (activeTab === 'videos') {
        const response = await axios.get('/api/teacher/videos');
        setVideos(response.data);
      } else if (activeTab === 'attendance' && selectedClass) {
        const studentsResponse = await axios.get(`/api/teacher/students/${selectedClass}`);
        setStudents(studentsResponse.data);
        
        try {
          const attendanceResponse = await axios.get(`/api/teacher/attendance/${selectedClass}/${selectedDate}`);
          const attendanceMap = {};
          attendanceResponse.data.forEach(record => {
            attendanceMap[record.student._id] = record.status;
          });
          setAttendance(attendanceMap);
        } catch (error) {
          setAttendance({});
        }
      } else if (activeTab === 'leave') {
        const response = await axios.get('/api/teacher/leave-requests');
        setLeaveRequests(response.data);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
    setLoading(false);
  };

  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    Object.keys(assignmentData).forEach(key => {
      formData.append(key, assignmentData[key]);
    });

    try {
      await axios.post('/api/teacher/assignments', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      alert('Assignment created successfully!');
      setAssignmentData({ title: '', description: '', deadline: '', class: user?.classesHandled?.[0] || '' });
      loadData();
    } catch (error) {
      alert('Error creating assignment: ' + (error.response?.data?.message || 'Unknown error'));
    }
  };

  const handleAddVideo = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/teacher/videos', videoData);
      alert('Video added successfully!');
      setVideoData({ title: '', description: '', url: '', class: user?.classesHandled?.[0] || '' });
      loadData();
    } catch (error) {
      alert('Error adding video: ' + (error.response?.data?.message || 'Unknown error'));
    }
  };

  const handleMarkAttendance = async () => {
    const attendanceData = students.map(student => ({
      studentId: student._id,
      status: attendance[student._id] || 'absent',
      date: selectedDate,
      class: selectedClass
    }));

    try {
      await axios.post('/api/teacher/attendance', { attendanceData });
      alert('Attendance marked successfully!');
    } catch (error) {
      alert('Error marking attendance: ' + (error.response?.data?.message || 'Unknown error'));
    }
  };

  const handleLeaveAction = async (requestId, status) => {
    try {
      await axios.patch(`/api/teacher/leave-requests/${requestId}`, { status });
      alert(`Leave request ${status} successfully!`);
      loadData();
    } catch (error) {
      alert('Error updating leave request: ' + (error.response?.data?.message || 'Unknown error'));
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: '👤' },
    { id: 'assignments', label: 'Assignments', icon: '📚' },
    { id: 'videos', label: 'Study Videos', icon: '🎥' },
    { id: 'attendance', label: 'Attendance', icon: '✅' },
    { id: 'leave', label: 'Leave Requests', icon: '📝' }
  ];

  return (
    <div className="container">
      <div style={{ display: 'flex', gap: '2rem' }}>
        {/* Sidebar */}
        <div style={{ width: '250px', flexShrink: 0 }}>
          <div className="card">
            <h3 style={{ marginBottom: '1rem', color: '#1f2937' }}>Navigation</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`btn ${activeTab === tab.id ? 'btn-success' : 'btn-outline'}`}
                  style={{ justifyContent: 'flex-start', width: '100%' }}
                >
                  <span style={{ marginRight: '0.5rem' }}>{tab.icon}</span>
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div style={{ flex: 1 }}>
          {activeTab === 'profile' && (
            <div className="card">
              <h2 style={{ marginBottom: '1.5rem', color: '#1f2937' }}>Teacher Profile</h2>
              <div className="grid grid-2">
                <div>
                  <h4 style={{ color: '#374151', marginBottom: '0.5rem' }}>Personal Information</h4>
                  <p><strong>Name:</strong> {user?.name}</p>
                  <p><strong>Email:</strong> {user?.email}</p>
                  <p><strong>Role:</strong> Teacher</p>
                </div>
                <div>
                  <h4 style={{ color: '#374151', marginBottom: '0.5rem' }}>Teaching Information</h4>
                  <p><strong>Subject:</strong> {user?.subject}</p>
                  <p><strong>Classes Handled:</strong> {user?.classesHandled?.join(', ')}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'assignments' && (
            <div>
              <h2 style={{ marginBottom: '1.5rem', color: '#1f2937' }}>Assignment Management</h2>
              
              {/* Create New Assignment */}
              <div className="card mb-4">
                <h3 style={{ marginBottom: '1rem' }}>Create New Assignment</h3>
                <form onSubmit={handleCreateAssignment}>
                  <div className="grid grid-2">
                    <div className="form-group">
                      <label className="form-label">Title</label>
                      <input
                        type="text"
                        className="form-control"
                        value={assignmentData.title}
                        onChange={(e) => setAssignmentData({ ...assignmentData, title: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Class</label>
                      <select
                        className="form-control"
                        value={assignmentData.class}
                        onChange={(e) => setAssignmentData({ ...assignmentData, class: e.target.value })}
                        required
                      >
                        {user?.classesHandled?.map(cls => (
                          <option key={cls} value={cls}>{cls}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-control"
                      rows="4"
                      value={assignmentData.description}
                      onChange={(e) => setAssignmentData({ ...assignmentData, description: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Deadline</label>
                    <input
                      type="datetime-local"
                      className="form-control"
                      value={assignmentData.deadline}
                      onChange={(e) => setAssignmentData({ ...assignmentData, deadline: e.target.value })}
                      required
                    />
                  </div>
                  
                  <button type="submit" className="btn btn-success">
                    Create Assignment
                  </button>
                </form>
              </div>

              {/* Assignment List */}
              {loading ? (
                <div className="loading"><div className="spinner"></div></div>
              ) : (
                <div className="grid">
                  {assignments.map(assignment => (
                    <div key={assignment._id} className="card">
                      <h3 style={{ color: '#1f2937', marginBottom: '0.5rem' }}>{assignment.title}</h3>
                      <p style={{ color: '#6b7280', marginBottom: '1rem' }}>{assignment.description}</p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <p style={{ fontSize: '0.9rem' }}>
                            <strong>Class:</strong> {assignment.class}
                          </p>
                          <p style={{ fontSize: '0.9rem' }}>
                            <strong>Due:</strong> {new Date(assignment.deadline).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'videos' && (
            <div>
              <h2 style={{ marginBottom: '1.5rem', color: '#1f2937' }}>Study Videos</h2>
              
              {/* Add New Video */}
              <div className="card mb-4">
                <h3 style={{ marginBottom: '1rem' }}>Add Study Video</h3>
                <form onSubmit={handleAddVideo}>
                  <div className="grid grid-2">
                    <div className="form-group">
                      <label className="form-label">Title</label>
                      <input
                        type="text"
                        className="form-control"
                        value={videoData.title}
                        onChange={(e) => setVideoData({ ...videoData, title: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Class</label>
                      <select
                        className="form-control"
                        value={videoData.class}
                        onChange={(e) => setVideoData({ ...videoData, class: e.target.value })}
                        required
                      >
                        {user?.classesHandled?.map(cls => (
                          <option key={cls} value={cls}>{cls}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      value={videoData.description}
                      onChange={(e) => setVideoData({ ...videoData, description: e.target.value })}
                      required
                    />
                  </div>
                  
                  <div className="form-group">
                    <label className="form-label">Video URL</label>
                    <input
                      type="url"
                      className="form-control"
                      placeholder="https://youtube.com/watch?v=..."
                      value={videoData.url}
                      onChange={(e) => setVideoData({ ...videoData, url: e.target.value })}
                      required
                    />
                  </div>
                  
                  <button type="submit" className="btn btn-success">
                    Add Video
                  </button>
                </form>
              </div>

              {/* Video List */}
              {loading ? (
                <div className="loading"><div className="spinner"></div></div>
              ) : (
                <div className="grid">
                  {videos.map(video => (
                    <div key={video._id} className="card">
                      <h3 style={{ color: '#1f2937', marginBottom: '0.5rem' }}>{video.title}</h3>
                      <p style={{ color: '#6b7280', marginBottom: '1rem' }}>{video.description}</p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <p style={{ fontSize: '0.9rem' }}>
                          <strong>Class:</strong> {video.class}
                        </p>
                        <a 
                          href={video.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="btn btn-outline"
                        >
                          View Video
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'attendance' && (
            <div>
              <h2 style={{ marginBottom: '1.5rem', color: '#1f2937' }}>Student Attendance</h2>
              
              <div className="card mb-4">
                <div className="grid grid-2">
                  <div className="form-group">
                    <label className="form-label">Select Class</label>
                    <select
                      className="form-control"
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                    >
                      {user?.classesHandled?.map(cls => (
                        <option key={cls} value={cls}>{cls}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Select Date</label>
                    <input
                      type="date"
                      className="form-control"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {loading ? (
                <div className="loading"><div className="spinner"></div></div>
              ) : selectedClass ? (
                <div className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                    <h3>Mark Attendance for {selectedClass}</h3>
                    <button onClick={handleMarkAttendance} className="btn btn-success">
                      Save Attendance
                    </button>
                  </div>
                  
                  <div className="grid">
                    {students.map(student => (
                      <div key={student._id} style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        padding: '1rem',
                        border: '1px solid #e5e7eb',
                        borderRadius: '8px',
                        marginBottom: '0.5rem'
                      }}>
                        <div>
                          <strong>{student.name}</strong>
                          <span style={{ color: '#6b7280', marginLeft: '1rem' }}>
                            Roll: {student.rollNumber}
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <input
                              type="radio"
                              name={`attendance-${student._id}`}
                              value="present"
                              checked={attendance[student._id] === 'present'}
                              onChange={() => setAttendance(prev => ({ ...prev, [student._id]: 'present' }))}
                            />
                            <span style={{ color: '#10b981' }}>Present</span>
                          </label>
                          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <input
                              type="radio"
                              name={`attendance-${student._id}`}
                              value="absent"
                              checked={attendance[student._id] === 'absent' || !attendance[student._id]}
                              onChange={() => setAttendance(prev => ({ ...prev, [student._id]: 'absent' }))}
                            />
                            <span style={{ color: '#ef4444' }}>Absent</span>
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center" style={{ padding: '2rem' }}>
                  <p style={{ color: '#6b7280' }}>Please select a class to view students.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'leave' && (
            <div>
              <h2 style={{ marginBottom: '1.5rem', color: '#1f2937' }}>Leave Requests</h2>
              
              {loading ? (
                <div className="loading"><div className="spinner"></div></div>
              ) : (
                <div className="grid">
                  {leaveRequests.map(request => (
                    <div key={request._id} className="card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                        <div>
                          <h3 style={{ color: '#1f2937', marginBottom: '0.5rem' }}>
                            {request.student.name}
                          </h3>
                          <p style={{ color: '#6b7280' }}>
                            <strong>Class:</strong> {request.student.class} | 
                            <strong> Roll:</strong> {request.student.rollNumber}
                          </p>
                          <p style={{ color: '#6b7280' }}>
                            <strong>Date:</strong> {new Date(request.date).toLocaleDateString()}
                          </p>
                          <p style={{ color: '#6b7280' }}>
                            <strong>Reason:</strong> {request.reason}
                          </p>
                        </div>
                        <span className={`status-badge status-${request.status}`}>
                          {request.status}
                        </span>
                      </div>
                      
                      {request.status === 'pending' && (
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button
                            onClick={() => handleLeaveAction(request._id, 'approved')}
                            className="btn btn-success"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleLeaveAction(request._id, 'rejected')}
                            className="btn btn-secondary"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  {leaveRequests.length === 0 && (
                    <div className="text-center" style={{ padding: '2rem' }}>
                      <p style={{ color: '#6b7280' }}>No leave requests found.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboard;
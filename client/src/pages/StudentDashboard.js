import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('assignments');
  const [assignments, setAssignments] = useState([]);
  const [videos, setVideos] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submissionData, setSubmissionData] = useState({});
  const [leaveData, setLeaveData] = useState({ date: '', reason: '' });

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'assignments') {
        const response = await axios.get('/api/student/assignments');
        setAssignments(response.data);
      } else if (activeTab === 'videos') {
        const response = await axios.get('/api/student/videos');
        setVideos(response.data);
      } else if (activeTab === 'leave') {
        const response = await axios.get('/api/student/leave-requests');
        setLeaveRequests(response.data);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
    setLoading(false);
  };

  const handleSubmitAssignment = async (assignmentId) => {
    const formData = new FormData();
    const data = submissionData[assignmentId];
    
    if (data?.textSubmission) {
      formData.append('textSubmission', data.textSubmission);
    }
    
    if (data?.file) {
      formData.append('file', data.file);
    }

    try {
      await axios.post(`/api/student/assignments/${assignmentId}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      alert('Assignment submitted successfully!');
      loadData();
      setSubmissionData(prev => ({ ...prev, [assignmentId]: {} }));
    } catch (error) {
      alert('Error submitting assignment: ' + (error.response?.data?.message || 'Unknown error'));
    }
  };

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/student/leave-requests', leaveData);
      alert('Leave request submitted successfully!');
      setLeaveData({ date: '', reason: '' });
      loadData();
    } catch (error) {
      alert('Error submitting leave request: ' + (error.response?.data?.message || 'Unknown error'));
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: '👤' },
    { id: 'assignments', label: 'Assignments', icon: '📚' },
    { id: 'videos', label: 'Study Videos', icon: '🎥' },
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
                  className={`btn ${activeTab === tab.id ? 'btn-primary' : 'btn-outline'}`}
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
              <h2 style={{ marginBottom: '1.5rem', color: '#1f2937' }}>Student Profile</h2>
              <div className="grid grid-2">
                <div>
                  <h4 style={{ color: '#374151', marginBottom: '0.5rem' }}>Personal Information</h4>
                  <p><strong>Name:</strong> {user?.name}</p>
                  <p><strong>Email:</strong> {user?.email}</p>
                  <p><strong>Role:</strong> Student</p>
                </div>
                <div>
                  <h4 style={{ color: '#374151', marginBottom: '0.5rem' }}>Academic Information</h4>
                  <p><strong>Roll Number:</strong> {user?.rollNumber}</p>
                  <p><strong>Class:</strong> {user?.class}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'assignments' && (
            <div>
              <h2 style={{ marginBottom: '1.5rem', color: '#1f2937' }}>My Assignments</h2>
              {loading ? (
                <div className="loading"><div className="spinner"></div></div>
              ) : (
                <div className="grid">
                  {assignments.map(assignment => (
                    <div key={assignment._id} className="card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                        <div>
                          <h3 style={{ color: '#1f2937', marginBottom: '0.5rem' }}>{assignment.title}</h3>
                          <p style={{ color: '#6b7280', marginBottom: '1rem' }}>{assignment.description}</p>
                          <p style={{ fontSize: '0.9rem' }}>
                            <strong>Due:</strong> {new Date(assignment.deadline).toLocaleDateString()}
                          </p>
                          <p style={{ fontSize: '0.9rem' }}>
                            <strong>Created by:</strong> {assignment.createdBy.name}
                          </p>
                        </div>
                        <span className={`status-badge status-${assignment.submissionStatus}`}>
                          {assignment.submissionStatus === 'not_submitted' ? 'Not Submitted' : assignment.submissionStatus}
                        </span>
                      </div>

                      {assignment.submissionStatus === 'not_submitted' && (
                        <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: '1rem' }}>
                          <h4 style={{ marginBottom: '1rem' }}>Submit Assignment</h4>
                          <div className="form-group">
                            <label className="form-label">Text Submission (Optional)</label>
                            <textarea
                              className="form-control"
                              rows="4"
                              placeholder="Enter your answer or notes here..."
                              value={submissionData[assignment._id]?.textSubmission || ''}
                              onChange={(e) => setSubmissionData(prev => ({
                                ...prev,
                                [assignment._id]: { ...prev[assignment._id], textSubmission: e.target.value }
                              }))}
                            />
                          </div>
                          <div className="form-group">
                            <label className="form-label">File Upload (Optional)</label>
                            <input
                              type="file"
                              className="form-control"
                              onChange={(e) => setSubmissionData(prev => ({
                                ...prev,
                                [assignment._id]: { ...prev[assignment._id], file: e.target.files[0] }
                              }))}
                            />
                          </div>
                          <button
                            className="btn btn-primary"
                            onClick={() => handleSubmitAssignment(assignment._id)}
                          >
                            Submit Assignment
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                  {assignments.length === 0 && (
                    <div className="text-center" style={{ padding: '2rem' }}>
                      <p style={{ color: '#6b7280' }}>No assignments available at the moment.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'videos' && (
            <div>
              <h2 style={{ marginBottom: '1.5rem', color: '#1f2937' }}>Study Videos</h2>
              {loading ? (
                <div className="loading"><div className="spinner"></div></div>
              ) : (
                <div className="grid">
                  {videos.map(video => (
                    <div key={video._id} className="card">
                      <h3 style={{ color: '#1f2937', marginBottom: '0.5rem' }}>{video.title}</h3>
                      <p style={{ color: '#6b7280', marginBottom: '1rem' }}>{video.description}</p>
                      <div style={{ marginBottom: '1rem' }}>
                        <div style={{ 
                          width: '100%', 
                          height: '200px', 
                          background: '#f3f4f6',
                          borderRadius: '8px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginBottom: '1rem'
                        }}>
                          <p style={{ color: '#6b7280' }}>Video Player Placeholder</p>
                        </div>
                        <a 
                          href={video.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="btn btn-primary"
                        >
                          Watch Video
                        </a>
                      </div>
                      <p style={{ fontSize: '0.9rem', color: '#6b7280' }}>
                        Uploaded by: {video.uploadedBy.name}
                      </p>
                    </div>
                  ))}
                  {videos.length === 0 && (
                    <div className="text-center" style={{ padding: '2rem' }}>
                      <p style={{ color: '#6b7280' }}>No study videos available at the moment.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'leave' && (
            <div>
              <h2 style={{ marginBottom: '1.5rem', color: '#1f2937' }}>Leave Requests</h2>
              
              {/* Submit New Leave Request */}
              <div className="card mb-4">
                <h3 style={{ marginBottom: '1rem' }}>Submit New Leave Request</h3>
                <form onSubmit={handleLeaveSubmit}>
                  <div className="grid grid-2">
                    <div className="form-group">
                      <label className="form-label">Date</label>
                      <input
                        type="date"
                        className="form-control"
                        value={leaveData.date}
                        onChange={(e) => setLeaveData({ ...leaveData, date: e.target.value })}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Reason</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Enter reason for leave"
                        value={leaveData.reason}
                        onChange={(e) => setLeaveData({ ...leaveData, reason: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary">
                    Submit Leave Request
                  </button>
                </form>
              </div>

              {/* Leave Request History */}
              {loading ? (
                <div className="loading"><div className="spinner"></div></div>
              ) : (
                <div className="grid">
                  {leaveRequests.map(request => (
                    <div key={request._id} className="card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <h3 style={{ color: '#1f2937', marginBottom: '0.5rem' }}>
                            {new Date(request.date).toLocaleDateString()}
                          </h3>
                          <p style={{ color: '#6b7280', marginBottom: '1rem' }}>
                            <strong>Reason:</strong> {request.reason}
                          </p>
                          <p style={{ fontSize: '0.9rem', color: '#6b7280' }}>
                            Submitted: {new Date(request.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <span className={`status-badge status-${request.status}`}>
                          {request.status}
                        </span>
                      </div>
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

export default StudentDashboard;
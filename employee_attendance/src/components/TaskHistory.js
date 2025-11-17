import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const TaskHistory = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [selectedTask, setSelectedTask] = useState(null);
  const [showTimeEntries, setShowTimeEntries] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    startDate: '',
    endDate: ''
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const navigate = useNavigate();

  useEffect(() => {
    fetchTasks();
  }, [currentPage, filters]);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      
      if (filters.status) params.append('status', filters.status);
      params.append('page', currentPage);
      params.append('limit', 10);

      if (filters.startDate || filters.endDate) {
        // For date filtering, we'll need to implement this on the backend
        // For now, we'll filter on the frontend
      }

      const response = await axios.get(`http://localhost:3030/tasks?${params.toString()}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.data.status === 'success') {
        let filteredTasks = response.data.tasks;
        
        // Apply date filtering on frontend
        if (filters.startDate || filters.endDate) {
          filteredTasks = filteredTasks.filter(task => {
            const taskDate = new Date(task.createdAt);
            const start = filters.startDate ? new Date(filters.startDate) : null;
            const end = filters.endDate ? new Date(filters.endDate) : null;
            
            if (start && taskDate < start) return false;
            if (end && taskDate > end) return false;
            return true;
          });
        }
        
        setTasks(filteredTasks);
        setTotalPages(response.data.pagination?.total || 1);
      }
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
      setMessage('Failed to fetch tasks');
      setMessageType('error');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
    setCurrentPage(1); // Reset to first page when filters change
  };

  const clearFilters = () => {
    setFilters({
      status: '',
      priority: '',
      startDate: '',
      endDate: ''
    });
    setCurrentPage(1);
  };

  const viewTimeEntries = (task) => {
    setSelectedTask(task);
    setShowTimeEntries(true);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#f39c12';
      case 'in-progress': return '#3498db';
      case 'completed': return '#27ae60';
      case 'cancelled': return '#e74c3c';
      default: return '#95a5a6';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'low': return '#27ae60';
      case 'medium': return '#f39c12';
      case 'high': return '#e74c3c';
      default: return '#95a5a6';
    }
  };

  const formatDuration = (minutes) => {
    if (!minutes) return '0m';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const formatDate = (dateString) => {
    if (!dateString) return '--';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return '--';
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '2rem' }}>
        <p>Loading task history...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h2>Task History</h2>
        <button
          onClick={() => navigate('/tasks')}
          style={{
            padding: '0.5rem 1rem',
            backgroundColor: '#667eea',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Manage Tasks
        </button>
      </div>

      {message && (
        <div style={{
          marginBottom: '1rem',
          padding: '0.75rem',
          borderRadius: '5px',
          backgroundColor: messageType === 'error' ? '#fee' : '#efe',
          color: messageType === 'error' ? '#e74c3c' : '#27ae60',
          textAlign: 'center'
        }}>
          {message}
        </div>
      )}

      {/* Filters */}
      <div style={{ 
        backgroundColor: 'white', 
        padding: '1.5rem', 
        borderRadius: '10px', 
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)',
        marginBottom: '2rem'
      }}>
        <h3>Filters</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontWeight: '500' }}>
              Status
            </label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              style={{ 
                width: '100%', 
                padding: '0.5rem', 
                border: '1px solid #ddd', 
                borderRadius: '5px'
              }}
            >
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontWeight: '500' }}>
              Start Date
            </label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              style={{ 
                width: '100%', 
                padding: '0.5rem', 
                border: '1px solid #ddd', 
                borderRadius: '5px'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '0.5rem', color: '#555', fontWeight: '500' }}>
              End Date
            </label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              style={{ 
                width: '100%', 
                padding: '0.5rem', 
                border: '1px solid #ddd', 
                borderRadius: '5px'
              }}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button
              onClick={clearFilters}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: '#95a5a6',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: 'pointer'
              }}
            >
              Clear Filters
            </button>
          </div>
        </div>
      </div>

      {/* Tasks List */}
      <div style={{ 
        backgroundColor: 'white', 
        padding: '2rem', 
        borderRadius: '10px', 
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.1)'
      }}>
        <h3>Tasks ({tasks.length})</h3>
        
        {tasks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
            <p>No tasks found matching your criteria.</p>
          </div>
        ) : (
          <div style={{ marginTop: '1rem' }}>
            {tasks.map(task => (
              <div key={task._id} style={{
                border: '1px solid #eee',
                borderRadius: '8px',
                padding: '1.5rem',
                marginBottom: '1rem',
                backgroundColor: '#fafafa'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <div style={{ flex: 1 }}>
                    <h4 style={{ margin: '0 0 0.5rem 0', color: '#2c3e50' }}>{task.title}</h4>
                    {task.description && (
                      <p style={{ margin: '0 0 1rem 0', color: '#666', lineHeight: '1.5' }}>
                        {task.description}
                      </p>
                    )}
                    {task.notes && (
                      <div style={{ 
                        margin: '0 0 1rem 0', 
                        padding: '0.5rem', 
                        backgroundColor: '#f8f9fa', 
                        border: '1px solid #e9ecef', 
                        borderRadius: '4px',
                        fontSize: '0.9rem',
                        color: '#495057',
                        fontStyle: 'italic'
                      }}>
                        <strong>Notes:</strong> {task.notes}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
                      <span style={{
                        padding: '0.25rem 0.75rem',
                        backgroundColor: getStatusColor(task.status),
                        color: 'white',
                        borderRadius: '20px',
                        fontSize: '0.8rem',
                        fontWeight: '500'
                      }}>
                        {task.status}
                      </span>
                      <span style={{
                        padding: '0.25rem 0.75rem',
                        backgroundColor: getPriorityColor(task.priority),
                        color: 'white',
                        borderRadius: '20px',
                        fontSize: '0.8rem',
                        fontWeight: '500'
                      }}>
                        {task.priority} priority
                      </span>
                      {task.estimatedHours > 0 && (
                        <span style={{ color: '#666', fontSize: '0.9rem' }}>
                          Est: {task.estimatedHours}h
                        </span>
                      )}
                      {task.actualHours > 0 && (
                        <span style={{ color: '#666', fontSize: '0.9rem' }}>
                          Actual: {task.actualHours}h
                        </span>
                      )}
                      <span style={{ color: '#666', fontSize: '0.9rem' }}>
                        Created: {formatDate(task.createdAt)}
                      </span>
                      {task.dueDate && (
                        <span style={{ color: '#666', fontSize: '0.9rem' }}>
                          Due: {formatDate(task.dueDate)}
                        </span>
                      )}
                      {task.completedAt && (
                        <span style={{ color: '#666', fontSize: '0.9rem' }}>
                          Completed: {formatDate(task.completedAt)}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  <button
                    onClick={() => viewTimeEntries(task)}
                    style={{
                      padding: '0.5rem 1rem',
                      backgroundColor: '#3498db',
                      color: 'white',
                      border: 'none',
                      borderRadius: '5px',
                      cursor: 'pointer',
                      fontSize: '0.9rem'
                    }}
                  >
                    View Time Log
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            gap: '0.5rem', 
            marginTop: '2rem',
            alignItems: 'center'
          }}>
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: currentPage === 1 ? '#95a5a6' : '#667eea',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: currentPage === 1 ? 'not-allowed' : 'pointer'
              }}
            >
              Previous
            </button>
            
            <span style={{ margin: '0 1rem', color: '#666' }}>
              Page {currentPage} of {totalPages}
            </span>
            
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: currentPage === totalPages ? '#95a5a6' : '#667eea',
                color: 'white',
                border: 'none',
                borderRadius: '5px',
                cursor: currentPage === totalPages ? 'not-allowed' : 'pointer'
              }}
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Time Entries Modal */}
      {showTimeEntries && selectedTask && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            padding: '2rem',
            borderRadius: '10px',
            maxWidth: '600px',
            width: '90%',
            maxHeight: '80vh',
            overflow: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h3>Time Log - {selectedTask.title}</h3>
              <button
                onClick={() => setShowTimeEntries(false)}
                style={{
                  backgroundColor: 'transparent',
                  border: 'none',
                  fontSize: '1.5rem',
                  cursor: 'pointer',
                  color: '#666'
                }}
              >
                ×
              </button>
            </div>

            <div style={{ marginBottom: '1rem', padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '5px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                <div>
                  <strong>Total Time:</strong> {selectedTask.actualHours}h
                </div>
                <div>
                  <strong>Status:</strong> {selectedTask.status}
                </div>
                <div>
                  <strong>Priority:</strong> {selectedTask.priority}
                </div>
                <div>
                  <strong>Created:</strong> {formatDate(selectedTask.createdAt)}
                </div>
              </div>
            </div>

            {selectedTask.timeEntries && selectedTask.timeEntries.length > 0 ? (
              <div>
                <h4>Time Entries ({selectedTask.timeEntries.length})</h4>
                <div style={{ marginTop: '1rem' }}>
                  {selectedTask.timeEntries.map((entry, index) => (
                    <div key={index} style={{
                      border: '1px solid #eee',
                      borderRadius: '5px',
                      padding: '1rem',
                      marginBottom: '0.75rem',
                      backgroundColor: '#fafafa'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <strong>Entry #{index + 1}</strong>
                        <span style={{
                          padding: '0.25rem 0.5rem',
                          backgroundColor: '#3498db',
                          color: 'white',
                          borderRadius: '12px',
                          fontSize: '0.75rem'
                        }}>
                          {formatDuration(entry.duration)}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.9rem', color: '#666', lineHeight: '1.5' }}>
                        <div><strong>Start:</strong> {formatDateTime(entry.startTime)}</div>
                        <div><strong>End:</strong> {formatDateTime(entry.endTime)}</div>
                        <div><strong>Date:</strong> {formatDate(entry.date)}</div>
                        {entry.notes && (
                          <div style={{ marginTop: '0.5rem' }}>
                            <strong>Notes:</strong> {entry.notes}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
                <p>No time entries recorded for this task.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskHistory;

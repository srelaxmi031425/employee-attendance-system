import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Tasks = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [filter, setFilter] = useState('all'); // all, pending, in-progress, completed
  const [taskTimers, setTaskTimers] = useState({}); // Track time per task
  const [activeTask, setActiveTask] = useState(null); // Currently active task

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (!token) {
      navigate('/login');
      return;
    }

    if (userData) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      
      if (parsedUser.role === 'admin') {
        navigate('/admin-dashboard');
        return;
      }
    }

    fetchTasks();
  }, [navigate]);

  const fetchTasks = async () => {
    try {
      const userData = JSON.parse(localStorage.getItem('user'));
      const response = await axios.get(`http://localhost:3030/api/tasks/employee/${userData.id}`);
      setTasks(response.data);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
      
      // Get tasks from localStorage that were assigned by admin
      const getAllTasks = () => {
        const tasks = [];
        const userData = JSON.parse(localStorage.getItem('user'));
        
        // Check localStorage for any tasks (stored by TaskAssignment component)
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('task_')) {
            try {
              const taskData = JSON.parse(localStorage.getItem(key));
              // Only show tasks assigned to current employee
              if (taskData && taskData.assignedTo && taskData.assignedTo.id === userData.id) {
                tasks.push(taskData);
              }
            } catch (e) {
              console.error('Error parsing task data:', e);
            }
          }
        }
        return tasks;
      };
      
      const employeeTasks = getAllTasks();
      console.log('Tasks: Found tasks for employee:', employeeTasks.length);
      setTasks(employeeTasks);
    } finally {
      setLoading(false);
    }
  };

  // Time tracking functions
  const startTaskTimer = (taskId) => {
    const startTime = Date.now();
    setTaskTimers(prev => ({
      ...prev,
      [taskId]: { startTime, isRunning: true }
    }));
    setActiveTask(taskId);
    
    // Save timer state to localStorage
    localStorage.setItem(`task_timer_${taskId}`, JSON.stringify({
      startTime,
      isRunning: true
    }));
  };

  const stopTaskTimer = (taskId) => {
    const timer = taskTimers[taskId];
    if (timer && timer.isRunning) {
      const endTime = Date.now();
      const duration = Math.floor((endTime - timer.startTime) / 1000); // in seconds
      
      setTaskTimers(prev => ({
        ...prev,
        [taskId]: { ...timer, endTime, isRunning: false, duration }
      }));
      
      // Update task with time tracking data
      updateTaskWithTime(taskId, duration);
      
      // Clear timer from localStorage
      localStorage.removeItem(`task_timer_${taskId}`);
      
      if (activeTask === taskId) {
        setActiveTask(null);
      }
    }
  };

  const updateTaskWithTime = (taskId, duration) => {
    // Update task in localStorage with time tracking
    const taskKey = `task_${taskId}`;
    const taskData = localStorage.getItem(taskKey);
    
    if (taskData) {
      try {
        const task = JSON.parse(taskData);
        const timeSpent = task.timeSpent || 0;
        task.timeSpent = timeSpent + duration;
        task.lastWorked = new Date().toISOString();
        localStorage.setItem(taskKey, JSON.stringify(task));
        
        // Update local state
        setTasks(tasks.map(t => 
          t.id === taskId ? { ...t, timeSpent: task.timeSpent, lastWorked: task.lastWorked } : t
        ));
      } catch (e) {
        console.error('Error updating task time:', e);
      }
    }
  };

  const formatTime = (seconds) => {
    if (!seconds) return '0h 0m';
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  const getElapsedTime = (taskId) => {
    const timer = taskTimers[taskId];
    if (!timer || !timer.isRunning) return 0;
    return Math.floor((Date.now() - timer.startTime) / 1000);
  };

  // Load existing timers on component mount
  useEffect(() => {
    const loadTimers = () => {
      const timers = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('task_timer_')) {
          try {
            const taskId = key.replace('task_timer_', '');
            const timerData = JSON.parse(localStorage.getItem(key));
            timers[taskId] = timerData;
            if (timerData.isRunning) {
              setActiveTask(taskId);
            }
          } catch (e) {
            console.error('Error loading timer:', e);
          }
        }
      }
      setTaskTimers(timers);
    };
    
    loadTimers();
  }, []);

  // Auto-checkout functionality
  useEffect(() => {
    const checkAutoCheckout = () => {
      const userData = JSON.parse(localStorage.getItem('user'));
      if (!userData || userData.role !== 'employee') return;

      const now = new Date();
      const currentHour = now.getHours();
      
      // Auto-checkout at 6 PM (18:00)
      if (currentHour >= 18) {
        const attendanceKey = `attendance_${userData.id}_${now.toISOString().split('T')[0]}`;
        const attendanceData = localStorage.getItem(attendanceKey);
        
        if (attendanceData) {
          try {
            const attendance = JSON.parse(attendanceData);
            if (attendance.checkIn && !attendance.checkOut) {
              // Auto-checkout with current time
              const autoCheckoutTime = now.toISOString();
              attendance.checkOut = autoCheckoutTime;
              attendance.checkOutLocation = 'Auto-checkout';
              attendance.notes = (attendance.notes || '') + ' [Auto-checkout]';
              
              // Calculate duration
              const checkInTime = new Date(attendance.checkIn);
              const checkOutTime = new Date(autoCheckoutTime);
              const duration = Math.floor((checkOutTime - checkInTime) / 1000 / 60); // in minutes
              attendance.duration = duration;
              
              localStorage.setItem(attendanceKey, JSON.stringify(attendance));
            }
          } catch (e) {
            console.error('Error with auto-checkout:', e);
          }
        }
      }
    };

    // Check every minute after 5 PM
    const now = new Date();
    const currentHour = now.getHours();
    
    if (currentHour >= 17) {
      const interval = setInterval(checkAutoCheckout, 60000); // Check every minute
      checkAutoCheckout(); // Check immediately
      
      return () => clearInterval(interval);
    }
  }, []);

  // Update timer displays every second
  useEffect(() => {
    const interval = setInterval(() => {
      // Force re-render to update elapsed time displays
      setTaskTimers(prev => ({ ...prev }));
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const updateTaskStatus = async (taskId, newStatus) => {
    // Handle time tracking when starting a task
    if (newStatus === 'in-progress') {
      // Stop any currently active task
      if (activeTask && activeTask !== taskId) {
        stopTaskTimer(activeTask);
      }
      // Start timer for this task
      startTaskTimer(taskId);
    } else if (newStatus === 'completed') {
      // Stop timer when completing task
      stopTaskTimer(taskId);
    }

    try {
      await axios.put(`http://localhost:3030/api/tasks/${taskId}/status`, {
        status: newStatus
      });

      setTasks(tasks.map(task => 
        task.id === taskId ? { ...task, status: newStatus } : task
      ));
      
      setMessage('Task status updated successfully!');
      setMessageType('success');
    } catch (error) {
      console.error('Failed to update task status:', error);
      
      // Update task in localStorage when API fails
      const taskKey = `task_${taskId}`;
      const taskData = localStorage.getItem(taskKey);
      
      if (taskData) {
        try {
          const task = JSON.parse(taskData);
          task.status = newStatus;
          localStorage.setItem(taskKey, JSON.stringify(task));
          
          // Update local state
          setTasks(tasks.map(task => 
            task.id === taskId ? { ...task, status: newStatus } : task
          ));
          
          setMessage('Task status updated successfully!');
          setMessageType('success');
        } catch (e) {
          console.error('Error updating task in localStorage:', e);
          setMessage('Failed to update task status. Please try again.');
          setMessageType('error');
        }
      } else {
        setMessage('Failed to update task status. Please try again.');
        setMessageType('error');
      }
    }
  };

  const filteredTasks = tasks.filter(task => {
    if (filter === 'all') return true;
    return task.status === filter;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return '#d4edda';
      case 'in-progress': return '#fff3cd';
      case 'pending': return '#f8d7da';
      default: return '#e2e3e5';
    }
  };

  const getStatusTextColor = (status) => {
    switch (status) {
      case 'completed': return '#155724';
      case 'in-progress': return '#856404';
      case 'pending': return '#721c24';
      default: return '#383d41';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return '#f8d7da';
      case 'medium': return '#fff3cd';
      case 'low': return '#d1ecf1';
      default: return '#e2e3e5';
    }
  };

  const getPriorityTextColor = (priority) => {
    switch (priority) {
      case 'high': return '#721c24';
      case 'medium': return '#856404';
      case 'low': return '#0c5460';
      default: return '#383d41';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <h2>Loading Tasks...</h2>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ color: '#2c3e50', margin: 0 }}>My Tasks</h1>
          <p style={{ color: '#7f8c8d', margin: 0 }}>Manage and track your assigned tasks</p>
        </div>
        <button 
          onClick={() => navigate('/dashboard')}
          style={{ 
            padding: '0.75rem 1.5rem', 
            background: '#6c757d', 
            color: 'white', 
            border: 'none', 
            borderRadius: '4px',
            cursor: 'pointer'
          }}
        >
          Back to Dashboard
        </button>
      </div>

      {message && (
        <div style={{ 
          padding: '1rem', 
          marginBottom: '1rem', 
          borderRadius: '4px',
          backgroundColor: messageType === 'success' ? '#d4edda' : '#f8d7da',
          color: messageType === 'success' ? '#155724' : '#721c24',
          border: `1px solid ${messageType === 'success' ? '#c3e6cb' : '#f5c6cb'}`
        }}>
          {message}
        </div>
      )}

      {/* Filter Tabs */}
      <div style={{ 
        background: 'white', 
        borderRadius: '8px', 
        padding: '1rem', 
        marginBottom: '2rem',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {['all', 'pending', 'in-progress', 'completed'].map(status => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              style={{
                padding: '0.5rem 1rem',
                background: filter === status ? '#3498db' : '#e9ecef',
                color: filter === status ? 'white' : '#495057',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: filter === status ? 'bold' : 'normal'
              }}
            >
              {status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ')}
              <span style={{ 
                marginLeft: '0.5rem', 
                backgroundColor: 'rgba(255,255,255,0.2)', 
                padding: '0.125rem 0.5rem', 
                borderRadius: '12px',
                fontSize: '0.75rem'
              }}>
                {tasks.filter(task => status === 'all' ? true : task.status === status).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Tasks List */}
      <div style={{ background: 'white', borderRadius: '8px', padding: '1.5rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        {filteredTasks.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #ecf0f1' }}>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#7f8c8d' }}>Task</th>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#7f8c8d' }}>Priority</th>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#7f8c8d' }}>Status</th>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#7f8c8d' }}>Time Spent</th>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#7f8c8d' }}>Due Date</th>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#7f8c8d' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map(task => (
                  <tr key={task.id} style={{ borderBottom: '1px solid #ecf0f1' }}>
                    <td style={{ padding: '1rem' }}>
                      <div>
                        <div style={{ fontWeight: 'bold', color: '#2c3e50', marginBottom: '0.25rem' }}>
                          {task.title}
                        </div>
                        <div style={{ fontSize: '0.875rem', color: '#7f8c8d' }}>
                          {task.description}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#95a5a6', marginTop: '0.25rem' }}>
                          Assigned by {task.assignedBy} on {formatDate(task.assignedDate)}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '12px',
                        fontSize: '0.875rem',
                        backgroundColor: getPriorityColor(task.priority),
                        color: getPriorityTextColor(task.priority),
                        fontWeight: 'bold'
                      }}>
                        {task.priority}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <span style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '12px',
                        fontSize: '0.875rem',
                        backgroundColor: getStatusColor(task.status),
                        color: getStatusTextColor(task.status),
                        fontWeight: 'bold'
                      }}>
                        {task.status}
                      </span>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <div style={{ fontWeight: 'bold', color: '#2c3e50' }}>
                          {formatTime(task.timeSpent || 0)}
                        </div>
                        {taskTimers[task.id]?.isRunning && (
                          <div style={{ 
                            fontSize: '0.75rem', 
                            color: '#27ae60',
                            fontWeight: 'bold'
                          }}>
                            ⏱️ {formatTime(getElapsedTime(task.id))} (active)
                          </div>
                        )}
                        {task.lastWorked && (
                          <div style={{ fontSize: '0.75rem', color: '#7f8c8d' }}>
                            Last: {new Date(task.lastWorked).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ 
                        color: task.dueDate && new Date(task.dueDate) < new Date() ? '#e74c3c' : '#2c3e50',
                        fontWeight: task.dueDate && new Date(task.dueDate) < new Date() ? 'bold' : 'normal'
                      }}>
                        {formatDate(task.dueDate)}
                        {task.dueDate && new Date(task.dueDate) < new Date() && (
                          <div style={{ fontSize: '0.75rem', color: '#e74c3c' }}>Overdue</div>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        {task.status !== 'completed' && (
                          <button
                            onClick={() => updateTaskStatus(task.id, 'completed')}
                            style={{
                              padding: '0.375rem 0.75rem',
                              background: '#27ae60',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '0.75rem'
                            }}
                          >
                            Complete
                          </button>
                        )}
                        {task.status === 'pending' && (
                          <button
                            onClick={() => updateTaskStatus(task.id, 'in-progress')}
                            style={{
                              padding: '0.375rem 0.75rem',
                              background: '#3498db',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '0.75rem'
                            }}
                          >
                            ▶️ Start
                          </button>
                        )}
                        {task.status === 'in-progress' && (
                          <button
                            onClick={() => stopTaskTimer(task.id)}
                            style={{
                              padding: '0.375rem 0.75rem',
                              background: '#f39c12',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '0.75rem'
                            }}
                          >
                            ⏸️ Pause
                          </button>
                        )}
                        {taskTimers[task.id]?.isRunning && (
                          <button
                            onClick={() => stopTaskTimer(task.id)}
                            style={{
                              padding: '0.375rem 0.75rem',
                              background: '#e74c3c',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '0.75rem'
                            }}
                          >
                            ⏹️ Stop Timer
                          </button>
                        )}
                        {task.status === 'completed' && (
                          <button
                            onClick={() => updateTaskStatus(task.id, 'in-progress')}
                            style={{
                              padding: '0.375rem 0.75rem',
                              background: '#f39c12',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '0.75rem'
                            }}
                          >
                            Reopen
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <p style={{ color: '#7f8c8d', fontSize: '1.1rem', marginBottom: '1rem' }}>
              {filter === 'all' ? 'No tasks assigned yet' : `No ${filter} tasks found`}
            </p>
            {filter !== 'all' && (
              <button
                onClick={() => setFilter('all')}
                style={{
                  padding: '0.5rem 1rem',
                  background: '#3498db',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer'
                }}
              >
                View All Tasks
              </button>
            )}
          </div>
        )}
      </div>

      {/* Quick Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '2rem' }}>
        <div style={{ 
          padding: '1.5rem', 
          background: 'white', 
          borderRadius: '8px', 
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          textAlign: 'center'
        }}>
          <h3 style={{ color: '#7f8c8d', marginBottom: '0.5rem' }}>Total Tasks</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold', color: '#3498db', margin: 0 }}>{tasks.length}</p>
        </div>
        <div style={{ 
          padding: '1.5rem', 
          background: 'white', 
          borderRadius: '8px', 
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          textAlign: 'center'
        }}>
          <h3 style={{ color: '#7f8c8d', marginBottom: '0.5rem' }}>In Progress</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold', color: '#f39c12', margin: 0 }}>
            {tasks.filter(t => t.status === 'in-progress').length}
          </p>
        </div>
        <div style={{ 
          padding: '1.5rem', 
          background: 'white', 
          borderRadius: '8px', 
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          textAlign: 'center'
        }}>
          <h3 style={{ color: '#7f8c8d', marginBottom: '0.5rem' }}>Completed</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold', color: '#27ae60', margin: 0 }}>
            {tasks.filter(t => t.status === 'completed').length}
          </p>
        </div>
      </div>
    </div>
  );
};

export default Tasks;

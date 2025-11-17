import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const TaskAssignment = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [showForm, setShowForm] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    assignedTo: '',
    dueDate: ''
  });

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
      
      if (parsedUser.role !== 'admin') {
        navigate('/dashboard');
        return;
      }
    }

    fetchData();
    
    // Add event listener for localStorage changes
    const handleStorageChange = () => {
      fetchData();
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    // Add interval refresh as backup (every 5 seconds)
    const intervalId = setInterval(() => {
      fetchData();
    }, 5000);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(intervalId);
    };
  }, [navigate]);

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

  const fetchData = async () => {
    console.log('TaskAssignment: Fetching employee data...');
    try {
      const [employeesRes, tasksRes] = await Promise.all([
        axios.get('http://localhost:3030/api/users/employees'),
        axios.get('http://localhost:3030/api/tasks/all')
      ]);

      setEmployees(employeesRes.data);
      setTasks(tasksRes.data);
      console.log('TaskAssignment: API data loaded', employeesRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      
      // Get all registered users from localStorage
      const getAllRegisteredUsers = () => {
        const users = [];
        console.log('TaskAssignment: Scanning localStorage for registered users...');
        // Check localStorage for any registered users
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('registered_user_')) {
            try {
              const userData = JSON.parse(localStorage.getItem(key));
              if (userData && userData.role === 'employee') {
                users.push({
                  id: userData.id,
                  name: userData.name,
                  email: userData.email,
                  department: userData.department || 'General'
                });
                console.log('TaskAssignment: Found registered user:', userData.name);
              }
            } catch (e) {
              console.error('Error parsing user data:', e);
            }
          }
        }
        return users;
      };

      const registeredUsers = getAllRegisteredUsers();
      console.log('TaskAssignment: Total registered users found:', registeredUsers.length);
      
      // Only use real registered users - no dummy data
      setEmployees(registeredUsers);
      console.log('TaskAssignment: Final employee list:', registeredUsers);
      
      // Load existing tasks from localStorage
      const existingTasks = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('task_')) {
          try {
            const taskData = JSON.parse(localStorage.getItem(key));
            existingTasks.push(taskData);
          } catch (e) {
            console.error('Error parsing task data:', e);
          }
        }
      }
      setTasks(existingTasks);
      console.log('TaskAssignment: Loaded existing tasks:', existingTasks.length);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.title || !formData.assignedTo || !formData.dueDate) {
      setMessage('Please fill in all required fields');
      setMessageType('error');
      return;
    }

    try {
      const response = await axios.post('http://localhost:3030/api/tasks/assign', {
        ...formData,
        assignedBy: user.id
      });

      setTasks([...tasks, response.data]);
      setMessage('Task assigned successfully!');
      setMessageType('success');
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        priority: 'medium',
        assignedTo: '',
        dueDate: ''
      });
      setShowForm(false);
    } catch (error) {
      console.error('Failed to assign task:', error);
      
      // Create mock task locally when API fails
      const selectedEmployee = employees.find(emp => emp.id === parseInt(formData.assignedTo));
      const mockTask = {
        id: Date.now(), // Use timestamp as unique ID
        title: formData.title,
        description: formData.description,
        priority: formData.priority,
        status: 'pending',
        assignedTo: selectedEmployee || { id: formData.assignedTo, name: 'Unknown', department: 'General' },
        assignedDate: new Date().toISOString().split('T')[0],
        dueDate: formData.dueDate,
        assignedBy: user.name || 'Admin User'
      };
      
      // Save task to localStorage for employees to retrieve
      const taskKey = `task_${mockTask.id}`;
      localStorage.setItem(taskKey, JSON.stringify(mockTask));
      console.log('TaskAssignment: Saved task to localStorage with key:', taskKey);
      
      setTasks([...tasks, mockTask]);
      setMessage('Task assigned successfully!');
      setMessageType('success');
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        priority: 'medium',
        assignedTo: '',
        dueDate: ''
      });
      setShowForm(false);
    }
  };

  const deleteTask = async (taskId) => {
    if (!window.confirm('Are you sure you want to delete this task?')) {
      return;
    }

    try {
      await axios.delete(`http://localhost:3030/api/tasks/${taskId}`);
      setTasks(tasks.filter(task => task.id !== taskId));
      setMessage('Task deleted successfully!');
      setMessageType('success');
    } catch (error) {
      console.error('Failed to delete task:', error);
      setMessage('Failed to delete task. Please try again.');
      setMessageType('error');
    }
  };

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
        <h2>Loading Task Assignment...</h2>
      </div>
    );
  }

  return (
    <div style={{ padding: '2rem', backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ color: '#2c3e50', margin: 0 }}>Task Assignment</h1>
          <p style={{ color: '#7f8c8d', margin: 0 }}>Assign and manage tasks for employees</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            onClick={fetchData}
            style={{ 
              padding: '0.5rem 1rem',
              backgroundColor: '#17a2b8',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '0.9rem'
            }}
          >
            Refresh Employees
          </button>
          <button 
            onClick={() => navigate('/admin-dashboard')}
            style={{ 
              padding: '0.5rem 1rem',
              backgroundColor: '#6c757d',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '0.9rem'
            }}
          >
            Back to Dashboard
          </button>
          <button 
            onClick={() => setShowForm(!showForm)}
            style={{ 
              padding: '0.75rem 1.5rem', 
              background: '#3498db', 
              color: 'white', 
              border: 'none', 
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            {showForm ? 'Cancel' : 'Assign New Task'}
          </button>
        </div>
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

      {/* Task Assignment Form */}
      {showForm && (
        <div style={{ 
          background: 'white', 
          borderRadius: '8px', 
          padding: '2rem', 
          marginBottom: '2rem',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <h2 style={{ color: '#2c3e50', marginBottom: '1.5rem' }}>Assign New Task</h2>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#2c3e50', fontWeight: 'bold' }}>
                  Task Title *
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  placeholder="Enter task title"
                  style={{ 
                    width: '100%', 
                    padding: '0.75rem', 
                    border: '1px solid #ddd', 
                    borderRadius: '4px'
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#2c3e50', fontWeight: 'bold' }}>
                  Assign To *
                </label>
                <select
                  name="assignedTo"
                  value={formData.assignedTo}
                  onChange={handleInputChange}
                  style={{ 
                    width: '100%', 
                    padding: '0.75rem', 
                    border: '1px solid #ddd', 
                    borderRadius: '4px'
                  }}
                  required
                >
                  <option value="">Select Employee</option>
                  {employees.length === 0 ? (
                    <option value="" disabled>No registered employees available</option>
                  ) : (
                    employees.map(employee => (
                      <option key={employee.id} value={employee.id}>
                        {employee.name} - {employee.department}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#2c3e50', fontWeight: 'bold' }}>
                  Due Date *
                </label>
                <input
                  type="date"
                  name="dueDate"
                  value={formData.dueDate}
                  onChange={handleInputChange}
                  min={new Date().toISOString().split('T')[0]}
                  style={{ 
                    width: '100%', 
                    padding: '0.75rem', 
                    border: '1px solid #ddd', 
                    borderRadius: '4px'
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', color: '#2c3e50', fontWeight: 'bold' }}>
                  Priority
                </label>
                <select
                  name="priority"
                  value={formData.priority}
                  onChange={handleInputChange}
                  style={{ 
                    width: '100%', 
                    padding: '0.75rem', 
                    border: '1px solid #ddd', 
                    borderRadius: '4px'
                  }}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: '#2c3e50', fontWeight: 'bold' }}>
                Description
              </label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Enter task description"
                rows={3}
                style={{ 
                  width: '100%', 
                  padding: '0.75rem', 
                  border: '1px solid #ddd', 
                  borderRadius: '4px',
                  resize: 'vertical'
                }}
              />
            </div>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                type="submit"
                style={{ 
                  padding: '0.75rem 2rem', 
                  background: '#27ae60', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  fontWeight: 'bold'
                }}
              >
                Assign Task
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                style={{ 
                  padding: '0.75rem 2rem', 
                  background: '#6c757d', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '1rem'
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tasks List */}
      <div style={{ background: 'white', borderRadius: '8px', padding: '1.5rem', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
        <h2 style={{ color: '#2c3e50', marginBottom: '1.5rem' }}>All Tasks</h2>
        {tasks.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #ecf0f1' }}>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#7f8c8d' }}>Task</th>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#7f8c8d' }}>Assigned To</th>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#7f8c8d' }}>Priority</th>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#7f8c8d' }}>Status</th>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#7f8c8d' }}>Due Date</th>
                  <th style={{ padding: '1rem', textAlign: 'left', color: '#7f8c8d' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map(task => (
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
                          Assigned on {formatDate(task.assignedDate)}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '1rem' }}>
                      <div>
                        <div style={{ fontWeight: 'bold', color: '#2c3e50' }}>
                          {task.assignedTo?.name || 'Unassigned'}
                        </div>
                        <div style={{ fontSize: '0.875rem', color: '#7f8c8d' }}>
                          {task.assignedTo?.department || 'N/A'}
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
                      <button
                        onClick={() => deleteTask(task.id)}
                        style={{
                          padding: '0.375rem 0.75rem',
                          background: '#dc3545',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.75rem'
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <p style={{ color: '#7f8c8d', fontSize: '1.1rem', marginBottom: '1rem' }}>
              No tasks assigned yet
            </p>
            <p style={{ color: '#95a5a6', fontSize: '0.9rem', marginBottom: '1rem' }}>
              Assign tasks to registered employees to get started
            </p>
            {employees.length === 0 && (
              <p style={{ color: '#e74c3c', fontSize: '0.9rem', marginBottom: '1rem' }}>
                No registered employees available. Please register employees first.
              </p>
            )}
            <button
              onClick={() => setShowForm(true)}
              style={{
                padding: '0.75rem 1.5rem',
                background: employees.length > 0 ? '#3498db' : '#95a5a6',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: employees.length > 0 ? 'pointer' : 'not-allowed',
                opacity: employees.length > 0 ? 1 : 0.6
              }}
              disabled={employees.length === 0}
            >
              Assign First Task
            </button>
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
          <h3 style={{ color: '#7f8c8d', marginBottom: '0.5rem' }}>Pending</h3>
          <p style={{ fontSize: '2rem', fontWeight: 'bold', color: '#e74c3c', margin: 0 }}>
            {tasks.filter(t => t.status === 'pending').length}
          </p>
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

export default TaskAssignment;

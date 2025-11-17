import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';
import axios from 'axios';

const AdminTasks = () => {
  const navigate = useNavigate();
  const { isDarkMode, toggleTheme } = useTheme();
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [filter, setFilter] = useState('all'); // all, pending, in-progress, completed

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

    fetchTasks();
  }, [navigate]);

  const fetchTasks = async () => {
    try {
      // Try to fetch all tasks from API
      const response = await axios.get('http://localhost:3030/api/tasks', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setTasks(response.data || []);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
      
      // Get all tasks from localStorage (stored by TaskAssignment component)
      const getAllTasks = () => {
        const tasks = [];
        
        // Check localStorage for any tasks (stored by TaskAssignment component)
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('task_')) {
            try {
              const taskData = JSON.parse(localStorage.getItem(key));
              tasks.push({
                id: taskData.id || key.replace('task_', ''),
                title: taskData.title || 'Sample Task',
                description: taskData.description || 'No description available',
                assignedTo: typeof taskData.assignedTo === 'object' ? taskData.assignedTo.name : taskData.assignedTo || 'Employee',
                status: taskData.status || 'pending',
                priority: taskData.priority || 'medium',
                dueDate: taskData.dueDate || new Date().toISOString().split('T')[0],
                createdAt: taskData.createdAt || new Date().toISOString()
              });
            } catch (e) {
              console.error('Error parsing task:', e);
            }
          }
        }
        
        // If no tasks in localStorage, add sample tasks for admin view
        if (tasks.length === 0) {
          tasks.push(
            {
              id: 1,
              title: 'Review attendance reports',
              description: 'Review and approve monthly attendance reports for all employees',
              assignedTo: 'John Doe',
              status: 'pending',
              priority: 'high',
              dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              createdAt: new Date().toISOString()
            },
            {
              id: 2,
              title: 'Update employee schedules',
              description: 'Update work schedules for the upcoming month',
              assignedTo: 'Jane Smith',
              status: 'in-progress',
              priority: 'medium',
              dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              createdAt: new Date().toISOString()
            },
            {
              id: 3,
              title: 'Prepare monthly payroll',
              description: 'Calculate and prepare payroll for all employees',
              assignedTo: 'Admin',
              status: 'completed',
              priority: 'high',
              dueDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
            },
            {
              id: 4,
              title: 'Conduct team meeting',
              description: 'Weekly team sync meeting to discuss project progress',
              assignedTo: 'Mike Johnson',
              status: 'pending',
              priority: 'low',
              dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
              createdAt: new Date().toISOString()
            }
          );
        }
        
        return tasks;
      };
      
      const allTasks = getAllTasks();
      console.log('AdminTasks: Found tasks:', allTasks.length);
      setTasks(allTasks);
    } finally {
      setLoading(false);
    }
  };

  const filteredTasks = tasks.filter(task => {
    if (filter === 'all') return true;
    return task.status === filter;
  });

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return isDarkMode ? '#065f46' : '#d4edda';
      case 'in-progress': return isDarkMode ? '#92400e' : '#fff3cd';
      case 'pending': return isDarkMode ? '#991b1b' : '#f8d7da';
      default: return isDarkMode ? '#374151' : '#e2e3e5';
    }
  };

  const getStatusTextColor = (status) => {
    switch (status) {
      case 'completed': return isDarkMode ? '#10b981' : '#155724';
      case 'in-progress': return isDarkMode ? '#f59e0b' : '#856404';
      case 'pending': return isDarkMode ? '#ef4444' : '#721c24';
      default: return isDarkMode ? '#9ca3af' : '#383d41';
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return isDarkMode ? '#dc2626' : '#dc2626';
      case 'medium': return isDarkMode ? '#f59e0b' : '#f59e0b';
      case 'low': return isDarkMode ? '#10b981' : '#10b981';
      default: return isDarkMode ? '#6b7280' : '#6b7280';
    }
  };

  if (loading) {
    return (
      <div style={{ 
        padding: '2rem', 
        textAlign: 'center',
        background: isDarkMode 
          ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.94) 0%, rgba(30, 41, 59, 0.94) 100%), url("/admin-dashboard-new.jpg")'
          : 'linear-gradient(135deg, rgba(44, 62, 80, 0.92) 0%, rgba(52, 73, 94, 0.92) 100%), url("/admin-dashboard-new.jpg")',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        minHeight: '100vh'
      }}>
        <h2 style={{ color: isDarkMode ? '#ffffff' : '#ffffff' }}>Loading Admin Tasks...</h2>
      </div>
    );
  }

  return (
    <div style={{
      padding: '2rem',
      background: isDarkMode 
        ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.94) 0%, rgba(30, 41, 59, 0.94) 100%), url("/admin-dashboard-new.jpg")'
        : 'linear-gradient(135deg, rgba(44, 62, 80, 0.92) 0%, rgba(52, 73, 94, 0.92) 100%), url("/admin-dashboard-new.jpg")',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      minHeight: '100vh'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ color: '#ffffff', margin: 0 }}>All Tasks</h1>
          <p style={{ color: '#e2e8f0', margin: 0 }}>Manage and view all employee tasks</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button
            onClick={() => navigate('/admin-dashboard')}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: '600'
            }}
          >
            ← Back to Dashboard
          </button>
          <button
            onClick={toggleTheme}
            style={{
              padding: '0.75rem 1.5rem',
              background: isDarkMode ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'linear-gradient(135deg, #fbbf24, #f59e0b)',
              color: 'white',
              border: 'none',
              borderRadius: '50px',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: '600'
            }}
          >
            {isDarkMode ? '☀️' : '🌙'}
          </button>
        </div>
      </div>

      {message && (
        <div style={{
          padding: '1rem',
          marginBottom: '1rem',
          borderRadius: '8px',
          background: messageType === 'success' ? '#d4edda' : '#f8d7da',
          color: messageType === 'success' ? '#155724' : '#721c24',
          border: `1px solid ${messageType === 'success' ? '#c3e6cb' : '#f5c6cb'}`
        }}>
          {message}
        </div>
      )}

      <div style={{ 
        background: isDarkMode ? 'rgba(30, 41, 59, 0.95)' : 'rgba(255, 255, 255, 0.95)', 
        borderRadius: '12px', 
        padding: '1.5rem', 
        marginBottom: '2rem',
        boxShadow: isDarkMode ? '0 4px 6px rgba(0, 0, 0, 0.3)' : '0 4px 6px rgba(0,0,0,0.1)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ color: isDarkMode ? '#e2e8f0' : '#2c3e50', margin: 0 }}>
            All Tasks ({filteredTasks.length})
          </h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {['all', 'pending', 'in-progress', 'completed'].map(status => (
              <button
                key={status}
                onClick={() => setFilter(status)}
                style={{
                  padding: '0.5rem 1rem',
                  background: filter === status 
                    ? (isDarkMode ? '#4f46e5' : '#3b82f6')
                    : (isDarkMode ? '#374151' : '#e5e7eb'),
                  color: filter === status ? 'white' : (isDarkMode ? '#d1d5db' : '#374151'),
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '0.875rem'
                }}
              >
                {status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ')}
              </button>
            ))}
          </div>
        </div>

        {filteredTasks.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: isDarkMode ? '2px solid #374151' : '2px solid #ecf0f1' }}>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Task</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Assigned To</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Priority</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Due Date</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map(task => (
                  <tr key={task.id} style={{ borderBottom: isDarkMode ? '1px solid #374151' : '1px solid #ecf0f1' }}>
                    <td style={{ padding: '0.75rem' }}>
                      <div>
                        <div style={{ 
                          color: isDarkMode ? '#e2e8f0' : '#1f2937', 
                          fontWeight: '600',
                          marginBottom: '0.25rem'
                        }}>
                          {task.title}
                        </div>
                        <div style={{ 
                          color: isDarkMode ? '#9ca3af' : '#6b7280', 
                          fontSize: '0.875rem'
                        }}>
                          {task.description}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>
                      {task.assignedTo}
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '12px',
                        fontSize: '0.875rem',
                        fontWeight: '600',
                        color: 'white',
                        background: getPriorityColor(task.priority)
                      }}>
                        {task.priority?.toUpperCase()}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>
                      {new Date(task.dueDate).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '12px',
                        fontSize: '0.875rem',
                        fontWeight: '600',
                        background: getStatusColor(task.status),
                        color: getStatusTextColor(task.status)
                      }}>
                        {task.status?.charAt(0).toUpperCase() + task.status?.slice(1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <p style={{ color: isDarkMode ? '#9ca3af' : '#6b7280' }}>
              No tasks found for the selected filter.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminTasks;

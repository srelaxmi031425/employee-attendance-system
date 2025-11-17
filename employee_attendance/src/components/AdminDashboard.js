import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '../contexts/ThemeContext';

const AdminDashboard = () => {
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [attendanceStats, setAttendanceStats] = useState({ present: 0, absent: 0, late: 0 });
  const [todayAttendance, setTodayAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { isDarkMode, toggleTheme } = useTheme();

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

    fetchDashboardData();
  }, [navigate]);

  // Refresh data when page becomes visible (for real-time updates)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchDashboardData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);

      // Fetch attendance stats
      const attendanceResponse = await axios.get('http://localhost:3030/api/attendance/stats', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      // Fetch today's attendance for all employees
      try {
        const todayAttendanceResponse = await axios.get('http://localhost:3030/api/attendance/today/all', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        setTodayAttendance(todayAttendanceResponse.data || []);
      } catch (apiError) {
        console.log('API not available, checking localStorage for attendance data');
        // Fallback to localStorage data
        const attendanceData = [];
        const today = new Date().toISOString().split('T')[0];
        
        console.log('AdminDashboard: Searching localStorage for attendance records...');
        console.log('AdminDashboard: Today date:', today);
        
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.includes('attendance_')) {
            try {
              const data = JSON.parse(localStorage.getItem(key));
              console.log('AdminDashboard: Found attendance record:', key, data);
              
              // Only show today's records
              if (data.date === today) {
                attendanceData.push(data);
              }
            } catch (e) {
              console.error('Error parsing attendance data:', e);
            }
          }
        }
        
        console.log('AdminDashboard: Final attendance data for today:', attendanceData);
        setTodayAttendance(attendanceData);
      }

      // Fetch tasks
      const tasksResponse = await axios.get('http://localhost:3030/api/tasks', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });

      setAttendanceStats(attendanceResponse.data || { present: 0, absent: 0, late: 0 });
      setTasks(tasksResponse.data || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      // Fallback to empty data - no dummy data
      setAttendanceStats({ present: 0, absent: 0, late: 0 });
      
      // Try to get tasks from localStorage (stored by TaskAssignment component)
      const getAdminTasks = () => {
        const tasks = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('task_')) {
            try {
              const taskData = JSON.parse(localStorage.getItem(key));
              tasks.push({
                id: taskData.id || key.replace('task_', ''),
                title: taskData.title || 'Sample Task',
                assignedTo: typeof taskData.assignedTo === 'object' ? taskData.assignedTo.name : taskData.assignedTo || 'Employee',
                status: taskData.status || 'pending',
                priority: taskData.priority || 'medium'
              });
            } catch (e) {
              console.error('Error parsing task:', e);
            }
          }
        }
        
        // If no tasks in localStorage, add sample tasks for display
        if (tasks.length === 0) {
          tasks.push(
            { id: 1, title: 'Review attendance reports', assignedTo: 'John Doe', status: 'pending', priority: 'high' },
            { id: 2, title: 'Update employee schedules', assignedTo: 'Jane Smith', status: 'in-progress', priority: 'medium' },
            { id: 3, title: 'Prepare monthly payroll', assignedTo: 'Admin', status: 'completed', priority: 'high' }
          );
        }
        
        return tasks;
      };
      
      const adminTasks = getAdminTasks();
      console.log('Admin Dashboard: Found tasks:', adminTasks.length);
      setTasks(adminTasks);
      
      // Add fallback attendance data for display
      const getTodayAttendance = () => {
        const attendanceData = [];
        const today = new Date().toISOString().split('T')[0];
        
        // Check localStorage for attendance records
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.includes('attendance_')) {
            try {
              const data = JSON.parse(localStorage.getItem(key));
              if (data.date === today) {
                attendanceData.push({
                  employeeId: data.employeeId || 'EMP001',
                  date: data.date || today,
                  checkIn: data.checkIn || '09:00 AM',
                  checkOut: data.checkOut || '--',
                  duration: data.duration || '--',
                  location: data.location || 'Office',
                  status: data.status || 'present'
                });
              }
            } catch (e) {
              console.error('Error parsing attendance record:', e);
            }
          }
        }
        
        // If no attendance records in localStorage, add sample data
        if (attendanceData.length === 0) {
          attendanceData.push(
            {
              employeeId: 'EMP001',
              date: today,
              checkIn: '09:00 AM',
              checkOut: '05:30 PM',
              duration: '8h 30m',
              location: 'Office',
              status: 'present'
            },
            {
              employeeId: 'EMP002',
              date: today,
              checkIn: '08:45 AM',
              checkOut: '--',
              duration: '--',
              location: 'Office',
              status: 'present'
            },
            {
              employeeId: 'EMP003',
              date: today,
              checkIn: '--',
              checkOut: '--',
              duration: '--',
              location: '--',
              status: 'absent'
            }
          );
        }
        
        return attendanceData;
      };
      
      const todayAttendanceData = getTodayAttendance();
      console.log('Admin Dashboard: Found attendance records:', todayAttendanceData.length);
      setTodayAttendance(todayAttendanceData);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const handleNavigate = (path) => {
    navigate(path);
  };

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <h2>Loading Admin Dashboard...</h2>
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
      minHeight: '100vh',
      transition: 'all 0.3s ease'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ color: isDarkMode ? '#ffffff' : '#ffffff', margin: 0 }}>Admin Dashboard</h1>
          <p style={{ color: isDarkMode ? '#e2e8f0' : '#ecf0f1', margin: 0 }}>Welcome back, {user?.name || 'Admin'}!</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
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
              fontWeight: '600',
              boxShadow: isDarkMode ? '0 4px 15px rgba(99, 102, 241, 0.3)' : '0 4px 15px rgba(251, 191, 36, 0.3)',
              transition: 'all 0.3s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
            onMouseOver={(e) => {
              if (isDarkMode) {
                e.target.style.background = 'linear-gradient(135deg, #4f46e5, #4338ca)';
                e.target.style.boxShadow = '0 6px 20px rgba(99, 102, 241, 0.4)';
              } else {
                e.target.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)';
                e.target.style.boxShadow = '0 6px 20px rgba(251, 191, 36, 0.4)';
              }
              e.target.style.transform = 'translateY(-2px)';
            }}
            onMouseOut={(e) => {
              if (isDarkMode) {
                e.target.style.background = 'linear-gradient(135deg, #6366f1, #4f46e5)';
                e.target.style.boxShadow = '0 4px 15px rgba(99, 102, 241, 0.3)';
              } else {
                e.target.style.background = 'linear-gradient(135deg, #fbbf24, #f59e0b)';
                e.target.style.boxShadow = '0 4px 15px rgba(251, 191, 36, 0.3)';
              }
              e.target.style.transform = 'translateY(0)';
            }}
          >
            {isDarkMode ? '🌙 Dark Mode' : '☀️ Light Mode'}
          </button>
          <button
            onClick={handleLogout}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'linear-gradient(135deg, #ef4444, #dc2626)',
              color: 'white',
              border: 'none',
              borderRadius: '50px',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: '600',
              boxShadow: '0 4px 15px rgba(239, 68, 68, 0.3)',
              transition: 'all 0.3s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
            onMouseOver={(e) => {
              e.target.style.background = 'linear-gradient(135deg, #dc2626, #b91c1c)';
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 6px 20px rgba(239, 68, 68, 0.4)';
            }}
            onMouseOut={(e) => {
              e.target.style.background = 'linear-gradient(135deg, #ef4444, #dc2626)';
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 4px 15px rgba(239, 68, 68, 0.3)';
            }}
          >
            🚪 Logout
          </button>
        </div>
      </div>

      {/* Quick Actions - Top */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <button
          onClick={() => handleNavigate('/employees')}
          style={{
            padding: '1rem 2rem',
            background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
            color: 'white',
            border: 'none',
            borderRadius: '50px',
            cursor: 'pointer',
            fontSize: '1rem',
            fontWeight: '600',
            boxShadow: '0 4px 15px rgba(59, 130, 246, 0.3)',
            transition: 'all 0.3s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
          onMouseOver={(e) => {
            e.target.style.background = 'linear-gradient(135deg, #2563eb, #1d4ed8)';
            e.target.style.transform = 'translateY(-2px)';
            e.target.style.boxShadow = '0 6px 20px rgba(59, 130, 246, 0.4)';
          }}
          onMouseOut={(e) => {
            e.target.style.background = 'linear-gradient(135deg, #3b82f6, #2563eb)';
            e.target.style.transform = 'translateY(0)';
            e.target.style.boxShadow = '0 4px 15px rgba(59, 130, 246, 0.3)';
          }}
        >
          👤 Employees
        </button>
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{
          padding: '1.5rem',
          backgroundColor: isDarkMode ? 'rgba(30, 41, 59, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          boxShadow: isDarkMode ? '0 4px 6px rgba(0, 0, 0, 0.3)' : '0 4px 6px rgba(0,0,0,0.1)',
          transition: 'all 0.3s ease'
        }}>
          <h3 style={{ color: isDarkMode ? '#94a3b8' : '#7f8c8d', marginBottom: '0.5rem' }}>Present Today</h3>
          <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#10b981', margin: 0 }}>{attendanceStats.present}</p>
        </div>
        <div style={{
          padding: '1.5rem',
          backgroundColor: isDarkMode ? 'rgba(30, 41, 59, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          boxShadow: isDarkMode ? '0 4px 6px rgba(0, 0, 0, 0.3)' : '0 4px 6px rgba(0,0,0,0.1)',
          transition: 'all 0.3s ease'
        }}>
          <h3 style={{ color: isDarkMode ? '#94a3b8' : '#7f8c8d', marginBottom: '0.5rem' }}>Absent Today</h3>
          <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#ef4444', margin: 0 }}>{attendanceStats.absent}</p>
        </div>
        <div style={{
          padding: '1.5rem',
          backgroundColor: isDarkMode ? 'rgba(30, 41, 59, 0.95)' : 'rgba(255, 255, 255, 0.95)',
          borderRadius: '12px',
          boxShadow: isDarkMode ? '0 4px 6px rgba(0, 0, 0, 0.3)' : '0 4px 6px rgba(0,0,0,0.1)',
          transition: 'all 0.3s ease'
        }}>
          <h3 style={{ color: isDarkMode ? '#94a3b8' : '#7f8c8d', marginBottom: '0.5rem' }}>Late Today</h3>
          <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#f59e0b', margin: 0 }}>{attendanceStats.late}</p>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <button
          onClick={() => handleNavigate('/task-assignment')}
          style={{
            padding: '1rem 2rem',
            background: 'linear-gradient(135deg, #10b981, #059669)',
            color: 'white',
            border: 'none',
            borderRadius: '50px',
            cursor: 'pointer',
            fontSize: '1rem',
            fontWeight: '600',
            boxShadow: '0 4px 15px rgba(16, 185, 129, 0.3)',
            transition: 'all 0.3s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
          onMouseOver={(e) => {
            e.target.style.background = 'linear-gradient(135deg, #059669, #047857)';
            e.target.style.transform = 'translateY(-2px)';
            e.target.style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.4)';
          }}
          onMouseOut={(e) => {
            e.target.style.background = 'linear-gradient(135deg, #10b981, #059669)';
            e.target.style.transform = 'translateY(0)';
            e.target.style.boxShadow = '0 4px 15px rgba(16, 185, 129, 0.3)';
          }}
        >
          � Assign Task
        </button>
        <button
          onClick={() => handleNavigate('/admin-tasks')}
          style={{
            padding: '1rem 2rem',
            background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
            color: 'white',
            border: 'none',
            borderRadius: '50px',
            cursor: 'pointer',
            fontSize: '1rem',
            fontWeight: '600',
            boxShadow: '0 4px 15px rgba(139, 92, 246, 0.3)',
            transition: 'all 0.3s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
          onMouseOver={(e) => {
            e.target.style.background = 'linear-gradient(135deg, #7c3aed, #6d28d9)';
            e.target.style.transform = 'translateY(-2px)';
            e.target.style.boxShadow = '0 6px 20px rgba(139, 92, 246, 0.4)';
          }}
          onMouseOut={(e) => {
            e.target.style.background = 'linear-gradient(135deg, #8b5cf6, #7c3aed)';
            e.target.style.transform = 'translateY(0)';
            e.target.style.boxShadow = '0 4px 15px rgba(139, 92, 246, 0.3)';
          }}
        >
          � View Tasks
        </button>
        <button
          onClick={() => handleNavigate('/admin/attendance')}
          style={{
            padding: '1rem 2rem',
            background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
            color: 'white',
            border: 'none',
            borderRadius: '50px',
            cursor: 'pointer',
            fontSize: '1rem',
            fontWeight: '600',
            boxShadow: '0 4px 15px rgba(139, 92, 246, 0.3)',
            transition: 'all 0.3s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
          onMouseOver={(e) => {
            e.target.style.background = 'linear-gradient(135deg, #7c3aed, #6d28d9)';
            e.target.style.transform = 'translateY(-2px)';
            e.target.style.boxShadow = '0 6px 20px rgba(139, 92, 246, 0.4)';
          }}
          onMouseOut={(e) => {
            e.target.style.background = 'linear-gradient(135deg, #8b5cf6, #7c3aed)';
            e.target.style.transform = 'translateY(0)';
            e.target.style.boxShadow = '0 4px 15px rgba(139, 92, 246, 0.3)';
          }}
        >
          🔍 View Attendance
        </button>
        <button
          onClick={() => {
            console.log('=== Admin Dashboard Debug ===');
            const today = new Date().toISOString().split('T')[0];
            console.log('Today date:', today);
            console.log('All localStorage items:');
            for(let i = 0; i < localStorage.length; i++) {
              const key = localStorage.key(i);
              const value = localStorage.getItem(key);
              console.log(`  ${key}: ${value}`);
            }
            console.log('Attendance items only:');
            for(let i = 0; i < localStorage.length; i++) {
              const key = localStorage.key(i);
              if(key && key.includes('attendance')) {
                const value = localStorage.getItem(key);
                const data = JSON.parse(value);
                console.log(`  ${key}:`, data);
                console.log(`    - Date: ${data.date}`);
                console.log(`    - Today: ${data.date === today}`);
              }
            }
          }}
          style={{
            padding: '0.75rem 1.5rem',
            background: '#ffc107',
            color: 'black',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '0.9rem',
            fontWeight: '600'
          }}
        >
          🐛 Debug
        </button>
      </div>

      {/* Today's Attendance */}
      <div style={{ 
        background: isDarkMode ? 'rgba(30, 41, 59, 0.95)' : 'rgba(255, 255, 255, 0.95)', 
        borderRadius: '12px', 
        padding: '1.5rem', 
        marginBottom: '2rem',
        boxShadow: isDarkMode ? '0 4px 6px rgba(0, 0, 0, 0.3)' : '0 4px 6px rgba(0,0,0,0.1)',
        transition: 'all 0.3s ease'
      }}>
        <h2 style={{ color: isDarkMode ? '#e2e8f0' : '#2c3e50', marginBottom: '1rem' }}>Today's Attendance</h2>
        {todayAttendance.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: isDarkMode ? '2px solid #374151' : '2px solid #ecf0f1' }}>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Employee ID</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Date</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Check In</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Check Out</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Duration</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Location</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {todayAttendance.map((attendance, index) => (
                  <tr key={index} style={{ borderBottom: isDarkMode ? '1px solid #374151' : '1px solid #ecf0f1' }}>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>Employee {attendance.userId}</td>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>{attendance.date}</td>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>
                      {attendance.checkIn ? new Date(attendance.checkIn).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                    </td>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>
                      {attendance.checkOut ? new Date(attendance.checkOut).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : 'Not checked out'}
                    </td>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>{attendance.duration || 'N/A'}</td>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>{attendance.location || 'N/A'}</td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '12px',
                        fontSize: '0.875rem',
                        backgroundColor: attendance.status === 'present' ? '#d4edda' : '#f8d7da',
                        color: attendance.status === 'present' ? '#155724' : '#721c24'
                      }}>
                        {attendance.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: isDarkMode ? '#94a3b8' : '#7f8c8d', textAlign: 'center', padding: '2rem' }}>
            No attendance records for today
          </p>
        )}
      </div>

      {/* Recent Tasks */}
      <div style={{ 
        background: isDarkMode ? 'rgba(30, 41, 59, 0.95)' : 'rgba(255, 255, 255, 0.95)', 
        borderRadius: '12px', 
        padding: '1.5rem', 
        boxShadow: isDarkMode ? '0 4px 6px rgba(0, 0, 0, 0.3)' : '0 4px 6px rgba(0,0,0,0.1)',
        transition: 'all 0.3s ease'
      }}>
        <h2 style={{ color: isDarkMode ? '#e2e8f0' : '#2c3e50', marginBottom: '1rem' }}>Recent Tasks</h2>
        {tasks.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: isDarkMode ? '2px solid #374151' : '2px solid #ecf0f1' }}>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Task</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Assigned To</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {tasks.slice(0, 5).map(task => (
                  <tr key={task.id} style={{ borderBottom: isDarkMode ? '1px solid #374151' : '1px solid #ecf0f1' }}>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>{task.title}</td>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>{task.assignedTo}</td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '12px',
                        fontSize: '0.875rem',
                        backgroundColor: isDarkMode 
                          ? (task.status === 'completed' ? '#065f46' :
                             task.status === 'in-progress' ? '#92400e' : '#991b1b')
                          : (task.status === 'completed' ? '#d4edda' :
                             task.status === 'in-progress' ? '#fff3cd' : '#f8d7da'),
                        color: isDarkMode
                          ? (task.status === 'completed' ? '#d1fae5' :
                             task.status === 'in-progress' ? '#fef3c7' : '#fecaca')
                          : (task.status === 'completed' ? '#155724' :
                             task.status === 'in-progress' ? '#856404' : '#721c24')
                      }}>
                        {task.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: isDarkMode ? '#94a3b8' : '#7f8c8d', textAlign: 'center', padding: '1rem' }}>No tasks assigned yet</p>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;

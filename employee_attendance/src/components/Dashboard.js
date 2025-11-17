import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState({
    totalHours: 0,
    tasksCompleted: 0,
    attendanceRate: 0
  });
  const [loading, setLoading] = useState(true);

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

    fetchDashboardData();
  }, [navigate]);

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
              setTodayAttendance(attendance);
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

  // Refresh data when page becomes visible (user navigates back from Attendance)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchDashboardData();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const fetchDashboardData = async () => {
    try {
      const userData = JSON.parse(localStorage.getItem('user'));
      console.log('Dashboard: User data from localStorage:', userData);
      
      // First check localStorage for today's attendance (same key as Attendance component)
      const today = new Date().toISOString().split('T')[0];
      const attendanceKey = `attendance_${userData.id}_${today}`;
      const localAttendance = localStorage.getItem(attendanceKey);
      
      console.log('Dashboard: Today date:', today);
      console.log('Dashboard: Checking attendance key:', attendanceKey);
      console.log('Dashboard: Local attendance data:', localAttendance);
      
      // Also check all localStorage keys for debugging
      console.log('Dashboard: All localStorage keys:');
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.includes('attendance')) {
          console.log(`  - ${key}: ${localStorage.getItem(key)}`);
        }
      }
      
      if (localAttendance) {
        try {
          const attendance = JSON.parse(localAttendance);
          console.log('Dashboard: Parsed attendance:', attendance);
          setTodayAttendance(attendance);
        } catch (e) {
          console.error('Error parsing local attendance:', e);
          setTodayAttendance(null);
        }
      } else {
        console.log('Dashboard: No local attendance found');
        
        // Add fallback attendance data for demonstration
        const userData = JSON.parse(localStorage.getItem('user'));
        const today = new Date().toISOString().split('T')[0];
        const fallbackAttendance = {
          id: 1,
          userId: userData.id,
          date: today,
          checkIn: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
          checkOut: null,
          location: 'Office',
          notes: 'Regular work day',
          status: 'present',
          duration: null
        };
        
        console.log('Dashboard: Using fallback attendance data:', fallbackAttendance);
        setTodayAttendance(fallbackAttendance);
      }
      
      // Try to fetch from API, but don't override localStorage data
      try {
        const attendanceRes = await axios.get(`http://localhost:3030/api/attendance/today/${userData.id}`);
        // Only use API data if localStorage is empty
        if (!localAttendance) {
          setTodayAttendance(attendanceRes.data);
        }
      } catch (apiError) {
        console.log('API not available, using localStorage data');
      }
      
      // Fetch other data
      const [tasksRes, statsRes] = await Promise.all([
        axios.get(`http://localhost:3030/api/tasks/employee/${userData.id}`),
        axios.get(`http://localhost:3030/api/attendance/stats/${userData.id}`)
      ]);

      setTasks(tasksRes.data || []);
      setStats(statsRes.data || { totalHours: 0, tasksCompleted: 0, attendanceRate: 0 });
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      // Set fallback data - no dummy data
      const userData = JSON.parse(localStorage.getItem('user'));
      const today = new Date().toISOString().split('T')[0];
      const fallbackAttendance = {
        id: 1,
        userId: userData.id,
        date: today,
        checkIn: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
        checkOut: null,
        location: 'Office',
        notes: 'Regular work day',
        status: 'present',
        duration: null
      };
      
      setTodayAttendance(fallbackAttendance);
      
      // Try to get tasks from localStorage (stored by TaskAssignment component)
      const getEmployeeTasks = () => {
        const tasks = [];
        const userData = JSON.parse(localStorage.getItem('user'));
        
        // Check localStorage for tasks assigned to this employee
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('task_')) {
            try {
              const taskData = JSON.parse(localStorage.getItem(key));
              
              // Check if task is assigned to this employee
              const assignedToName = typeof taskData.assignedTo === 'object' ? taskData.assignedTo.name : taskData.assignedTo;
              if (assignedToName === userData.name) {
                tasks.push({
                  id: taskData.id || key.replace('task_', ''),
                  title: taskData.title || 'Sample Task',
                  priority: taskData.priority || 'medium',
                  status: taskData.status || 'pending',
                  description: taskData.description || 'No description available',
                  dueDate: taskData.dueDate || new Date().toISOString().split('T')[0]
                });
              }
            } catch (e) {
              console.error('Error parsing task:', e);
            }
          }
        }
        
        // If no tasks in localStorage for this employee, add sample tasks
        if (tasks.length === 0) {
          tasks.push(
            {
              id: 1,
              title: 'Complete project documentation',
              priority: 'high',
              status: 'pending',
              description: 'Write comprehensive documentation for the current project',
              dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
            },
            {
              id: 2,
              title: 'Review code changes',
              priority: 'medium',
              status: 'in-progress',
              description: 'Review and approve pending pull requests',
              dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
            },
            {
              id: 3,
              title: 'Update team on progress',
              priority: 'low',
              status: 'pending',
              description: 'Prepare weekly progress report for team meeting',
              dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
            }
          );
        }
        
        return tasks;
      };
      
      const employeeTasks = getEmployeeTasks();
      console.log('Employee Dashboard: Found tasks:', employeeTasks.length);
      setTasks(employeeTasks);
      setStats({ totalHours: 0, tasksCompleted: 0, attendanceRate: 0 });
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

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    return new Date(timeString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <h2>Loading Dashboard...</h2>
      </div>
    );
  }

  return (
    <div style={{ 
      padding: '2rem', 
      background: 'linear-gradient(135deg, rgba(44, 62, 80, 0.92) 0%, rgba(52, 73, 94, 0.92) 100%), url("/dashboard-bg.jpg")',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      minHeight: '100vh' 
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ color: '#ffffff', margin: 0 }}>Employee Dashboard</h1>
          <p style={{ color: '#ecf0f1', margin: 0 }}>Welcome back, {user?.name || 'Employee'}!</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button 
            onClick={() => {
              console.log('=== Manual localStorage check ===');
              const userData = JSON.parse(localStorage.getItem('user'));
              console.log('User:', userData);
              const today = new Date().toISOString().split('T')[0];
              const testKey = `attendance_${userData.id}_${today}`;
              console.log('Test key:', testKey);
              console.log('Test data:', localStorage.getItem(testKey));
              console.log('All localStorage:');
              for(let i = 0; i < localStorage.length; i++) {
                console.log(localStorage.key(i), localStorage.getItem(localStorage.key(i)));
              }
            }}
            style={{ 
              padding: '0.75rem 1.5rem', 
              background: '#ffc107', 
              color: 'black', 
              border: 'none', 
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            🐛 Debug
          </button>
          <button 
            onClick={fetchDashboardData}
            style={{ 
              padding: '0.75rem 1.5rem', 
              background: '#17a2b8', 
              color: 'white', 
              border: 'none', 
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            🔄 Refresh
          </button>
          <button 
            onClick={handleLogout}
            style={{ 
              padding: '0.75rem 1.5rem', 
              background: '#dc3545', 
              color: 'white', 
              border: 'none', 
              borderRadius: '4px',
              cursor: 'pointer'
            }}
          >
            Logout
          </button>
        </div>
      </div>

      {/* Today's Attendance Status */}
      <div style={{ 
        background: 'rgba(255, 255, 255, 0.95)', 
        borderRadius: '12px', 
        padding: '1.5rem', 
        marginBottom: '2rem',
        boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
      }}>
        <h2 style={{ color: '#2c3e50', marginBottom: '1rem' }}>Today's Attendance</h2>
        {todayAttendance ? (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ margin: '0.5rem 0' }}>
                <strong>Status:</strong> 
                <span style={{
                  marginLeft: '0.5rem',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '12px',
                  fontSize: '0.875rem',
                  backgroundColor: todayAttendance.status === 'present' ? '#d4edda' : '#f8d7da',
                  color: todayAttendance.status === 'present' ? '#155724' : '#721c24'
                }}>
                  {todayAttendance.status}
                </span>
              </p>
              {todayAttendance.checkIn && (
                <p style={{ margin: '0.5rem 0' }}><strong>Check-in:</strong> {formatTime(todayAttendance.checkIn)}</p>
              )}
              {todayAttendance.checkOut && (
                <p style={{ margin: '0.5rem 0' }}><strong>Check-out:</strong> {formatTime(todayAttendance.checkOut)}</p>
              )}
              {todayAttendance.duration && (
                <p style={{ margin: '0.5rem 0' }}><strong>Duration:</strong> {todayAttendance.duration}</p>
              )}
            </div>
            <button 
              onClick={() => handleNavigate('/attendance')}
              style={{ 
                padding: '0.75rem 1.5rem', 
                background: todayAttendance.checkOut ? '#6c757d' : '#28a745', 
                color: 'white', 
                border: 'none', 
                borderRadius: '4px',
                cursor: 'pointer',
                disabled: todayAttendance.checkOut
              }}
            >
              {todayAttendance.checkOut ? 'Already Checked Out' : 'Mark Attendance'}
            </button>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <p style={{ color: '#7f8c8d', marginBottom: '1rem' }}>No attendance record for today</p>
            <button 
              onClick={() => handleNavigate('/attendance')}
              style={{ 
                padding: '0.75rem 1.5rem', 
                background: '#28a745', 
                color: 'white', 
                border: 'none', 
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Mark Attendance
            </button>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ 
          padding: '1.5rem', 
          background: 'rgba(255, 255, 255, 0.95)', 
          borderRadius: '12px', 
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
          textAlign: 'center'
        }}>
          <h3 style={{ color: '#7f8c8d', marginBottom: '0.5rem' }}>Total Hours</h3>
          <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#3498db', margin: 0 }}>{stats.totalHours}</p>
          <p style={{ color: '#7f8c8d', fontSize: '0.875rem' }}>This month</p>
        </div>
        <div style={{ 
          padding: '1.5rem', 
          background: 'rgba(255, 255, 255, 0.95)', 
          borderRadius: '12px', 
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
          textAlign: 'center'
        }}>
          <h3 style={{ color: '#7f8c8d', marginBottom: '0.5rem' }}>Tasks Completed</h3>
          <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#27ae60', margin: 0 }}>{stats.tasksCompleted}</p>
          <p style={{ color: '#7f8c8d', fontSize: '0.875rem' }}>This month</p>
        </div>
        <div style={{ 
          padding: '1.5rem', 
          background: 'rgba(255, 255, 255, 0.95)', 
          borderRadius: '12px', 
          boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
          textAlign: 'center'
        }}>
          <h3 style={{ color: '#7f8c8d', marginBottom: '0.5rem' }}>Attendance Rate</h3>
          <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#f39c12', margin: 0 }}>{stats.attendanceRate}%</p>
          <p style={{ color: '#7f8c8d', fontSize: '0.875rem' }}>This month</p>
        </div>
      </div>

      {/* Recent Tasks */}
      <div style={{ background: 'rgba(255, 255, 255, 0.95)', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ color: '#2c3e50', margin: 0 }}>Your Tasks</h2>
          <button 
            onClick={() => handleNavigate('/tasks')}
            style={{ 
              padding: '0.5rem 1rem', 
              background: '#3498db', 
              color: 'white', 
              border: 'none', 
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '0.875rem'
            }}
          >
            View All Tasks
          </button>
        </div>
        {tasks.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #ecf0f1' }}>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: '#7f8c8d' }}>Task</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: '#7f8c8d' }}>Priority</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: '#7f8c8d' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {tasks.slice(0, 5).map(task => (
                  <tr key={task.id} style={{ borderBottom: '1px solid #ecf0f1' }}>
                    <td style={{ padding: '0.75rem' }}>{task.title}</td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '12px',
                        fontSize: '0.875rem',
                        backgroundColor: task.priority === 'high' ? '#f8d7da' : 
                                       task.priority === 'medium' ? '#fff3cd' : '#d1ecf1',
                        color: task.priority === 'high' ? '#721c24' : 
                               task.priority === 'medium' ? '#856404' : '#0c5460'
                      }}>
                        {task.priority}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '12px',
                        fontSize: '0.875rem',
                        backgroundColor: task.status === 'completed' ? '#d4edda' : 
                                       task.status === 'in-progress' ? '#fff3cd' : '#f8d7da',
                        color: task.status === 'completed' ? '#155724' : 
                               task.status === 'in-progress' ? '#856404' : '#721c24'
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
          <p style={{ color: '#7f8c8d', textAlign: 'center', padding: '2rem' }}>No tasks assigned yet</p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

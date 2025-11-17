import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTheme } from '../contexts/ThemeContext';

const Attendance = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState('Office');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const navigate = useNavigate();
  const { isDarkMode, toggleTheme } = useTheme();

  const locations = ['Office', 'Remote', 'Client Site', 'Field Work'];

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (!token) {
      navigate('/login');
      return;
    }

    if (userData) {
      const parsedUser = JSON.parse(userData);
      // Allow both admin and employee to access attendance
      setUser(parsedUser);
    }

    // Request notification permission for auto-checkout alerts
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    fetchTodayAttendance();
  }, [navigate]);

  // Auto-checkout functionality
  useEffect(() => {
    const checkAutoCheckout = () => {
      const userData = JSON.parse(localStorage.getItem('user'));
      if (!userData || userData.role !== 'employee') return;

      const now = new Date();
      const attendanceKey = `attendance_${userData.id}_${now.toISOString().split('T')[0]}`;
      const attendanceData = localStorage.getItem(attendanceKey);
      
      if (attendanceData) {
        try {
          const attendance = JSON.parse(attendanceData);
          if (attendance.checkIn && !attendance.checkOut) {
            const checkInTime = new Date(attendance.checkIn);
            const hoursWorked = (now - checkInTime) / (1000 * 60 * 60); // hours
            
            // Auto-checkout after 8 hours or at 6 PM cutoff
            if (hoursWorked >= 8 || now.getHours() >= 18) {
              const autoCheckoutTime = now.toISOString();
              attendance.checkOut = autoCheckoutTime;
              attendance.checkOutLocation = 'Auto-checkout';
              attendance.notes = (attendance.notes || '') + ` [Auto-checkout after ${hoursWorked.toFixed(1)} hours]`;
              
              // Calculate duration
              const duration = Math.floor((now - checkInTime) / 1000 / 60); // in minutes
              attendance.duration = `${Math.floor(duration / 60)}h ${duration % 60}m`;
              
              // Update localStorage
              localStorage.setItem(attendanceKey, JSON.stringify(attendance));
              setTodayAttendance(attendance);
              
              // Try to update backend if available
              try {
                axios.post('http://localhost:3030/api/attendance/checkout', {
                  userId: userData.id,
                  location: 'Auto-checkout',
                  notes: attendance.notes
                });
              } catch (apiError) {
                console.log('Backend not available, updated localStorage only');
              }
              
              setMessage(`Automatically checked out after ${hoursWorked.toFixed(1)} hours`);
              setMessageType('info');
              
              // Show notification to user
              if (Notification.permission === 'granted') {
                new Notification('Auto Checkout', {
                  body: `You have been automatically checked out after ${hoursWorked.toFixed(1)} hours`,
                  icon: '/favicon.ico'
                });
              }
            }
          }
        } catch (e) {
          console.error('Error with auto-checkout:', e);
        }
      }
    };

    // Check every minute during work hours
    const interval = setInterval(checkAutoCheckout, 60000); // Check every minute
    checkAutoCheckout(); // Check immediately
    
    return () => clearInterval(interval);
  }, []);

  const fetchTodayAttendance = async () => {
    try {
      setLoading(true);
      const userData = JSON.parse(localStorage.getItem('user'));
      
      // First check localStorage for today's attendance (same as Dashboard)
      const today = new Date().toISOString().split('T')[0];
      const attendanceKey = `attendance_${userData.id}_${today}`;
      const localAttendance = localStorage.getItem(attendanceKey);
      
      console.log('Attendance: Checking localStorage for existing attendance');
      console.log('Attendance: Key:', attendanceKey);
      console.log('Attendance: Found data:', localAttendance);
      
      if (localAttendance) {
        try {
          const attendance = JSON.parse(localAttendance);
          console.log('Attendance: Found existing attendance:', attendance);
          setTodayAttendance(attendance);
          setLoading(false);
          return;
        } catch (e) {
          console.error('Error parsing local attendance:', e);
        }
      }
      
      // Try API call first, fallback to mock data
      try {
        const response = await axios.get(`http://localhost:3030/api/attendance/today/${userData.id}`);
        setTodayAttendance(response.data);
      } catch (apiError) {
        console.log('API not available, using mock data');
        // Mock data for today's attendance
        const mockData = {
          id: 1,
          userId: userData.id,
          date: new Date().toISOString().split('T')[0],
          checkIn: null,
          checkOut: null,
          location: null,
          notes: null,
          status: 'absent',
          duration: null
        };
        setTodayAttendance(mockData);
      }
    } catch (error) {
      console.error('Failed to fetch today\'s attendance:', error);
      setTodayAttendance(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    try {
      const userData = JSON.parse(localStorage.getItem('user'));
      
      // Try API call first, fallback to mock functionality
      try {
        const response = await axios.post('http://localhost:3030/api/attendance/checkin', {
          userId: userData.id,
          location: selectedLocation,
          notes: notes
        });
        setTodayAttendance(response.data);
        setMessage('Successfully checked in!');
        setMessageType('success');
        setNotes('');
      } catch (apiError) {
        console.log('API not available, using mock check-in');
        // Mock check-in functionality
        const now = new Date();
        const mockAttendance = {
          id: 1,
          userId: userData.id,
          date: new Date().toISOString().split('T')[0],
          checkIn: now.toISOString(),
          checkOut: null,
          location: selectedLocation,
          notes: notes,
          status: 'present',
          duration: null
        };
        
        // Save to localStorage so Dashboard can read it
        const attendanceKey = `attendance_${userData.id}_${mockAttendance.date}`;
        console.log('Attendance: Saving to localStorage with key:', attendanceKey);
        console.log('Attendance: Data being saved:', mockAttendance);
        localStorage.setItem(attendanceKey, JSON.stringify(mockAttendance));
        
        // Verify it was saved
        const savedData = localStorage.getItem(attendanceKey);
        console.log('Attendance: Verification - saved data:', savedData);
        
        setTodayAttendance(mockAttendance);
        setMessage('Successfully checked in! (Mock Mode)');
        setMessageType('success');
        setNotes('');
      }
    } catch (error) {
      console.error('Check-in failed:', error);
      setMessage('Failed to check in. Please try again.');
      setMessageType('error');
    }
  };

  const handleCheckOut = async () => {
    try {
      const userData = JSON.parse(localStorage.getItem('user'));
      
      // Try API call first, fallback to mock functionality
      try {
        const response = await axios.post('http://localhost:3030/api/attendance/checkout', {
          userId: userData.id,
          location: selectedLocation,
          notes: notes
        });
        setTodayAttendance(response.data);
        setMessage('Successfully checked out!');
        setMessageType('success');
        setNotes('');
      } catch (apiError) {
        console.log('API not available, using mock check-out');
        // Mock check-out functionality
        const now = new Date();
        const checkInTime = new Date(todayAttendance.checkIn);
        const duration = Math.floor((now - checkInTime) / 1000 / 60); // duration in minutes
        
        const mockAttendance = {
          ...todayAttendance,
          checkOut: now.toISOString(),
          location: selectedLocation,
          notes: notes,
          duration: `${Math.floor(duration / 60)}h ${duration % 60}m`
        };
        
        // Save to localStorage so Dashboard can read it
        const attendanceKey = `attendance_${userData.id}_${mockAttendance.date}`;
        localStorage.setItem(attendanceKey, JSON.stringify(mockAttendance));
        
        setTodayAttendance(mockAttendance);
        setMessage('Successfully checked out! (Mock Mode)');
        setMessageType('success');
        setNotes('');
      }
    } catch (error) {
      console.error('Check-out failed:', error);
      setMessage('Failed to check out. Please try again.');
      setMessageType('error');
    }
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    return new Date(timeString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const calculateDuration = (checkIn, checkOut) => {
    if (!checkIn) return 'N/A';
    if (!checkOut) return 'In progress';
    
    const checkInTime = new Date(checkIn);
    const checkOutTime = new Date(checkOut);
    const duration = Math.floor((checkOutTime - checkInTime) / 1000 / 60); // duration in minutes
    
    return `${Math.floor(duration / 60)}h ${duration % 60}m`;
  };

  if (loading) {
    return (
      <div style={{ padding: '2rem', textAlign: 'center' }}>
        <h2>Loading Attendance...</h2>
      </div>
    );
  }

  return (
    <div style={{ 
      padding: '2rem', 
      backgroundColor: isDarkMode ? '#0f172a' : '#f8f9fa', 
      minHeight: '100vh',
      transition: 'all 0.3s ease'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ color: isDarkMode ? '#e2e8f0' : '#2c3e50', margin: 0 }}>Attendance</h1>
          <p style={{ color: isDarkMode ? '#94a3b8' : '#7f8c8d', margin: 0 }}>Mark your attendance for today</p>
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
            onClick={() => navigate('/dashboard')}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'linear-gradient(135deg, #6b7280, #4b5563)',
              color: 'white',
              border: 'none',
              borderRadius: '50px',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: '600',
              boxShadow: '0 4px 15px rgba(107, 114, 128, 0.3)',
              transition: 'all 0.3s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}
            onMouseOver={(e) => {
              e.target.style.background = 'linear-gradient(135deg, #4b5563, #374151)';
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 6px 20px rgba(107, 114, 128, 0.4)';
            }}
            onMouseOut={(e) => {
              e.target.style.background = 'linear-gradient(135deg, #6b7280, #4b5563)';
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = '0 4px 15px rgba(107, 114, 128, 0.3)';
            }}
          >
            🏠 Back to Dashboard
          </button>
        </div>
      </div>

      {message && (
        <div style={{
          padding: '1rem',
          marginBottom: '1rem',
          borderRadius: '4px',
          backgroundColor: messageType === 'success' 
            ? (isDarkMode ? '#065f46' : '#d4edda') 
            : (isDarkMode ? '#991b1b' : '#f8d7da'),
          color: messageType === 'success' 
            ? (isDarkMode ? '#d1fae5' : '#155724') 
            : (isDarkMode ? '#fecaca' : '#721c24'),
          border: `1px solid ${messageType === 'success' 
            ? (isDarkMode ? '#047857' : '#c3e6cb') 
            : (isDarkMode ? '#b91c1c' : '#f5c6cb')}`
        }}>
          {message}
        </div>
      )}

      {/* Admin Quick Actions - Top */}
      {user?.role === 'admin' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
          <button
            onClick={() => navigate('/attendance/history')}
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
            📊 View All Employee Attendance
          </button>
        </div>
      )}

      {/* Today's Attendance Status */}
      <div style={{
        background: isDarkMode ? '#1e293b' : 'white',
        borderRadius: '8px',
        padding: '2rem',
        boxShadow: isDarkMode ? '0 2px 4px rgba(0, 0, 0, 0.3)' : '0 2px 4px rgba(0,0,0,0.1)',
        transition: 'all 0.3s ease'
      }}>
        <h2 style={{ color: isDarkMode ? '#e2e8f0' : '#2c3e50', marginBottom: '1.5rem' }}>Today's Status</h2>
        {todayAttendance ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div style={{ textAlign: 'center', padding: '1rem', backgroundColor: isDarkMode ? '#2f3a4e' : '#f8f9fa', borderRadius: '8px' }}>
              <h4 style={{ color: isDarkMode ? '#94a3b8' : '#7f8c8d', margin: '0 0 0.5rem 0' }}>Status</h4>
              <p style={{
                margin: 0,
                fontSize: '1.25rem',
                fontWeight: 'bold',
                color: todayAttendance.status === 'present' ? '#27ae60' : '#e74c3c'
              }}>
                {todayAttendance.status}
              </p>
            </div>
            <div style={{ textAlign: 'center', padding: '1rem', backgroundColor: isDarkMode ? '#2f3a4e' : '#f8f9fa', borderRadius: '8px' }}>
              <h4 style={{ color: isDarkMode ? '#94a3b8' : '#7f8c8d', margin: '0 0 0.5rem 0' }}>Check-in Time</h4>
              <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 'bold', color: '#3498db' }}>
                {formatTime(todayAttendance.checkIn)}
              </p>
            </div>
            <div style={{ textAlign: 'center', padding: '1rem', backgroundColor: isDarkMode ? '#2f3a4e' : '#f8f9fa', borderRadius: '8px' }}>
              <h4 style={{ color: isDarkMode ? '#94a3b8' : '#7f8c8d', margin: '0 0 0.5rem 0' }}>Check-out Time</h4>
              <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 'bold', color: '#3498db' }}>
                {formatTime(todayAttendance.checkOut)}
              </p>
            </div>
            <div style={{ textAlign: 'center', padding: '1rem', backgroundColor: isDarkMode ? '#2f3a4e' : '#f8f9fa', borderRadius: '8px' }}>
              <h4 style={{ color: isDarkMode ? '#94a3b8' : '#7f8c8d', margin: '0 0 0.5rem 0' }}>Duration</h4>
              <p style={{ margin: 0, fontSize: '1.25rem', fontWeight: 'bold', color: '#f39c12' }}>
                {calculateDuration(todayAttendance.checkIn, todayAttendance.checkOut)}
              </p>
            </div>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '2rem', backgroundColor: isDarkMode ? '#2f3a4e' : '#f8f9fa', borderRadius: '8px', marginBottom: '1.5rem' }}>
            <p style={{ color: isDarkMode ? '#94a3b8' : '#7f8c8d', fontSize: '1.1rem', margin: 0 }}>No attendance record for today yet</p>
          </div>
        )}

        {/* Attendance Form */}
        {!todayAttendance?.checkOut && (
          <div style={{ backgroundColor: isDarkMode ? '#2f3a4e' : '#f8f9fa', padding: '1.5rem', borderRadius: '8px' }}>
            <h3 style={{ color: isDarkMode ? '#e2e8f0' : '#2c3e50', marginBottom: '1rem' }}>
              {todayAttendance?.checkIn ? 'Check Out' : 'Check In'}
            </h3>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: isDarkMode ? '#e2e8f0' : '#2c3e50', fontWeight: 'bold' }}>
                Location:
              </label>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                disabled={!!todayAttendance?.checkIn}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  backgroundColor: todayAttendance?.checkIn ? '#e9ecef' : (isDarkMode ? '#374151' : 'white'),
                  color: isDarkMode ? '#e2e8f0' : '#2c3e50'
                }}
              >
                {locations.map(location => (
                  <option key={location} value={location}>{location}</option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.5rem', color: isDarkMode ? '#e2e8f0' : '#2c3e50', fontWeight: 'bold' }}>
                Notes (optional):
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any notes about your attendance..."
                rows={3}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  resize: 'vertical',
                  backgroundColor: isDarkMode ? '#374151' : 'white',
                  color: isDarkMode ? '#e2e8f0' : '#2c3e50'
                }}
              />
            </div>

            <button
              onClick={todayAttendance?.checkIn ? handleCheckOut : handleCheckIn}
              style={{
                padding: '1rem 2rem',
                background: todayAttendance?.checkIn 
                  ? 'linear-gradient(135deg, #ef4444, #dc2626)' 
                  : 'linear-gradient(135deg, #10b981, #059669)',
                color: 'white',
                border: 'none',
                borderRadius: '50px',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: '600',
                boxShadow: todayAttendance?.checkIn 
                  ? '0 4px 15px rgba(239, 68, 68, 0.3)' 
                  : '0 4px 15px rgba(16, 185, 129, 0.3)',
                transition: 'all 0.3s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                width: '100%'
              }}
              onMouseOver={(e) => {
                if (todayAttendance?.checkIn) {
                  e.target.style.background = 'linear-gradient(135deg, #dc2626, #b91c1c)';
                  e.target.style.boxShadow = '0 6px 20px rgba(239, 68, 68, 0.4)';
                } else {
                  e.target.style.background = 'linear-gradient(135deg, #059669, #047857)';
                  e.target.style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.4)';
                }
                e.target.style.transform = 'translateY(-2px)';
              }}
              onMouseOut={(e) => {
                if (todayAttendance?.checkIn) {
                  e.target.style.background = 'linear-gradient(135deg, #ef4444, #dc2626)';
                  e.target.style.boxShadow = '0 4px 15px rgba(239, 68, 68, 0.3)';
                } else {
                  e.target.style.background = 'linear-gradient(135deg, #10b981, #059669)';
                  e.target.style.boxShadow = '0 4px 15px rgba(16, 185, 129, 0.3)';
                }
                e.target.style.transform = 'translateY(0)';
              }}
            >
              {todayAttendance?.checkIn ? '⏰ Check Out Now' : '✅ Check In Now'}
            </button>
          </div>
        )}
      </div>

      {/* Quick Actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
        <button
          onClick={() => navigate(user?.role === 'admin' ? '/admin-dashboard' : '/dashboard')}
          style={{
            padding: '1rem 2rem',
            background: 'linear-gradient(135deg, #6b7280, #4b5563)',
            color: 'white',
            border: 'none',
            borderRadius: '50px',
            cursor: 'pointer',
            fontSize: '1rem',
            fontWeight: '600',
            boxShadow: '0 4px 15px rgba(107, 114, 128, 0.3)',
            transition: 'all 0.3s ease',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem'
          }}
          onMouseOver={(e) => {
            e.target.style.background = 'linear-gradient(135deg, #4b5563, #374151)';
            e.target.style.transform = 'translateY(-2px)';
            e.target.style.boxShadow = '0 6px 20px rgba(107, 114, 128, 0.4)';
          }}
          onMouseOut={(e) => {
            e.target.style.background = 'linear-gradient(135deg, #6b7280, #4b5563)';
            e.target.style.transform = 'translateY(0)';
            e.target.style.boxShadow = '0 4px 15px rgba(107, 114, 128, 0.3)';
          }}
        >
          {user?.role === 'admin' ? '🏠 Admin Dashboard' : '🏠 Dashboard'}
        </button>
      </div>
    </div>
  );
};

export default Attendance;

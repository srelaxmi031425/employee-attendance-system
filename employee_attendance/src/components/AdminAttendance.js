import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useTheme } from '../contexts/ThemeContext';

const AdminAttendance = () => {
  const [user, setUser] = useState(null);
  const [attendanceRecords, setAttendanceRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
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

    fetchAttendanceRecords();
  }, [navigate]);

  const fetchAttendanceRecords = async () => {
    try {
      setLoading(true);
      
      // Try API first
      try {
        const response = await axios.get(`http://localhost:3030/api/attendance/all?date=${selectedDate}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
        });
        setAttendanceRecords(response.data || []);
      } catch (apiError) {
        console.log('API not available, using localStorage data');
        // Fallback to localStorage
        const records = [];
        console.log('AdminAttendance: Searching localStorage for date:', selectedDate);
        
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.includes('attendance_')) {
            try {
              const data = JSON.parse(localStorage.getItem(key));
              console.log('AdminAttendance: Found record:', key, data);
              
              // Filter by selected date
              if (data.date === selectedDate) {
                records.push(data);
              }
            } catch (e) {
              console.error('Error parsing attendance data:', e);
            }
          }
        }
        
        console.log('AdminAttendance: Final records:', records);
        setAttendanceRecords(records);
      }
    } catch (error) {
      console.error('Failed to fetch attendance records:', error);
      setAttendanceRecords([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (e) => {
    setSelectedDate(e.target.value);
  };

  useEffect(() => {
    fetchAttendanceRecords();
  }, [selectedDate]);

  const formatTime = (timeString) => {
    if (!timeString) return 'N/A';
    return new Date(timeString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div style={{ 
        padding: '2rem', 
        textAlign: 'center',
        backgroundColor: isDarkMode ? '#0f172a' : '#f8f9fa',
        minHeight: '100vh',
        color: isDarkMode ? '#e2e8f0' : '#1f2937'
      }}>
        <h2>Loading Attendance Records...</h2>
      </div>
    );
  }

  return (
    <div style={{
      padding: '2rem',
      backgroundColor: isDarkMode ? '#0f172a' : '#f8f9fa',
      minHeight: '100vh',
      color: isDarkMode ? '#e2e8f0' : '#1f2937'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ color: isDarkMode ? '#e2e8f0' : '#2c3e50', margin: 0 }}>Employee Attendance</h1>
          <p style={{ color: isDarkMode ? '#94a3b8' : '#7f8c8d', margin: 0 }}>View and manage employee attendance records</p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <input
            type="date"
            value={selectedDate}
            onChange={handleDateChange}
            style={{
              padding: '0.75rem',
              border: isDarkMode ? '1px solid #374151' : '1px solid #d1d5db',
              borderRadius: '8px',
              backgroundColor: isDarkMode ? '#1e293b' : 'white',
              color: isDarkMode ? '#e2e8f0' : '#1f2937'
            }}
          />
          <button
            onClick={() => navigate('/admin-dashboard')}
            style={{
              padding: '0.75rem 1.5rem',
              background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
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
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '0.9rem',
              fontWeight: '600'
            }}
          >
            {isDarkMode ? '🌙 Dark' : '☀️ Light'}
          </button>
        </div>
      </div>

      <div style={{
        background: isDarkMode ? '#1e293b' : 'white',
        borderRadius: '8px',
        padding: '1.5rem',
        boxShadow: isDarkMode ? '0 2px 4px rgba(0, 0, 0, 0.3)' : '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <h2 style={{ color: isDarkMode ? '#e2e8f0' : '#2c3e50', marginBottom: '1rem' }}>
          Attendance Records for {selectedDate}
        </h2>
        
        {attendanceRecords.length > 0 ? (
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
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Notes</th>
                  <th style={{ padding: '0.75rem', textAlign: 'left', color: isDarkMode ? '#94a3b8' : '#7f8c8d' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {attendanceRecords.map((record, index) => (
                  <tr key={index} style={{ borderBottom: isDarkMode ? '1px solid #374151' : '1px solid #ecf0f1' }}>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>Employee {record.userId}</td>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>{record.date}</td>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>
                      {record.checkIn ? formatTime(record.checkIn) : 'Not checked in'}
                    </td>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>
                      {record.checkOut ? formatTime(record.checkOut) : 'Not checked out'}
                    </td>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>
                      {record.duration || 'N/A'}
                    </td>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>
                      {record.location || 'N/A'}
                    </td>
                    <td style={{ padding: '0.75rem', color: isDarkMode ? '#e2e8f0' : '#1f2937' }}>
                      <span style={{ fontSize: '0.875rem' }}>
                        {record.notes || 'No notes'}
                      </span>
                    </td>
                    <td style={{ padding: '0.75rem' }}>
                      <span style={{
                        padding: '0.25rem 0.75rem',
                        borderRadius: '12px',
                        fontSize: '0.875rem',
                        backgroundColor: record.status === 'present' ? '#d4edda' : '#f8d7da',
                        color: record.status === 'present' ? '#155724' : '#721c24'
                      }}>
                        {record.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '3rem' }}>
            <p style={{ color: isDarkMode ? '#94a3b8' : '#7f8c8d', fontSize: '1.1rem' }}>
              No attendance records found for {selectedDate}
            </p>
            <p style={{ color: isDarkMode ? '#6b7280' : '#9ca3af', fontSize: '0.9rem', marginTop: '0.5rem' }}>
              Employees may not have checked in on this date, or the data might not be available yet.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminAttendance;

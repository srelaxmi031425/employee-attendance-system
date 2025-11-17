import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';

// Import components
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import AdminDashboard from './components/AdminDashboard';
import Attendance from './components/Attendance';
import AttendanceHistory from './components/AttendanceHistory';
import AdminAttendance from './components/AdminAttendance';
import Tasks from './components/Tasks';
import AdminTasks from './components/AdminTasks';
import TaskAssignment from './components/TaskAssignment';
import { ThemeProvider } from './contexts/ThemeContext';

function App() {
  return (
    <ThemeProvider>
      <Router>
        <div className="App">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/admin-dashboard" element={<AdminDashboard />} />
            <Route path="/admin/attendance" element={<AdminAttendance />} />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/attendance/history" element={<AttendanceHistory />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/admin-tasks" element={<AdminTasks />} />
            <Route path="/task-assignment" element={<TaskAssignment />} />
            <Route path="/" element={<Navigate to="/login" />} />
          </Routes>
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;

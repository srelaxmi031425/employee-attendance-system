import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import AdminDashboard from './components/AdminDashboard';
import Attendance from './components/Attendance';
import AttendanceHistory from './components/AttendanceHistory';
import Tasks from './components/Tasks';
import TaskHistory from './components/TaskHistory';
import TaskAssignment from './components/TaskAssignment';
import './App.css';

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
          <Route path="/admin-test" element={<AdminDashboard />} />
          <Route path="/admin/assign-task" element={<TaskAssignment />} />
          <Route path="/attendance" element={<Attendance />} />
          <Route path="/attendance/history" element={<AttendanceHistory />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/tasks/history" element={<TaskHistory />} />
          <Route path="/" element={<Navigate to="/dashboard" />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 3000;

const server = http.createServer((req, res) => {
  // Set CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Route handling
  if (req.url === '/' || req.url === '/index.html') {
    // Serve the main React app with all components
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Employee Attendance System</title>
    <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
    <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
    <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
    <script src="https://unpkg.com/axios/dist/axios.min.js"></script>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #f5f7fa; }
        .navbar { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 1rem 2rem; color: white; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .container { max-width: 1200px; margin: 2rem auto; padding: 0 2rem; }
        .card { background: white; border-radius: 12px; padding: 2rem; margin-bottom: 2rem; box-shadow: 0 4px 15px rgba(0,0,0,0.08); }
        .btn { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border: none; padding: 12px 24px; border-radius: 8px; cursor: pointer; font-weight: 600; margin: 0.5rem; }
        .btn:hover { transform: translateY(-2px); box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4); }
        .btn-secondary { background: #6b7280; }
        .form-group { margin-bottom: 1.5rem; }
        label { display: block; margin-bottom: 0.5rem; font-weight: 600; color: #374151; }
        input, textarea, select { width: 100%; padding: 12px; border: 2px solid #e5e7eb; border-radius: 8px; font-size: 16px; outline: none; }
        input:focus, textarea:focus, select:focus { border-color: #667eea; box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1); }
        textarea { resize: vertical; min-height: 100px; }
        .success { background: #10b981; color: white; padding: 1rem; border-radius: 8px; margin: 1rem 0; }
        .error { background: #ef4444; color: white; padding: 1rem; border-radius: 8px; margin: 1rem 0; }
        .nav-link { color: white; text-decoration: none; margin: 0 1rem; padding: 0.5rem; border-radius: 4px; }
        .nav-link:hover { background: rgba(255,255,255,0.1); }
        .nav-link.active { background: rgba(255,255,255,0.2); }
        .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1rem; margin: 2rem 0; }
        .stat-card { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 1.5rem; border-radius: 12px; text-align: center; }
        .stat-number { font-size: 2rem; font-weight: bold; }
        .task-item { border: 1px solid #e5e7eb; padding: 1rem; border-radius: 8px; margin-bottom: 1rem; }
        .notes-box { background: #f3f4f6; padding: 0.75rem; border-radius: 6px; margin-top: 0.5rem; }
        .priority-badge { background: #667eea; color: white; padding: 0.25rem 0.75rem; border-radius: 12px; font-size: 12px; }
        .priority-high { background: #ef4444; }
        .priority-medium { background: #f59e0b; }
        .priority-low { background: #10b981; }
        .login-container { max-width: 400px; margin: 10rem auto; }
        .attendance-btn { background: #10b981; margin: 0.5rem; }
        .attendance-btn.checked-out { background: #ef4444; }
    </style>
</head>
<body>
    <div id="root"></div>

    <script type="text/babel">
        const { useState, useEffect } = React;

        function App() {
            const [currentPage, setCurrentPage] = useState('login');
            const [isLoggedIn, setIsLoggedIn] = useState(false);
            const [user, setUser] = useState(null);
            const [token, setToken] = useState('');
            const [message, setMessage] = useState('');
            const [tasks, setTasks] = useState([]);
            const [attendance, setAttendance] = useState(null);

            // Login form state
            const [loginForm, setLoginForm] = useState({ email: '', password: '' });
            
            // Task form state
            const [taskForm, setTaskForm] = useState({
                title: '',
                description: '',
                notes: '',
                priority: 'medium',
                estimatedHours: 0
            });

            const handleLogin = (e) => {
                e.preventDefault();
                // Simulate login
                if (loginForm.email && loginForm.password) {
                    setUser({ name: 'Admin User', email: loginForm.email, role: 'admin' });
                    setToken('mock-jwt-token');
                    setIsLoggedIn(true);
                    setCurrentPage('dashboard');
                    setMessage('✅ Login successful!');
                    setTimeout(() => setMessage(''), 3000);
                } else {
                    setMessage('❌ Please enter email and password');
                }
            };

            const handleLogout = () => {
                setIsLoggedIn(false);
                setUser(null);
                setToken('');
                setCurrentPage('login');
                setLoginForm({ email: '', password: '' });
            };

            const handleTaskSubmit = (e) => {
                e.preventDefault();
                const newTask = {
                    ...taskForm,
                    id: Date.now(),
                    status: 'pending',
                    createdAt: new Date().toISOString()
                };
                setTasks([...tasks, newTask]);
                setMessage('✅ Task created with notes: "' + taskForm.notes + '"');
                setTaskForm({ title: '', description: '', notes: '', priority: 'medium', estimatedHours: 0 });
                setTimeout(() => setMessage(''), 3000);
            };

            const handleAttendance = (action) => {
                const now = new Date();
                if (action === 'checkin') {
                    setAttendance({
                        checkIn: now.toLocaleTimeString(),
                        checkOut: null,
                        duration: null,
                        location: 'Office'
                    });
                    setMessage('✅ Checked in successfully!');
                } else {
                    if (attendance && attendance.checkIn) {
                        setAttendance({
                            ...attendance,
                            checkOut: now.toLocaleTimeString(),
                            duration: '8h 30m'
                        });
                        setMessage('✅ Checked out successfully!');
                    }
                }
                setTimeout(() => setMessage(''), 3000);
            };

            const Navigation = () => (
                <nav className="navbar">
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                        <h1>🏢 Employee Attendance System</h1>
                        {isLoggedIn && (
                            <div>
                                <a href="#" className={'nav-link ' + (currentPage === 'dashboard' ? 'active' : '')} onClick={(e) => {e.preventDefault(); setCurrentPage('dashboard');}}>Dashboard</a>
                                <a href="#" className={'nav-link ' + (currentPage === 'tasks' ? 'active' : '')} onClick={(e) => {e.preventDefault(); setCurrentPage('tasks');}}>Tasks</a>
                                <a href="#" className={'nav-link ' + (currentPage === 'attendance' ? 'active' : '')} onClick={(e) => {e.preventDefault(); setCurrentPage('attendance');}}>Attendance</a>
                                <a href="#" className={'nav-link ' + (currentPage === 'history' ? 'active' : '')} onClick={(e) => {e.preventDefault(); setCurrentPage('history');}}>History</a>
                                <button className="btn btn-secondary" onClick={handleLogout}>Logout</button>
                            </div>
                        )}
                    </div>
                </nav>
            );

            const LoginPage = () => (
                <div className="login-container">
                    <div className="card">
                        <h2 style={{textAlign: 'center', marginBottom: '2rem'}}>Login</h2>
                        <form onSubmit={handleLogin}>
                            <div className="form-group">
                                <label>Email</label>
                                <input
                                    type="email"
                                    value={loginForm.email}
                                    onChange={(e) => setLoginForm({...loginForm, email: e.target.value})}
                                    placeholder="Enter your email"
                                    required
                                    autoFocus
                                />
                            </div>
                            <div className="form-group">
                                <label>Password</label>
                                <input
                                    type="password"
                                    value={loginForm.password}
                                    onChange={(e) => setLoginForm({...loginForm, password: e.target.value})}
                                    placeholder="Enter your password"
                                    required
                                />
                            </div>
                            <button type="submit" className="btn" style={{width: '100%'}}>Login</button>
                        </form>
                        <p style={{textAlign: 'center', marginTop: '1rem', color: '#6b7280'}}>
                            Demo: Use any email and password to login
                        </p>
                    </div>
                </div>
            );

            const Dashboard = () => (
                <div className="container">
                    <h2>Dashboard</h2>
                    <div className="stats-grid">
                        <div className="stat-card">
                            <div className="stat-number">{tasks.length}</div>
                            <div>Total Tasks</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-number">{attendance ? attendance.checkIn ? 'Present' : 'Absent' : 'Not Checked In'}</div>
                            <div>Today's Status</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-number">{tasks.filter(t => t.status === 'pending').length}</div>
                            <div>Pending Tasks</div>
                        </div>
                        <div className="stat-card">
                            <div className="stat-number">{attendance?.duration || '0h'}</div>
                            <div>Work Duration</div>
                        </div>
                    </div>
                    
                    <div className="card">
                        <h3>📝 Task Notes Feature</h3>
                        <p style={{color: '#6b7280'}}>The Task Notes feature allows you to add comments and additional information to tasks.</p>
                        <button className="btn" onClick={() => setCurrentPage('tasks')}>Manage Tasks with Notes</button>
                    </div>
                </div>
            );

            const TasksPage = () => (
                <div className="container">
                    <h2>Tasks Management</h2>
                    
                    <div className="card">
                        <h3>Create New Task</h3>
                        <form onSubmit={handleTaskSubmit}>
                            <div className="form-group">
                                <label>Task Title</label>
                                <input
                                    type="text"
                                    value={taskForm.title}
                                    onChange={(e) => setTaskForm({...taskForm, title: e.target.value})}
                                    placeholder="Enter task title"
                                    required
                                />
                            </div>
                            
                            <div className="form-group">
                                <label>Description</label>
                                <textarea
                                    value={taskForm.description}
                                    onChange={(e) => setTaskForm({...taskForm, description: e.target.value})}
                                    placeholder="Enter task description"
                                />
                            </div>

                            <div className="form-group">
                                <label>📝 Notes/Comments</label>
                                <textarea
                                    value={taskForm.notes}
                                    onChange={(e) => setTaskForm({...taskForm, notes: e.target.value})}
                                    placeholder="Add notes, comments, or additional information about this task..."
                                    maxLength="1000"
                                    style={{borderColor: taskForm.notes ? '#667eea' : '#e5e7eb'}}
                                />
                                <small style={{color: '#6b7280'}}>
                                    {taskForm.notes.length}/1000 characters
                                </small>
                            </div>

                            <div className="form-group">
                                <label>Priority</label>
                                <select
                                    value={taskForm.priority}
                                    onChange={(e) => setTaskForm({...taskForm, priority: e.target.value})}
                                >
                                    <option value="low">Low</option>
                                    <option value="medium">Medium</option>
                                    <option value="high">High</option>
                                </select>
                            </div>

                            <button type="submit" className="btn">Create Task with Notes</button>
                        </form>
                    </div>

                    {tasks.length > 0 && (
                        <div className="card">
                            <h3>📋 Task List</h3>
                            {tasks.map(t => (
                                <div key={t.id} className="task-item">
                                    <h4>{t.title}</h4>
                                    <p>{t.description}</p>
                                    {t.notes && (
                                        <div className="notes-box">
                                            <strong>📝 Notes:</strong> {t.notes}
                                        </div>
                                    )}
                                    <span className={'priority-badge priority-' + t.priority}>
                                        {t.priority}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            );

            const AttendancePage = () => (
                <div className="container">
                    <h2>Attendance Management</h2>
                    <div className="card">
                        <h3>Today's Attendance</h3>
                        {attendance ? (
                            <div>
                                <p><strong>Check-in:</strong> {attendance.checkIn}</p>
                                <p><strong>Check-out:</strong> {attendance.checkOut || 'Not checked out yet'}</p>
                                <p><strong>Duration:</strong> {attendance.duration || 'In progress'}</p>
                                <p><strong>Location:</strong> {attendance.location}</p>
                                {!attendance.checkOut && (
                                    <button className="btn attendance-btn checked-out" onClick={() => handleAttendance('checkout')}>
                                        Check Out
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div>
                                <p>You haven't checked in today.</p>
                                <button className="btn attendance-btn" onClick={() => handleAttendance('checkin')}>
                                    Check In
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            );

            const HistoryPage = () => (
                <div className="container">
                    <h2>History</h2>
                    <div className="card">
                        <h3>Task History</h3>
                        {tasks.length > 0 ? (
                            tasks.map(t => (
                                <div key={t.id} className="task-item">
                                    <h4>{t.title}</h4>
                                    <p>{t.description}</p>
                                    {t.notes && (
                                        <div className="notes-box">
                                            <strong>📝 Notes:</strong> {t.notes}
                                        </div>
                                    )}
                                    <p style={{color: '#6b7280', fontSize: '0.875rem'}}>
                                        Created: {new Date(t.createdAt).toLocaleString()}
                                    </p>
                                </div>
                            ))
                        ) : (
                            <p>No tasks found.</p>
                        )}
                    </div>
                </div>
            );

            return (
                <div>
                    <Navigation />
                    {message && (
                        <div style={{position: 'fixed', top: '80px', right: '20px', zIndex: 1000}}>
                            <div className={message.includes('✅') ? 'success' : 'error'} style={{padding: '1rem', borderRadius: '8px', margin: '0'}}>
                                {message}
                            </div>
                        </div>
                    )}
                    
                    {!isLoggedIn && <LoginPage />}
                    {isLoggedIn && currentPage === 'dashboard' && <Dashboard />}
                    {isLoggedIn && currentPage === 'tasks' && <TasksPage />}
                    {isLoggedIn && currentPage === 'attendance' && <AttendancePage />}
                    {isLoggedIn && currentPage === 'history' && <HistoryPage />}
                </div>
            );
        }

        ReactDOM.render(<App />, document.getElementById('root'));
    </script>
</body>
</html>
    `);
    return;
  }

  // Serve static files
  let filePath = path.join(__dirname, req.url);
  if (fs.existsSync(filePath)) {
    const ext = path.extname(filePath);
    const contentType = ext === '.html' ? 'text/html' : 'text/plain';
    
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(500);
        res.end('Error loading file');
        return;
      }
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    });
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(PORT, () => {
  console.log(`🚀 Complete Employee Attendance System running on http://localhost:${PORT}`);
  console.log(`📝 Features: Login, Dashboard, Tasks with Notes, Attendance, History`);
});

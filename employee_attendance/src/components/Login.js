import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [department, setDepartment] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    if (isLogin) {
      // Login validation
      if (!email || !password) {
        setMessage('Please fill in all fields');
        setMessageType('error');
        return;
      }

      if (password.length < 6) {
        setMessage('Password must be at least 6 characters long!');
        setMessageType('error');
        return;
      }

      try {
        console.log('Login: Attempting login for:', email);
        
        // Check if admin login
        if (email.includes('admin') && password === 'admin123') {
          localStorage.setItem('token', 'admin-token');
          localStorage.setItem('user', JSON.stringify({
            id: 1,
            name: 'Admin User',
            email: email,
            role: 'admin'
          }));
          setMessage('Login successful! Redirecting to admin dashboard...');
          setMessageType('success');
          setTimeout(() => navigate('/admin-dashboard'), 1000);
          return;
        }

        // Check for registered user in localStorage
        const storageKey = `registered_user_${email}`;
        const registeredUser = localStorage.getItem(storageKey);
        
        if (registeredUser) {
          try {
            const userData = JSON.parse(registeredUser);
            console.log('Login: Found registered user:', userData);
            
            // For demo purposes, accept any password for registered users
            // In production, you would validate against stored password
            localStorage.setItem('token', 'employee-token');
            localStorage.setItem('user', JSON.stringify(userData));
            setMessage('Login successful! Redirecting to dashboard...');
            setMessageType('success');
            setTimeout(() => navigate('/dashboard'), 1000);
            return;
          } catch (parseError) {
            console.error('Login: Error parsing user data:', parseError);
          }
        }

        // Check for default employee credentials
        if (!email.includes('admin') && password === 'employee123') {
          localStorage.setItem('token', 'employee-token');
          localStorage.setItem('user', JSON.stringify({
            id: 2,
            name: 'Employee User',
            email: email,
            role: 'employee'
          }));
          setMessage('Login successful! Redirecting to dashboard...');
          setMessageType('success');
          setTimeout(() => navigate('/dashboard'), 1000);
          return;
        }

        // If no valid credentials found
        setMessage('Invalid email or password. Please try again or register as a new employee.');
        setMessageType('error');
      } catch (error) {
        setMessage('Login failed. Please try again.');
        setMessageType('error');
      }
    } else {
      // Registration logic
      if (password !== confirmPassword) {
        setMessage('Passwords do not match!');
        setMessageType('error');
        return;
      }

      if (password.length < 6) {
        setMessage('Password must be at least 6 characters long!');
        setMessageType('error');
        return;
      }

      try {
        // Mock registration - in real app, this would call an API
        const newUserId = Date.now(); // Simple unique ID
        const userData = {
          id: newUserId,
          name: name,
          email: email,
          role: 'employee',
          department: department || 'General'
        };
        
        console.log('Login: Registering new user:', userData);
        
        // Store user data in localStorage for login
        localStorage.setItem('token', 'employee-token');
        localStorage.setItem('user', JSON.stringify(userData));
        
        // Store registered user data for TaskAssignment component to find
        const storageKey = `registered_user_${email}`;
        localStorage.setItem(storageKey, JSON.stringify(userData));
        console.log('Login: Stored user data with key:', storageKey);
        
        // Dispatch custom event to notify TaskAssignment component
        window.dispatchEvent(new Event('storage'));
        console.log('Login: Dispatched storage event');
        
        setMessage('Registration successful! Redirecting to dashboard...');
        setMessageType('success');
        setTimeout(() => navigate('/dashboard'), 1500);
      } catch (error) {
        setMessage('Registration failed. Please try again.');
        setMessageType('error');
      }
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setMessage('');
    setMessageType('');
    setEmail('');
    setPassword('');
    setName('');
    setConfirmPassword('');
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.85) 0%, rgba(118, 75, 162, 0.85) 100%), url("/background.jpg")',
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem 1rem'
    }}>
      <div style={{
        maxWidth: '450px',
        width: '100%',
        background: 'white',
        borderRadius: '20px',
        boxShadow: '0 8px 20px rgba(0,0,0,0.08), 0 0 60px rgba(0,0,0,0.05)',
        overflow: 'hidden',
        transform: 'translateY(-10px)',
        border: '1px solid rgba(255,255,255,0.2)',
        padding: '2px'
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          padding: '2rem',
          textAlign: 'center',
          color: 'white'
        }}>
          <h1 style={{
            margin: '0 0 0.5rem 0',
            fontSize: '2rem',
            fontWeight: '600'
          }}>
            {isLogin ? 'Welcome Back' : 'Join Our Team'}
          </h1>
          <p style={{
            margin: 0,
            fontSize: '1rem',
            opacity: '0.9'
          }}>
            {isLogin 
              ? 'Sign in to access your dashboard' 
              : 'Create your employee account'
            }
          </p>
        </div>

        {/* Form Container */}
        <div style={{ padding: '2.5rem', paddingTop: '2rem' }}>
          {message && (
            <div style={{
              padding: '1rem',
              marginBottom: '1.5rem',
              borderRadius: '8px',
              backgroundColor: messageType === 'success' ? '#d4edda' : '#f8d7da',
              color: messageType === 'success' ? '#155724' : '#721c24',
              border: `1px solid ${messageType === 'success' ? '#c3e6cb' : '#f5c6cb'}`,
              fontSize: '0.9rem'
            }}>
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {!isLogin && (
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  color: '#333',
                  fontWeight: '500',
                  fontSize: '0.9rem'
                }}>
                  Full Name
                </label>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '2px solid #e1e5e9',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    transition: 'border-color 0.3s',
                    boxSizing: 'border-box'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#667eea'}
                  onBlur={(e) => e.target.style.borderColor = '#e1e5e9'}
                  required
                />
              </div>
            )}

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{
                display: 'block',
                marginBottom: '0.5rem',
                color: '#333',
                fontWeight: '500',
                fontSize: '0.9rem'
              }}>
                Email Address
              </label>
              <input
                type="email"
                placeholder={isLogin ? "Enter your email" : "Enter your work email"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '2px solid #e1e5e9',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  transition: 'border-color 0.3s',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => e.target.style.borderColor = '#667eea'}
                onBlur={(e) => e.target.style.borderColor = '#e1e5e9'}
                required
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{
                display: 'block',
                marginBottom: '0.5rem',
                color: '#333',
                fontWeight: '500',
                fontSize: '0.9rem'
              }}>
                Password
              </label>
              <input
                type="password"
                placeholder={isLogin ? "Enter your password" : "Create a password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  border: '2px solid #e1e5e9',
                  borderRadius: '8px',
                  fontSize: '1rem',
                  transition: 'border-color 0.3s',
                  boxSizing: 'border-box'
                }}
                onFocus={(e) => e.target.style.borderColor = '#667eea'}
                onBlur={(e) => e.target.style.borderColor = '#e1e5e9'}
                required
              />
            </div>

            {!isLogin && (
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  color: '#333',
                  fontWeight: '500',
                  fontSize: '0.9rem'
                }}>
                  Department
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '2px solid #e1e5e9',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    transition: 'border-color 0.3s',
                    boxSizing: 'border-box'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#667eea'}
                  onBlur={(e) => e.target.style.borderColor = '#e1e5e9'}
                  required
                >
                  <option value="">Select Department</option>
                  <option value="Engineering">Engineering</option>
                  <option value="Marketing">Marketing</option>
                  <option value="Sales">Sales</option>
                  <option value="HR">HR</option>
                  <option value="Finance">Finance</option>
                  <option value="Operations">Operations</option>
                  <option value="General">General</option>
                </select>
              </div>
            )}

            {!isLogin && (
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  color: '#333',
                  fontWeight: '500',
                  fontSize: '0.9rem'
                }}>
                  Confirm Password
                </label>
                <input
                  type="password"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '2px solid #e1e5e9',
                    borderRadius: '8px',
                    fontSize: '1rem',
                    transition: 'border-color 0.3s',
                    boxSizing: 'border-box'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#667eea'}
                  onBlur={(e) => e.target.style.borderColor = '#e1e5e9'}
                  required
                />
              </div>
            )}

            <button
              type="submit"
              style={{
                width: '100%',
                padding: '1rem',
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '1rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'transform 0.2s, box-shadow 0.2s',
                marginBottom: '1rem'
              }}
              onMouseOver={(e) => {
                e.target.style.transform = 'translateY(-2px)';
                e.target.style.boxShadow = '0 8px 20px rgba(102, 126, 234, 0.4)';
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = 'none';
              }}
            >
              {isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          {/* Login Credentials Hint */}
          {isLogin && (
            <div style={{
              marginTop: '1.5rem',
              padding: '1rem',
              backgroundColor: '#f8f9fa',
              borderRadius: '8px',
              border: '1px solid #e9ecef'
            }}>
              <p style={{
                margin: '0 0 0.5rem 0',
                fontSize: '0.85rem',
                fontWeight: '600',
                color: '#495057'
              }}>
                Login Credentials:
              </p>
              <div style={{ fontSize: '0.8rem', color: '#6c757d', lineHeight: '1.4' }}>
                <p style={{ margin: '0.25rem 0' }}>
                  <strong>Admin:</strong> any email with "admin" + password "admin123"
                </p>
                <p style={{ margin: '0.25rem 0' }}>
                  <strong>Default Employee:</strong> any email + password "employee123"
                </p>
                <p style={{ margin: '0.25rem 0' }}>
                  <strong>Registered Users:</strong> use your registered email and any password
                </p>
              </div>
            </div>
          )}

          {/* Toggle between login and register */}
          <div style={{
            textAlign: 'center',
            paddingTop: '1.5rem',
            borderTop: '1px solid #e1e5e9'
          }}>
            <p style={{ color: '#666', fontSize: '0.9rem', margin: '0 0 1rem 0' }}>
              {isLogin ? "Don't have an account?" : "Already have an account?"}
            </p>
            <button
              onClick={toggleMode}
              style={{
                padding: '0.75rem 1.5rem',
                background: 'transparent',
                color: '#667eea',
                border: '2px solid #667eea',
                borderRadius: '8px',
                fontSize: '0.9rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s'
              }}
              onMouseOver={(e) => {
                e.target.style.background = '#667eea';
                e.target.style.color = 'white';
              }}
              onMouseOut={(e) => {
                e.target.style.background = 'transparent';
                e.target.style.color = '#667eea';
              }}
            >
              {isLogin ? 'Register Here' : 'Sign In'}
            </button>
          </div>

          {/* Admin login hint */}
          {isLogin && (
            <div style={{
              marginTop: '1.5rem',
              padding: '1rem',
              backgroundColor: '#f8f9fa',
              borderRadius: '8px',
              fontSize: '0.8rem',
              color: '#666',
              textAlign: 'center'
            }}>
              <p style={{ margin: 0 }}>
                💡 <strong>Admin Access:</strong> Use email containing "admin" for admin login
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;

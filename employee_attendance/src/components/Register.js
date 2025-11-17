import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: ''
  });
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post('http://localhost:3030/signup', formData);
      
      if (response.data.status === 'success') {
        setMessage('Registration successful! Please login.');
        setMessageType('success');
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      } else {
        setMessage(response.data.message || 'Registration failed');
        setMessageType('error');
      }
    } catch (error) {
      setMessage('Network error. Please try again.');
      setMessageType('error');
    }
  };

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: '100vh',
      padding: '20px',
      background: 'linear-gradient(135deg, #F5F7FA 0%, #E9ECEF 100%)'
    }}>
      <div style={{
        background: '#ffffff',
        padding: '2rem',
        borderRadius: '16px',
        boxShadow: '0 20px 40px rgba(106, 17, 203, 0.15)',
        width: '100%',
        maxWidth: '400px',
        border: '1px solid #e5e7eb'
      }}>
        <h2 style={{
          marginBottom: '1.5rem',
          color: '#1F2937',
          textAlign: 'center',
          fontSize: '1.875rem',
          fontWeight: '700'
        }}>Register</h2>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '1rem' }}>
            <label htmlFor="name" style={{
              display: 'block',
              marginBottom: '0.5rem',
              color: '#1F2937',
              fontWeight: '500'
            }}>Name</label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '1rem',
                transition: 'all 0.3s ease',
                boxSizing: 'border-box',
                background: '#ffffff',
                color: '#1F2937'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#6A11CB';
                e.target.style.boxShadow = '0 0 0 2px rgba(106, 17, 203, 0.2)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#e5e7eb';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label htmlFor="email" style={{
              display: 'block',
              marginBottom: '0.5rem',
              color: '#1F2937',
              fontWeight: '500'
            }}>Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '1rem',
                transition: 'all 0.3s ease',
                boxSizing: 'border-box',
                background: '#ffffff',
                color: '#1F2937'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#6A11CB';
                e.target.style.boxShadow = '0 0 0 2px rgba(106, 17, 203, 0.2)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#e5e7eb';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label htmlFor="phone" style={{
              display: 'block',
              marginBottom: '0.5rem',
              color: '#1F2937',
              fontWeight: '500'
            }}>Phone</label>
            <input
              type="tel"
              id="phone"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '1rem',
                transition: 'all 0.3s ease',
                boxSizing: 'border-box',
                background: '#ffffff',
                color: '#1F2937'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#6A11CB';
                e.target.style.boxShadow = '0 0 0 2px rgba(106, 17, 203, 0.2)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#e5e7eb';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <label htmlFor="password" style={{
              display: 'block',
              marginBottom: '0.5rem',
              color: '#1F2937',
              fontWeight: '500'
            }}>Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
              minLength="6"
              style={{
                width: '100%',
                padding: '0.75rem',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '1rem',
                transition: 'all 0.3s ease',
                boxSizing: 'border-box',
                background: '#ffffff',
                color: '#1F2937'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#6A11CB';
                e.target.style.boxShadow = '0 0 0 2px rgba(106, 17, 203, 0.2)';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#e5e7eb';
                e.target.style.boxShadow = 'none';
              }}
            />
          </div>
          <button 
            type="submit" 
            style={{
              width: '100%',
              padding: '0.75rem',
              background: 'linear-gradient(135deg, #43CEA2 0%, #185A9D 100%)',
              color: '#ffffff',
              border: 'none',
              borderRadius: '12px',
              fontSize: '1rem',
              fontWeight: '600',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
              boxSizing: 'border-box',
              marginTop: '1rem'
            }}
            onMouseOver={(e) => {
              e.target.style.opacity = '0.95';
              e.target.style.transform = 'translateY(-2px)';
              e.target.style.boxShadow = '0 8px 25px rgba(67, 206, 162, 0.3)';
            }}
            onMouseOut={(e) => {
              e.target.style.opacity = '1';
              e.target.style.transform = 'translateY(0)';
              e.target.style.boxShadow = 'none';
            }}
          >
            Register
          </button>
          {message && (
            <div style={{
              color: messageType === 'error' ? '#e74c3c' : '#43CEA2',
              marginTop: '0.5rem',
              fontSize: '0.9rem',
              textAlign: 'center'
            }}>
              {message}
            </div>
          )}
        </form>
        <div style={{
          textAlign: 'center',
          marginTop: '1rem',
          color: '#6b7280'
        }}>
          Already have an account? <a href="/login" style={{
            color: '#6A11CB',
            textDecoration: 'none',
            fontWeight: '500'
          }}>Login here</a>
        </div>
      </div>
    </div>
  );
};

export default Register;

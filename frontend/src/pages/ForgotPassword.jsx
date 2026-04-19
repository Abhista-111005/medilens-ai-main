import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { resetPassword, mapFirebaseError } from '../services/authService';
import GlassPanel from '../components/GlassPanel';
import Logo from '../components/Logo';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    
    try {
      await resetPassword(email);
      setMessage('Password reset email sent! Check your inbox.');
    } catch (err) {
      setError(mapFirebaseError(err.code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-logo-container">
        <Logo />
      </div>

      <GlassPanel className="login-panel">
        <h2 className="login-title">Reset Password</h2>

        {message && <p className="auth-success">{message}</p>}
        {error && <p className="auth-error">{error}</p>}

        <form onSubmit={handleReset} className="login-form">
          <div className="input-group">
            <label>Email Address</label>
            <input
              type="email"
              required
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <button type="submit" className="login-submit-btn" disabled={loading}>
            {loading ? 'Sending...' : 'Send Reset Email'}
          </button>
        </form>

        <p className="login-footer" style={{ marginTop: '20px' }}>
          <Link to="/">Back to Login</Link>
        </p>
      </GlassPanel>
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import GlassPanel from '../components/GlassPanel';
import Logo from '../components/Logo';
import { loginWithEmail, loginWithGoogle, mapFirebaseError } from '../services/authService';
import './Login.css';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await loginWithEmail(email, password);
      navigate('/home');
    } catch (err) {
      console.log(err.code, err.message);
      setError(mapFirebaseError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle();
      navigate('/home');
    } catch (err) {
      console.log(err.code, err.message);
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
        <h2 className="login-title">Login</h2>

        {error && <p className="auth-error">{error}</p>}

        <form className="login-form" onSubmit={handleLogin}>
          <div className="input-group">
            <label>Mail ID</label>
            <input
              id="login-email"
              type="email"
              placeholder="Enter Mail ID"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label>Password</label>
            <input
              id="login-password"
              type="password"
              placeholder="Enter Password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            id="login-submit-btn"
            type="submit"
            className="login-submit-btn"
            disabled={loading}
          >
            {loading ? 'Logging in…' : 'Login'}
          </button>
        </form>

        <div className="auth-divider"><span>or</span></div>

        <button
          id="google-login-btn"
          className="google-btn"
          onClick={handleGoogleLogin}
          disabled={loading}
        >
          <img
            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
            alt="Google logo"
          />
          Continue with Google
        </button>

        <p className="login-footer">
          New user? <Link to="/signup">Sign up now</Link>
        </p>
        <p className="login-footer">
          <Link to="/forgot-password">Forgot Password?</Link>
        </p>
      </GlassPanel>
    </div>
  );
}

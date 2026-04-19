import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import GlassPanel from '../components/GlassPanel';
import Logo from '../components/Logo';
import { signUpWithEmail, loginWithGoogle, mapFirebaseError, createUserDocument } from '../services/authService';
import './SignUp.css';

export default function SignUp() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    gender: '',
    dob: '',
    address: '',
    phone: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSignUp = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }

    setLoading(true);
    try {
      const user = await signUpWithEmail(formData.email, formData.password);
      await createUserDocument(user, {
        name: formData.name,
        gender: formData.gender,
        dob: formData.dob,
        address: formData.address,
        phone: formData.phone,
      });
      navigate('/home');
    } catch (err) {
      console.log(err.code, err.message);
      setError(mapFirebaseError(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    setError('');
    setLoading(true);
    try {
      const user = await loginWithGoogle();
      // Only persist basic data if it's a new Google user
      await createUserDocument(user, {
        name: user.displayName || '',
        gender: '',
        dob: '',
        address: '',
        phone: user.phoneNumber || '',
      });
      navigate('/home');
    } catch (err) {
      console.log(err.code, err.message);
      setError(mapFirebaseError(err.code));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <div className="signup-logo-container">
        <Logo />
      </div>

      <GlassPanel className="signup-panel">
        <h2 className="signup-title">Sign Up</h2>

        {error && <p className="auth-error">{error}</p>}

        <form className="signup-form" onSubmit={handleSignUp}>
          <div className="input-group">
            <label>Name</label>
            <input
              id="signup-name"
              name="name"
              type="text"
              placeholder="Enter Full Name"
              required
              value={formData.name}
              onChange={handleChange}
            />
          </div>

          <div className="signup-form-row">
            <div className="input-group signup-flex-1">
              <label>Gender</label>
              <select
                id="signup-gender"
                name="gender"
                required
                className="signup-select"
                value={formData.gender}
                onChange={handleChange}
              >
                <option value="">Select Gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="input-group signup-flex-1">
              <label>Date of Birth</label>
              <input
                id="signup-dob"
                name="dob"
                type="date"
                required
                value={formData.dob}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="input-group">
            <label>Address</label>
            <input
              id="signup-address"
              name="address"
              type="text"
              placeholder="Enter Address"
              required
              value={formData.address}
              onChange={handleChange}
            />
          </div>

          <div className="input-group">
            <label>Phone Number</label>
            <input
              id="signup-phone"
              name="phone"
              type="tel"
              placeholder="Enter Phone Number"
              required
              value={formData.phone}
              onChange={handleChange}
            />
          </div>

          <div className="input-group">
            <label>Mail (User ID)</label>
            <input
              id="signup-email"
              name="email"
              type="email"
              placeholder="Enter Mail ID"
              required
              value={formData.email}
              onChange={handleChange}
            />
          </div>

          <div className="input-group">
            <label>Create Password</label>
            <input
              id="signup-password"
              name="password"
              type="password"
              placeholder="Min. 6 characters"
              required
              value={formData.password}
              onChange={handleChange}
            />
          </div>

          <button
            id="signup-submit-btn"
            type="submit"
            className="signup-submit-btn"
            disabled={loading}
          >
            {loading ? 'Creating account…' : 'Sign Up'}
          </button>
        </form>

        <div className="auth-divider"><span>or</span></div>

        <button
          id="google-signup-btn"
          className="google-btn"
          onClick={handleGoogleSignUp}
          disabled={loading}
        >
          <img
            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
            alt="Google logo"
          />
          Continue with Google
        </button>

        <p className="signup-footer">
          Already have an account?{' '}
          <Link to="/" className="login-link">Login</Link>
        </p>
      </GlassPanel>
    </div>
  );
}

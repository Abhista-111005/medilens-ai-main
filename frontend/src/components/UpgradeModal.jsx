import React, { useState } from 'react';
import './UpgradeModal.css';

export default function UpgradeModal({ onClose, onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleUpgrade = async () => {
    setLoading(true);
    setError('');

    // Mock payment simulation for frontend demonstration
    setTimeout(() => {
      setLoading(false);
      alert('Mock payment successful. Pro Plan activated for the demo session!');
      if (onSuccess) onSuccess();
      else onClose();
    }, 1500);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="upgrade-modal" onClick={(e) => e.stopPropagation()}>
        <div className="upgrade-modal-header">
          <span className="upgrade-crown">👑</span>
          <h2>Upgrade to Pro</h2>
          <button className="modal-close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="upgrade-modal-body">
          <p className="upgrade-subtitle">Get the most out of MediLens.</p>

          <div className="upgrade-plan-card">
            <div className="plan-price">
              <span className="price-amount">₹299</span>
              <span className="price-period">/month</span>
            </div>
            <ul className="plan-features">
              <li>✅ Unlimited report uploads</li>
              <li>✅ AI-powered analysis</li>
              <li>✅ Risk triage alerts</li>
              <li>✅ Access to previous reports</li>
              <li>✅ 30-day validity</li>
            </ul>
          </div>

          {error && <p className="upgrade-error">{error}</p>}

          <button
            className="upgrade-pay-btn"
            onClick={handleUpgrade}
            disabled={loading}
          >
            {loading ? 'Processing...' : 'Pay ₹299 & Upgrade'}
          </button>

          <p className="upgrade-note">Secure payment gateway integration pending</p>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect } from 'react';
import './PricingModal.css';

export default function PricingModal({ onClose }) {
  // Close on ESC key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Close on outside click
  const handleOutsideClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="pm-overlay" onClick={handleOutsideClick}>
      <div className="pm-modal">
        <button className="pm-close-btn" onClick={onClose} aria-label="Close modal">
          &times;
        </button>
        
        <div className="pm-header">
          <span className="pm-subtitle">PRICING</span>
          <h2 className="pm-title">Simple plans for patients and providers</h2>
        </div>
        
        <div className="pm-plans-grid">
          {/* Basic Plan */}
          <div className="pm-plan-card">
            <h3 className="pm-plan-name">Basic</h3>
            <div className="pm-plan-price">Free</div>
            <p className="pm-plan-desc">Get started with essential AI insights</p>
            <ul className="pm-features">
              <li><span className="pm-check">✓</span> Upload & view medical reports</li>
              <li><span className="pm-check">✓</span> Basic AI summaries</li>
              <li><span className="pm-check">✓</span> 5 reports/month</li>
              <li><span className="pm-check">✓</span> Email support</li>
            </ul>
            <button className="pm-action-btn pm-btn-outline" onClick={onClose}>
              Start free
            </button>
          </div>

          {/* Premium Plan */}
          <div className="pm-plan-card pm-popular">
            <div className="pm-badge">Most popular</div>
            <h3 className="pm-plan-name">Premium</h3>
            <div className="pm-plan-price">$9<span className="pm-period">/month</span></div>
            <p className="pm-plan-desc">For active health management</p>
            <ul className="pm-features">
              <li><span className="pm-check">✓</span> Unlimited report storage</li>
              <li><span className="pm-check">✓</span> Advanced AI insights & tracking</li>
              <li><span className="pm-check">✓</span> Priority faster processing</li>
              <li><span className="pm-check">✓</span> Doctor-ready summaries</li>
              <li><span className="pm-check">✓</span> Priority support</li>
            </ul>
            <button className="pm-action-btn pm-btn-filled" onClick={onClose}>
              Go premium
            </button>
          </div>

          {/* Healthcare B2B Plan */}
          <div className="pm-plan-card">
            <h3 className="pm-plan-name">Healthcare B2B</h3>
            <div className="pm-plan-price">Custom</div>
            <p className="pm-plan-desc">For hospitals and diagnostic labs</p>
            <ul className="pm-features">
              <li><span className="pm-check">✓</span> AI explanations for patients</li>
              <li><span className="pm-check">✓</span> White-label integration</li>
              <li><span className="pm-check">✓</span> Dedicated account manager</li>
              <li><span className="pm-check">✓</span> Custom SLA</li>
            </ul>
            <button className="pm-action-btn pm-btn-outline" onClick={onClose}>
              Contact sales
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

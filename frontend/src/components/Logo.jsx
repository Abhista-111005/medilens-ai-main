import React from 'react';
import { Aperture } from 'lucide-react';
import './Logo.css';

export default function Logo() {
  return (
    <div className="logo-container">
      <div className="logo-icon-wrapper">
        <div className="logo-cross">
          <Aperture className="logo-aperture" size={24} />
        </div>
      </div>
      <div className="logo-text-wrapper">
        <span className="logo-title">Medilens</span>
        <span className="logo-subtitle">Precision in healthcare imaging</span>
      </div>
    </div>
  );
}

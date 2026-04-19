import React from 'react';
import './GlassPanel.css';

export default function GlassPanel({ children, className = '', style = {}, onClick }) {
  return (
    <div className={`glass-panel ${className}`} style={style} onClick={onClick}>
      {children}
    </div>
  );
}

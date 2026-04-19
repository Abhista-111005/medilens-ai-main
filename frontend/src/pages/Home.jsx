import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { User, UploadCloud } from 'lucide-react';
import GlassPanel from '../components/GlassPanel';
import PricingModal from '../components/PricingModal';
import { useAuth } from '../context/AuthContext';
import { fetchUserStats, saveReport } from '../services/reportService';
import './Home.css';

const API_URL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/analyze`
  : 'http://localhost:5001/analyze';

export default function Home() {
  const navigate = useNavigate();
  const { currentUser, userProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({ totalReports: 0, alerts: 0 });
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  // Fetch per-user stats from Firestore (not the global backend endpoint)
  useEffect(() => {
    if (!currentUser?.uid) return;

    const loadStats = async () => {
      try {
        const userStats = await fetchUserStats(currentUser.uid);
        setStats(userStats);
      } catch (err) {
        console.error('Failed to load stats:', err.message);
      }
    };

    loadStats();
  }, [currentUser]);

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await axios.post(API_URL, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const data = res?.data || {};

      // Save report to Firestore under users/{uid}/reports so it appears in history
      if (currentUser?.uid) {
        try {
          await saveReport(currentUser.uid, {
            extractedText: data.extractedText || '',
            aiAnalysis: data.aiAnalysis || '',
            triage: data.triage || null,
            fileName: file.name,
          });
        } catch (saveErr) {
          // Non-fatal — analysis still proceeds even if save fails
          console.error('Failed to save report to Firestore:', saveErr);
        }
      }

      navigate('/analysis', {
        state: {
          extractedText: data.extractedText || '',
          aiAnalysis: data.aiAnalysis || '',
          triage: data.triage || null,
          structuredData: data.structuredData || null,
        },
      });

    } catch (err) {
      const serverMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Upload failed. Please try again.';
      setError(serverMessage);
      setLoading(false);
    }
  };

  // Display the user's real name from Firestore profile, falling back to email prefix
  const displayName =
    userProfile?.name ||
    currentUser?.displayName ||
    currentUser?.email?.split('@')[0] ||
    'User';

  return (
    <div className="home-page">
      <div className="top-bar">
        <GlassPanel className="user-greeting">
          <div className="user-icon">
            <User size={20} className="text-blue" />
          </div>
          <span>Welcome {displayName}, How are you doing today</span>
        </GlassPanel>
        
        <GlassPanel className="upgrade-btn" onClick={() => setShowUpgradeModal(true)} style={{ cursor: 'pointer' }}>
          Upgrade Plan
        </GlassPanel>
      </div>

      <GlassPanel className="dashboard-content">
        <h3 className="section-subtitle">Previous Updates</h3>
        
        <div className="stats-container">
          <div className="stat-box text-green">
            <span className="stat-number">{stats.totalReports}</span>
            <span className="stat-label">Reports</span>
          </div>
          
          <div className="stat-box text-red">
            <span className="stat-number">{stats.alerts}</span>
            <span className="stat-label">Alerts</span>
          </div>
        </div>

        <div className="upload-container">
          <label htmlFor="file-upload" className={`upload-area ${loading ? 'loading' : ''}`}>
            {loading ? (
               <div className="loading-state">
                  <div className="spinner"></div>
                  <span>Analyzing your document...</span>
               </div>
            ) : (
               <>
                 <UploadCloud size={48} className="upload-icon" />
                 <h2>Upload your Document</h2>
                 <p>Pdf OR JPG</p>
               </>
            )}
          </label>
          <input 
            id="file-upload" 
            type="file" 
            accept=".jpg,.jpeg,.png,.pdf" 
            onChange={handleFileUpload} 
            disabled={loading}
          />
          {error && <div className="error-message">{error}</div>}
        </div>
      </GlassPanel>

      <div className="partners-section">
        <h3 className="section-subtitle text-center">Order from our partners</h3>
        <div className="partners-container">
          <a href="https://www.netmeds.com" target="_blank" rel="noopener noreferrer" className="partner-bubble">
            <GlassPanel className="partner-panel">
              <span className="partner-name">Netmeds</span>
              <span className="partner-desc">Order Medicines Online</span>
            </GlassPanel>
          </a>
          
          <a href="https://pharmeasy.in" target="_blank" rel="noopener noreferrer" className="partner-bubble">
            <GlassPanel className="partner-panel">
              <span className="partner-name">PharmEasy</span>
              <span className="partner-desc">Healthcare made easy</span>
            </GlassPanel>
          </a>
        </div>
      </div>

      {showUpgradeModal && <PricingModal onClose={() => setShowUpgradeModal(false)} />}
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import GlassPanel from '../components/GlassPanel';
import { useAuth } from '../context/AuthContext';
import { fetchReports } from '../services/reportService';
import './PreviousReports.css';

export default function PreviousReports() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!currentUser?.uid) {
      setLoading(false);
      return;
    }

    const loadReports = async () => {
      try {
        // Fetch ONLY this user's reports from Firestore: users/{uid}/reports
        const data = await fetchReports(currentUser.uid);
        setReports(data);
      } catch (err) {
        console.error('Failed to fetch reports:', err.code, err.message);
        setError('Could not load reports. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    loadReports();
  }, [currentUser]);

  const handleView = (report) => {
    navigate('/analysis', {
      state: {
        extractedText: report.extractedText || '',
        aiAnalysis: report.aiAnalysis || '',
        triage: {
          riskLevel: report.riskLevel,
          severityScore: report.severityScore,
          issues: report.issues,
          actions: report.actions,
        },
      },
    });
  };

  return (
    <div className="reports-page">
      <h1 className="page-title reports-title">Previous Reports</h1>

      {loading && <p className="reports-status">Loading reports...</p>}
      {error && <p className="reports-status reports-error">{error}</p>}

      {!loading && !error && reports.length === 0 && (
        <p className="reports-status">No reports found. Upload a document to get started!</p>
      )}

      <div className="reports-container">
        {reports.map((report, index) => (
          <GlassPanel key={report.id} className="report-item">
            <div className="report-info">
              <span className="report-name">
                {index + 1}. {report.fileName || 'Medical Report'}
              </span>
              <span className="report-meta">
                <span className={`report-risk risk-${(report.riskLevel || 'low').toLowerCase()}`}>
                  {report.riskLevel || 'Unknown'} Risk
                </span>
                <span className="report-date">
                  {report.createdAt ? new Date(report.createdAt).toLocaleDateString('en-IN', {
                    day: '2-digit', month: 'short', year: 'numeric'
                  }) : ''}
                </span>
              </span>
            </div>
            <button className="view-btn" onClick={() => handleView(report)}>View</button>
          </GlassPanel>
        ))}
      </div>
    </div>
  );
}

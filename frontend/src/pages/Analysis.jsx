import React, { useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Download, AlertTriangle, CheckCircle, AlertCircle, Pill, Loader2, Globe } from 'lucide-react';
import axios from 'axios';
import GlassPanel from '../components/GlassPanel';
import DoctorConsultation from '../components/DoctorConsultation';
import './Analysis.css';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001';

// Language options for the selector
const LANGUAGES = [
  { code: 'EN', label: 'EN', full: 'English' },
  { code: 'HI', label: 'HI', full: 'Hindi' },
  { code: 'TA', label: 'TA', full: 'Tamil' },
];

function RiskBadge({ level }) {
  const config = {
    LOW:      { color: 'risk-low',      icon: <CheckCircle  size={18} />, label: 'LOW RISK'      },
    MEDIUM:   { color: 'risk-medium',   icon: <AlertCircle  size={18} />, label: 'MEDIUM RISK'   },
    HIGH:     { color: 'risk-high',     icon: <AlertTriangle size={18} />, label: 'HIGH RISK'     },
    CRITICAL: { color: 'risk-critical', icon: <AlertTriangle size={18} />, label: 'CRITICAL RISK' },
  };
  const { color, icon, label } = config[level?.toUpperCase()] || config.LOW;
  return (
    <span className={`risk-badge ${color}`}>
      {icon}
      {label}
    </span>
  );
}

const stripEmojis = (str) => {
  if (!str) return '';
  return str
    .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu, '')
    .replace(/🧠|⚠️|🧾|⚕️|💊|🩺/g, '')
    .trim();
};

const parseAiAnalysis = (text) => {
  if (!text) return { summary: '', alerts: '', suggestions: '', medicines: '' };

  const hasOldFormat = text.includes('🧠') || text.includes('⚠️') || text.includes('🧾');

  if (hasOldFormat) {
    const oldSummary = text.match(/🧠\s*Simple Summary:([\s\S]*?)(?:⚠️\s*Abnormal Findings:|🧾\s*Explanation:|$)/);
    const oldAlerts = text.match(/⚠️\s*Abnormal Findings:([\s\S]*?)(?:🧾\s*Explanation:|$)/);
    const oldSuggestions = text.match(/🧾\s*Explanation:([\s\S]*?)$/);

    return {
      summary: stripEmojis(oldSummary ? oldSummary[1] : ''),
      alerts: stripEmojis(oldAlerts ? oldAlerts[1] : ''),
      suggestions: stripEmojis(oldSuggestions ? oldSuggestions[1] : ''),
      medicines: '',
    };
  }

  // New clean format
  const summaryMatch = text.match(/Summary:([\s\S]*?)(?:Abnormal Findings:|Explanation:|Suggested Medicines:|$)/i);
  const alertsMatch = text.match(/Abnormal Findings:([\s\S]*?)(?:Explanation:|Suggested Medicines:|$)/i);
  const suggestionsMatch = text.match(/Explanation:([\s\S]*?)(?:Suggested Medicines:|$)/i);
  const medicinesMatch = text.match(/Suggested Medicines:([\s\S]*?)$/i);

  if (summaryMatch || alertsMatch || suggestionsMatch || medicinesMatch) {
    return {
      summary: summaryMatch ? summaryMatch[1].trim() : '',
      alerts: alertsMatch ? alertsMatch[1].trim() : '',
      suggestions: suggestionsMatch ? suggestionsMatch[1].trim() : '',
      medicines: medicinesMatch ? medicinesMatch[1].trim() : '',
    };
  }

  // Fallback — show everything as summary
  return { summary: stripEmojis(text), alerts: '', suggestions: '', medicines: '' };
};

export default function Analysis() {
  const location = useLocation();
  const { extractedText, aiAnalysis, triage, structuredData } = location.state || {};
  const [downloading, setDownloading] = useState(false);

  // ── Translation state ──────────────────────────────────────
  const [language, setLanguage] = useState('EN');
  const [translatedText, setTranslatedText] = useState('');
  const [translating, setTranslating] = useState(false);
  const [translationError, setTranslationError] = useState('');
  // Triage translation (issues + actions arrays)
  const [translatedTriage, setTranslatedTriage] = useState(null);
  // useRef caches: reads always synchronous
  const translationCache = useRef({});
  const triageCache = useRef({});

  // What text/triage to display — translated when non-EN, else original English
  const displayText = language === 'EN' ? aiAnalysis : (translatedText || aiAnalysis);
  const parsedAnalysis = parseAiAnalysis(displayText);
  const activeTriage = (language !== 'EN' && translatedTriage) ? translatedTriage : triage;

  /**
   * Switch display language.
   * EN → instant reset; HI/TA → check ref cache first, else call /translate API.
   *
   * NOTE: plain async function (not useCallback) — avoids stale closure on
   * language/translating/cache values when React batches state updates.
   */
  const handleLanguageChange = async (lang) => {
    console.log('[Translation] Button clicked:', lang, '| current:', language, '| translating:', translating);

    if (translating) return;
    if (lang === language) return;

    setTranslationError('');

    // Switching back to English is instant
    if (lang === 'EN') {
      setLanguage('EN');
      setTranslatedText('');
      setTranslatedTriage(null);
      return;
    }

    // Use ref caches — synchronous read, always fresh
    if (translationCache.current[lang]) {
      console.log('[Translation] Cache hit for:', lang);
      setTranslatedText(translationCache.current[lang]);
      setTranslatedTriage(triageCache.current[lang] || null);
      setLanguage(lang);
      return;
    }

    if (!aiAnalysis) {
      console.warn('[Translation] No aiAnalysis text.');
      return;
    }

    const langFull = LANGUAGES.find((l) => l.code === lang)?.full || lang;
    console.log('[Translation] Calling POST /translate for:', langFull);

    setTranslating(true);
    try {
      // Build triage text for parallel translation (issues + actions as a list)
      const hasTriage = triage && (
        (triage.issues && triage.issues.length > 0) ||
        (triage.actions && triage.actions.length > 0)
      );
      const triageText = hasTriage
        ? `ISSUES:\n${(triage.issues || []).map(i => `- ${i}`).join('\n')}\nACTIONS:\n${(triage.actions || []).map(a => `- ${a}`).join('\n')}`
        : null;

      // Fire both translations in parallel
      const [mainRes, triageRes] = await Promise.all([
        axios.post(`${API_BASE}/translate`, { text: aiAnalysis, language: langFull }),
        triageText
          ? axios.post(`${API_BASE}/translate`, { text: triageText, language: langFull })
          : Promise.resolve(null),
      ]);

      // — Main analysis result
      console.log('[Translation] Main response:', mainRes.status);
      const result = mainRes.data?.translatedText || '';
      translationCache.current[lang] = result;
      setTranslatedText(result);

      // — Triage result: parse translated issues/actions back out
      if (triageRes) {
        const trText = triageRes.data?.translatedText || '';
        console.log('[Translation] Triage response:', triageRes.status);

        // ISSUES: and ACTIONS: markers are kept in English by the backend prompt
        const issuesPart = trText.match(/ISSUES:\n([\s\S]*?)(?:\nACTIONS:|$)/);
        const actionsPart = trText.match(/ACTIONS:\n([\s\S]*?)$/);

        const parseLines = (block) =>
          (block ? block[1] : '')
            .split('\n')
            .map(l => l.replace(/^-\s*/, '').trim())
            .filter(Boolean);

        const transIssues = parseLines(issuesPart);
        const transActions = parseLines(actionsPart);

        const newTriage = {
          ...triage,
          issues: transIssues.length > 0 ? transIssues : triage?.issues || [],
          actions: transActions.length > 0 ? transActions : triage?.actions || [],
        };
        triageCache.current[lang] = newTriage;
        setTranslatedTriage(newTriage);
      }

      setLanguage(lang);
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Unknown error';
      console.error('[Translation] FAILED:', msg, err?.response?.status);
      setTranslationError(`Translation failed: ${msg}`);
    } finally {
      setTranslating(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (downloading) return;
    setDownloading(true);

    try {
      const response = await axios.post(
        `${API_BASE}/generate-pdf`,
        {
          extractedText: extractedText || '',
          aiAnalysis: aiAnalysis || '',
          triage: triage || null,
          fileName: 'MediLens_Report',
        },
        { responseType: 'blob' }
      );

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'MediLens_Analysis_Report.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('PDF download failed:', err);
      alert('Failed to generate PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="analysis-page">
      <div className="page-header">
        <h1 className="page-title">Analysis</h1>

        <div className="header-actions" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <button className="download-btn" onClick={handleDownloadPdf} disabled={downloading}>
            {downloading ? <Loader2 size={16} className="spin-icon" /> : <Download size={16} />}
            <span>{downloading ? 'Generating...' : 'Download PDF'}</span>
          </button>

          {triage && (
            <div className={`risk-indicator risk-indicator-${(triage.riskLevel || 'low').toLowerCase()}`}>
              <div className="risk-indicator-icon">
                {triage.riskLevel?.toUpperCase() === 'LOW'      && <CheckCircle  size={28} />}
                {triage.riskLevel?.toUpperCase() === 'MEDIUM'   && <AlertCircle  size={28} />}
                {triage.riskLevel?.toUpperCase() === 'HIGH'     && <AlertTriangle size={28} />}
                {triage.riskLevel?.toUpperCase() === 'CRITICAL' && <AlertTriangle size={28} />}
              </div>
              <div className="risk-indicator-body">
                <span className="risk-indicator-label">Risk Level</span>
                <span className="risk-indicator-level">{triage.riskLevel || 'LOW'}</span>
                <span className="risk-indicator-score">Severity: {triage.severityScore}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="analysis-grid">
        {/* Structured Data (Left Column) */}
        <GlassPanel className="analysis-card">
          <div className="card-header">
            <h3>Report Data</h3>
          </div>
          <div className="card-body" style={{ overflowY: 'auto' }}>
            {structuredData ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {structuredData.patient && Object.keys(structuredData.patient).length > 0 && (
                  <div>
                    <h4 style={{ color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Patient Details</h4>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '0.95rem' }}>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Name:</span> <strong>{structuredData.patient.name || 'N/A'}</strong></div>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Age:</span> <strong>{structuredData.patient.age || 'N/A'}</strong></div>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Gender:</span> <strong>{structuredData.patient.gender || 'N/A'}</strong></div>
                    </div>
                  </div>
                )}

                {structuredData.doctor && Object.keys(structuredData.doctor).length > 0 && (
                  <div>
                    <h4 style={{ color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Doctor / Hospital</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.95rem' }}>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Dr:</span> <strong>{structuredData.doctor.name || 'N/A'}</strong></div>
                      <div><span style={{ color: 'var(--text-secondary)' }}>Hospital:</span> <strong>{structuredData.doctor.hospital || 'N/A'}</strong></div>
                    </div>
                  </div>
                )}

                {structuredData.tests && structuredData.tests.length > 0 && (
                  <div>
                    <h4 style={{ color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Test Results</h4>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left', color: 'var(--text-secondary)' }}>
                          <th style={{ padding: '8px 0', fontWeight: '500' }}>Test Name</th>
                          <th style={{ padding: '8px 0', fontWeight: '500' }}>Value</th>
                          <th style={{ padding: '8px 0', fontWeight: '500' }}>Unit</th>
                          <th style={{ padding: '8px 0', fontWeight: '500' }}>Normal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {structuredData.tests.map((test, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid var(--border-color)' }}>
                            <td style={{ padding: '10px 0', fontWeight: '500' }}>{test.name}</td>
                            <td style={{ padding: '10px 0', fontWeight: '600' }}>{test.value}</td>
                            <td style={{ padding: '10px 0', color: 'var(--text-secondary)' }}>{test.unit}</td>
                            <td style={{ padding: '10px 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>{test.normalRange}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {structuredData.remarks && (
                  <div>
                    <h4 style={{ color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Remarks</h4>
                    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: '1.5' }}>{structuredData.remarks}</p>
                  </div>
                )}
              </div>
            ) : (
              <div className="placeholder-text">
                <p>Structured data not available.</p>
                <br/>
                <h4 style={{ color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '0.85rem', textTransform: 'uppercase' }}>Raw Text Fallback:</h4>
                <pre className="content-pre">{extractedText || 'No text extracted.'}</pre>
              </div>
            )}
          </div>
        </GlassPanel>

        {/* AI Analysis */}
        <GlassPanel className="analysis-card center-card">
          <div className="card-header">
            <h3>Analysis</h3>

            {/* ── Language Selector ── */}
            <div className="lang-selector">
              <Globe size={14} className="lang-icon" />
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  className={`lang-btn ${language === lang.code ? 'lang-btn--active' : ''}`}
                  onClick={() => handleLanguageChange(lang.code)}
                  disabled={translating}
                  title={lang.full}
                >
                  {lang.label}
                </button>
              ))}
              {translating && <Loader2 size={14} className="spin-icon lang-spinner" />}
            </div>
          </div>

          <div className="card-body ai-analysis-body">
            {translationError && (
              <div style={{ color: '#f87171', fontSize: '0.85rem', padding: '8px 0', marginBottom: '8px' }}>
                ⚠️ {translationError}
              </div>
            )}
            {translating ? (
              <div className="translating-state">
                <Loader2 size={20} className="spin-icon" />
                <span>Translating...</span>
              </div>
            ) : (
              <>
                {parsedAnalysis.summary && (
                   <div className="analysis-section-block">
                     <div className="section-pill">
                       Summary
                     </div>
                     <pre className="content-pre">{parsedAnalysis.summary}</pre>
                   </div>
                )}

                {parsedAnalysis.alerts && (
                   <div className="analysis-section-block">
                     <div className="section-pill pill-red">
                       Abnormal Findings
                     </div>
                     <pre className="content-pre">{parsedAnalysis.alerts}</pre>
                   </div>
                )}

                {parsedAnalysis.suggestions && (
                   <div className="analysis-section-block">
                     <div className="section-pill">
                       Explanation
                     </div>
                     <pre className="content-pre">{parsedAnalysis.suggestions}</pre>
                   </div>
                )}

                {!parsedAnalysis.summary && !parsedAnalysis.alerts && !parsedAnalysis.suggestions && (
                   <pre className="content-pre">{displayText || 'No analysis available.'}</pre>
                )}
              </>
            )}
          </div>
        </GlassPanel>

        {/* Right Column: Triage + Medicines */}
        <div className="right-column">
          {/* Triage Details */}
          <GlassPanel className="analysis-card half-card">
            <div className="card-header">
              <h3>Triage Details</h3>
              <span className="subtitle">Issues &amp; Actions</span>
            </div>
            <div className="card-body compact-body">
              {activeTriage ? (
                <>
                  <div className="triage-section compact-section">
                    <h4 className="triage-section-title">
                      <AlertCircle size={15} /> Detected Issues
                    </h4>
                    {activeTriage.issues && activeTriage.issues.length > 0 ? (
                      <ul className="triage-list compact-list">
                        {activeTriage.issues.map((issue, i) => (
                          <li key={i} className="triage-issue-item compact-item">{issue}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="triage-empty">No specific issues detected.</p>
                    )}
                  </div>

                  <div className="triage-section compact-section">
                    <h4 className="triage-section-title">
                      <CheckCircle size={15} /> Recommended Actions
                    </h4>
                    {activeTriage.actions && activeTriage.actions.length > 0 ? (
                      <ul className="triage-list compact-list">
                        {activeTriage.actions.map((action, i) => (
                          <li key={i} className="triage-action-item compact-item">{action}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="triage-empty">No specific actions recommended.</p>
                    )}
                  </div>
                </>
              ) : (
                <div className="placeholder-text">Triage data not available.</div>
              )}
            </div>
          </GlassPanel>

          {/* Suggested Medicines */}
          <GlassPanel className="analysis-card half-card">
            <div className="card-header">
              <h3>Medicines Prescribed</h3>
              <span className="subtitle">With Dosage</span>
            </div>
            <div className="card-body">
               {parsedAnalysis.medicines ? (
                  <div className="medicines-box">
                     <Pill size={18} className="medicine-icon"/>
                     <pre className="content-pre">{parsedAnalysis.medicines}</pre>
                  </div>
               ) : (
                  <div className="placeholder-text">No medicines suggested in this report.</div>
               )}
            </div>
          </GlassPanel>

          {/* Doctor Consultation */}
          <DoctorConsultation triage={activeTriage} />
        </div>
      </div>
    </div>
  );
}

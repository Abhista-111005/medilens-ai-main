import { useMemo, useState } from 'react'
import axios from 'axios'
import './UploadReport.css'

const API_URL = 'http://localhost:5001/analyze'

export default function UploadReport() {
  const [selectedFile, setSelectedFile] = useState(null)
  const [extractedText, setExtractedText] = useState('')
  const [aiAnalysis, setAiAnalysis] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const selectedFileName = useMemo(() => {
    if (!selectedFile) return ''
    return selectedFile.name || 'Selected file'
  }, [selectedFile])

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null
    setSelectedFile(file)
    setError('')
    setExtractedText('')
    setAiAnalysis('')
  }

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a file first.')
      return
    }

    setLoading(true)
    setError('')

    try {
      const formData = new FormData()
      formData.append('file', selectedFile)

      const res = await axios.post(API_URL, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })

      const data = res?.data || {}
      setExtractedText(data.extractedText ?? '')
      setAiAnalysis(data.aiAnalysis ?? '')
    } catch (err) {
      const serverMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Upload failed. Please try again.'

      setError(serverMessage)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="ml-page">
      <div className="ml-card">
        <h1 className="ml-title">MediLens AI - Medical Report Analyzer</h1>

        <div className="ml-form">
          <label className="ml-label" htmlFor="reportFile">
            Upload a report (JPG, PNG, or PDF)
          </label>

          <input
            id="reportFile"
            className="ml-file"
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            onChange={handleFileChange}
            disabled={loading}
          />

          {selectedFile ? (
            <div className="ml-filename" title={selectedFileName}>
              Selected: <span>{selectedFileName}</span>
            </div>
          ) : null}

          <button
            className="ml-button"
            onClick={handleUpload}
            disabled={loading}
            type="button"
          >
            {loading ? 'Uploading...' : 'Upload'}
          </button>

          {loading ? <div className="ml-loading">Analyzing your report…</div> : null}
          {error ? <div className="ml-error">{error}</div> : null}
        </div>
      </div>

      {(extractedText || aiAnalysis) && (
        <div className="ml-results">
          <div className="ml-resultCard">
            <h2 className="ml-sectionTitle">Extracted Text</h2>
            <pre className="ml-pre">{extractedText || 'No extracted text found.'}</pre>
          </div>

          <div className="ml-resultCard">
            <h2 className="ml-sectionTitle">AI Analysis</h2>
            <pre className="ml-pre">{aiAnalysis || 'No AI analysis found.'}</pre>
          </div>
        </div>
      )}
    </div>
  )
}


import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import ThreeBackground from './components/ThreeBackground';
import Sidebar from './components/Sidebar';
import AssistantModal from './components/AssistantModal';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import ForgotPassword from './pages/ForgotPassword';
import Home from './pages/Home';
import Analysis from './pages/Analysis';
import PreviousReports from './pages/PreviousReports';
import './App.css';

function AppLayout({ children, setModalType }) {
  const location = useLocation();
  const isPublic = ['/', '/login', '/signup', '/forgot-password'].includes(location.pathname);

  return (
    <div className="app-layout">
      {!isPublic && <Sidebar />}
      <main className="main-content">
        {children}

        {!isPublic && (
          <div className="floating-assist-buttons">
            <button className="assist-btn ai" onClick={() => setModalType('ai')}>
              AI Assist
            </button>
            <button className="assist-btn voice" onClick={() => setModalType('voice')}>
              Voice Assist
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default function App() {
  const [modalType, setModalType] = useState(null);

  return (
    <BrowserRouter>
      <ThreeBackground />
      <AppLayout setModalType={setModalType}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/signup" element={<SignUp />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Protected routes — redirect to "/" if not authenticated */}
          <Route path="/home" element={
            <ProtectedRoute><Home setModalType={setModalType} /></ProtectedRoute>
          } />
          <Route path="/analysis" element={
            <ProtectedRoute><Analysis /></ProtectedRoute>
          } />
          <Route path="/reports" element={
            <ProtectedRoute><PreviousReports /></ProtectedRoute>
          } />
        </Routes>
      </AppLayout>

      {modalType && (
        <AssistantModal type={modalType} onClose={() => setModalType(null)} />
      )}
    </BrowserRouter>
  );
}


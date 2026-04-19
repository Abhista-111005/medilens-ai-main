import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import * as Video from 'twilio-video';
import { Video as VideoIcon, User, Mail, AlertTriangle, PhoneCall, Loader2, X } from 'lucide-react';
import './DoctorConsultation.css';
import GlassPanel from './GlassPanel';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5001';

export default function DoctorConsultation({ triage }) {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Video Call State
  const [inCall, setInCall] = useState(false);
  const [room, setRoom] = useState(null);
  const [connecting, setConnecting] = useState(false);
  
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  // If no triage or risk is LOW, don't show the component
  if (!triage || !triage.riskLevel || triage.riskLevel.toUpperCase() === 'LOW') {
    return null;
  }

  const riskLevel = triage.riskLevel.toUpperCase();
  const isUrgent = riskLevel === 'HIGH' || riskLevel === 'CRITICAL';

  useEffect(() => {
    const fetchDoctors = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await axios.post(`${API_BASE}/doctors`, {
          issues: triage.issues || [],
          riskLevel: riskLevel
        });
        setDoctors(response.data);
      } catch (err) {
        console.error("Error fetching doctors:", err);
        setError("Failed to load recommended doctors.");
      } finally {
        setLoading(false);
      }
    };

    fetchDoctors();
    
    // Cleanup video room on unmount
    return () => {
      if (room) {
        room.disconnect();
      }
    };
  }, [triage.issues, riskLevel, room]);

  const startVideoCall = async () => {
    setConnecting(true);
    setError('');
    
    try {
      const roomName = `medilens-room-${Date.now()}`;
      const identity = `patient-${Math.floor(Math.random() * 1000)}`;

      const response = await axios.post(`${API_BASE}/video-token`, {
        identity,
        room: roomName
      });

      const token = response.data.token;

      const videoRoom = await Video.connect(token, {
        name: roomName,
        audio: true,
        video: { width: 640 }
      });

      setRoom(videoRoom);
      setInCall(true);

      // Attach local video
      Video.createLocalVideoTrack().then(track => {
        if (localVideoRef.current) {
          localVideoRef.current.appendChild(track.attach());
        }
      });

      // Attach remote participant if already in room
      videoRoom.participants.forEach(participant => {
        participant.tracks.forEach(publication => {
          if (publication.isSubscribed) {
            const track = publication.track;
            if (remoteVideoRef.current) {
              remoteVideoRef.current.appendChild(track.attach());
            }
          }
        });

        participant.on('trackSubscribed', track => {
          if (remoteVideoRef.current) {
            remoteVideoRef.current.appendChild(track.attach());
          }
        });
      });

      // Handle new participant joining
      videoRoom.on('participantConnected', participant => {
        participant.tracks.forEach(publication => {
          if (publication.isSubscribed) {
            const track = publication.track;
            if (remoteVideoRef.current) {
              remoteVideoRef.current.appendChild(track.attach());
            }
          }
        });

        participant.on('trackSubscribed', track => {
          if (remoteVideoRef.current) {
            remoteVideoRef.current.appendChild(track.attach());
          }
        });
      });

    } catch (err) {
      console.error("Error starting video call:", err);
      setError("Failed to connect to video consultation.");
    } finally {
      setConnecting(false);
    }
  };

  const endCall = () => {
    if (room) {
      room.disconnect();
      setRoom(null);
    }
    setInCall(false);
    
    // Clear video containers
    if (localVideoRef.current) {
      localVideoRef.current.innerHTML = '';
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.innerHTML = '';
    }
  };

  return (
    <GlassPanel className={`doctor-consultation-panel ${isUrgent ? 'urgent-border' : ''}`}>
      <div className="doctor-header">
        <h3 className="doctor-title">
          <PhoneCall size={20} className="pulse-icon" /> 
          Consult a Doctor
        </h3>
        {isUrgent && (
          <div className="urgent-badge">
            <AlertTriangle size={16} />
            Immediate Consultation Recommended
          </div>
        )}
      </div>

      <div className="doctor-body">
        {loading ? (
          <div className="doctor-loading">
            <Loader2 size={24} className="spin-icon" />
            <span>Finding available specialists...</span>
          </div>
        ) : error ? (
          <div className="doctor-error">{error}</div>
        ) : doctors.length === 0 ? (
          <div className="no-doctors">No specialists currently available for your specific condition. Please contact your local hospital.</div>
        ) : !inCall ? (
          <div className="doctors-list">
            {doctors.map((doctor, index) => (
              <div key={index} className="doctor-card">
                <div className="doctor-info">
                  <div className="doctor-avatar">
                    <User size={24} />
                  </div>
                  <div className="doctor-details">
                    <h4>{doctor.name}</h4>
                    <span className="doctor-specialty">{doctor.specialty}</span>
                    <span className="doctor-email">
                      <Mail size={12} /> {doctor.email}
                    </span>
                  </div>
                </div>
                <button 
                  className={`video-btn ${isUrgent ? 'urgent-btn' : ''}`} 
                  onClick={startVideoCall}
                  disabled={connecting}
                >
                  {connecting ? <Loader2 size={16} className="spin-icon" /> : <VideoIcon size={16} />}
                  {connecting ? 'Connecting...' : 'Start Video Call'}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="video-call-container">
            <div className="video-header">
              <h4>Live Consultation</h4>
              <button className="end-call-btn" onClick={endCall}>
                <X size={16} /> End Call
              </button>
            </div>
            <div className="video-streams">
              <div className="remote-video" ref={remoteVideoRef}>
                {/* Remote video track will be attached here */}
                <div className="waiting-text">Waiting for doctor...</div>
              </div>
              <div className="local-video" ref={localVideoRef}>
                {/* Local video track will be attached here */}
              </div>
            </div>
          </div>
        )}
      </div>
    </GlassPanel>
  );
}

import React, { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Mic, Bot, X, Send } from 'lucide-react';
import GlassPanel from './GlassPanel';
import API_BASE_URL from '../utils/config';
import './AssistantModal.css';

const FALLBACK_API_BASES = ['http://localhost:5001', 'http://localhost:5000'];

const getApiBaseCandidates = () => {
  const values = [API_BASE_URL, ...FALLBACK_API_BASES];
  return [...new Set(values.filter(Boolean).map((value) => value.replace(/\/$/, '')))];
};

const parseJsonResponseOrThrow = async (res) => {
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return res.json();
  }

  const text = await res.text();
  throw new Error(
    `Unexpected server response (status ${res.status}). Response starts with: ${text.slice(0, 40)}`
  );
};

const getBestVoice = () => {
  if (!window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;
  
  const preferredVoices = [
    'Google UK English Female',
    'Google US English',
    'Microsoft Zira Desktop',
    'Microsoft Mark Desktop',
    'Samantha',
    'Daniel',
    'Alex'
  ];
  
  for (const name of preferredVoices) {
    const voice = voices.find(v => v.name === name);
    if (voice) return voice;
  }
  
  const engVoices = voices.filter(v => v.lang.startsWith('en'));
  const femaleVoice = engVoices.find(v => v.name.toLowerCase().includes('female'));
  if (femaleVoice) return femaleVoice;
  
  if (engVoices.length > 0) return engVoices[0];
  
  return voices[0];
};

const speakText = (text) => {
  if (!window.speechSynthesis) return;
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = getBestVoice();
  if (voice) utterance.voice = voice;
  utterance.rate = 0.95; // Slightly slower for better natural pacing
  window.speechSynthesis.speak(utterance);
};

export default function AssistantModal({ type = 'ai', onClose }) {
  const location = useLocation();
  const reportContext = location.pathname === '/analysis' ? location.state?.aiAnalysis || location.state?.extractedText : null;
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Hi, I am your MediLens AI Assist. Ask me about your report or symptoms.' },
  ]);
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const recognitionRef = React.useRef(null);

  const isVoice = type === 'voice';

  React.useEffect(() => {
    // Pre-load voices so they're available when needed
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }, []);
  
  React.useEffect(() => {
    if (isVoice && (window.SpeechRecognition || window.webkitSpeechRecognition)) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      
      recognitionRef.current.onresult = (event) => {
        const text = event.results[0][0].transcript;
        setTranscript(text);
        sendMessage(text);
      };
      
      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, [isVoice]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      setTranscript('');
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  const chatHistory = useMemo(
    () => messages.map(({ role, content }) => ({ role, content })),
    [messages]
  );

  const sendMessage = async (overrideText) => {
    const text = typeof overrideText === 'string' ? overrideText : input.trim();
    if (!text || isSending) return;

    const nextThread = [...messages, { role: 'user', content: text }];
    setMessages(nextThread);
    if (typeof overrideText !== 'string') setInput('');
    setIsSending(true);

    try {
      let reply = null;
      let lastError = null;
      const requestBody = {
        messages: [...chatHistory, { role: 'user', content: text }],
        ...(reportContext ? { reportContext } : {})
      };

      for (const base of getApiBaseCandidates()) {
        try {
          const res = await fetch(`${base}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody),
          });

          const data = await parseJsonResponseOrThrow(res);
          if (!res.ok) {
            throw new Error(data?.error || data?.message || 'Chat request failed');
          }

          reply = data?.message?.content?.trim() || 'I could not generate a response.';
          break;
        } catch (error) {
          lastError = error;
        }
      }

      if (!reply) {
        throw lastError || new Error('Chat request failed');
      }

      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
      if (isVoice) {
        speakText(reply);
      }
    } catch (error) {
      const errorMsg = `Sorry, I could not respond right now. ${error.message || ''}`.trim();
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: errorMsg,
        },
      ]);
      if (isVoice) {
        speakText(errorMsg);
      }
    } finally {
      setIsSending(false);
    }
  };

  const onInputKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="modal-overlay">
      <GlassPanel className="assistant-modal">
        <div className="modal-header">
          <div className="modal-title">
            {isVoice ? <Mic className="modal-icon text-green" /> : <Bot className="modal-icon text-blue" />}
            <span>{isVoice ? 'Voice Assist' : 'AI Assist'}</span>
          </div>
          <button onClick={() => {
            if (isListening) recognitionRef.current?.stop();
            window.speechSynthesis?.cancel();
            onClose();
          }} className="modal-close">
            <X size={20} />
          </button>
        </div>

        <div className="modal-body">
          {isVoice ? (
             <div className="voice-container">
                <div className="waveform-placeholder" style={{ opacity: isListening || isSending ? 1 : 0.2 }}>
                  {/* CSS Animated waveform bars */}
                  <div className="bar"></div>
                  <div className="bar"></div>
                  <div className="bar"></div>
                  <div className="bar"></div>
                  <div className="bar"></div>
                </div>
                <button 
                  className={`mic-button ${isListening ? 'active' : ''}`} 
                  onClick={toggleListening}
                  style={isListening ? { boxShadow: '0 4px 20px rgba(0,255,200,0.8)' } : {}}
                >
                  <Mic size={32} color="white" />
                </button>
                <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                  {isListening ? 'Listening...' : isSending ? 'Thinking...' : transcript ? `"${transcript}"` : 'Tap mic to speak'}
                </p>
                {messages.length > 1 && !isListening && !isSending && (
                  <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', fontSize: '14px', maxHeight: '100px', overflowY: 'auto' }}>
                    <strong>Response:</strong> {messages[messages.length - 1].content}
                  </div>
                )}
             </div>
          ) : (
             <div className="ai-container">
               <div className="chat-area">
                 {messages.map((message, index) => (
                   <div key={`${message.role}-${index}`} className={`chat-bubble ${message.role}`}>
                     {message.content}
                   </div>
                 ))}
                 {isSending && <div className="chat-bubble assistant">Thinking...</div>}
               </div>
               <div className="chat-input-area">
                 <input 
                   type="text" 
                   value={input}
                   onChange={e => setInput(e.target.value)}
                   onKeyDown={onInputKeyDown}
                   placeholder="Ask me anything..." 
                   className="chat-input"
                   disabled={isSending}
                 />
                 <button className="send-button" onClick={sendMessage} disabled={isSending || !input.trim()}>
                   <Send size={18} />
                 </button>
               </div>
             </div>
          )}
        </div>
      </GlassPanel>
    </div>
  );
}


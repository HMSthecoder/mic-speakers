import React, { useState, useEffect, useRef } from 'react';
import io from 'socket.io-client';
import './App.css';

const socket = io(`http://${window.location.hostname}:3001`);

function App() {
  const [role, setRole] = useState(null); // 'speaker' or 'audience'
  const [status, setStatus] = useState('Idle');
  const [connectedUsers, setConnectedUsers] = useState(0);
  const [volume, setVolume] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [audioStream, setAudioStream] = useState(null);
  const [toasts, setToasts] = useState([]);

  // WebRTC Refs
  const localStreamRef = useRef(null);
  const peersRef = useRef(new Map());
  const peerRef = useRef(null);

  // --- Toast System ---
  const addToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  };

  useEffect(() => {
    socket.on('user_count', (count) => setConnectedUsers(count));
    socket.on('user_joined', () => addToast('A new user joined!', 'info'));

    return () => {
      socket.off('user_count');
      socket.off('user_joined');
    };
  }, []);

  // --- SPEAKER LOGIC ---
  const startSpeaker = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      setRole('speaker');
      setStatus('Broadcasting');
      socket.emit('join_as_speaker');
      addToast('Microphone connected successfully', 'success');

      socket.on('user_joined', async (userId) => {
        const peer = createPeerConnection(userId);
        peersRef.current.set(userId, peer);
        stream.getTracks().forEach(track => peer.addTrack(track, stream));
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        socket.emit('offer', { target: userId, sdp: offer });
      });

      socket.on('answer', async (payload) => {
        const peer = peersRef.current.get(payload.caller);
        if (peer) await peer.setRemoteDescription(payload.sdp);
      });

      socket.on('ice_candidate', async (payload) => {
        const peer = peersRef.current.get(payload.caller);
        if (peer && payload.candidate) await peer.addIceCandidate(payload.candidate);
      });

      // Visualizer
      const audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      analyser.fftSize = 256;
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const updateVolume = () => {
        analyser.getByteFrequencyData(dataArray);
        const avg = dataArray.reduce((a, b) => a + b) / dataArray.length;
        setVolume(avg);
        requestAnimationFrame(updateVolume);
      };
      updateVolume();

    } catch (err) {
      console.error('Error accessing mic:', err);
      setStatus('Error: Check Mic Permissions');
      addToast('Could not access microphone', 'error');
    }
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      audioTrack.enabled = !audioTrack.enabled;
      setIsMuted(!audioTrack.enabled);
      addToast(audioTrack.enabled ? 'Microphone Unmuted' : 'Microphone Muted', 'info');
    }
  };

  const createPeerConnection = (targetUserId) => {
    const peer = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });
    peer.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('ice_candidate', { target: targetUserId, candidate: event.candidate });
      }
    };
    return peer;
  };

  // --- AUDIENCE LOGIC ---
  const startAudience = () => {
    setRole('audience');
    setStatus('Waiting for broadcast...');
    socket.emit('join_as_audience');
    addToast('Joined as Audience', 'info');

    socket.on('offer', async (payload) => {
      setStatus('Connecting...');
      const peer = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      });
      peerRef.current = peer;

      peer.ontrack = (event) => {
        setStatus('Connected');
        setAudioStream(event.streams[0]);
        addToast('Stream received!', 'success');
      };

      peer.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('ice_candidate', { target: payload.caller, candidate: event.candidate });
        }
      };

      await peer.setRemoteDescription(payload.sdp);
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      socket.emit('answer', { target: payload.caller, sdp: answer });
    });

    socket.on('ice_candidate', async (payload) => {
      if (peerRef.current && payload.candidate) {
        await peerRef.current.addIceCandidate(payload.candidate);
      }
    });
  };

  const leaveSession = () => {
    window.location.reload();
  };

  return (
    <div className="App">
      <div className="container">
        <div className="header-info">
          <span>🟢 Online: {connectedUsers}</span>
          <span>IP: {window.location.hostname}</span>
        </div>

        <h1>Zero Latency Audio</h1>

        {!role && (
          <div className="welcome-screen">
            <p>Turn your device into a microphone or speaker.</p>
            <button onClick={startSpeaker} className="role-btn">
              🎤 I am the Speaker
            </button>
            <button onClick={startAudience} className="role-btn">
              👂 I am the Audience
            </button>
          </div>
        )}

        {role === 'speaker' && (
          <div className="speaker-dashboard">
            <div className="visualizer-container">
              <div
                className="volume-bar"
                style={{
                  height: `${Math.min(volume * 2, 200)}px`,
                  backgroundColor: isMuted ? '#555' : 'var(--accent-primary)',
                  boxShadow: isMuted ? 'none' : '0 0 20px var(--accent-primary)'
                }}
              />
              <p className="intensity-text">{isMuted ? 'MUTED' : `Level: ${Math.round(volume)}`}</p>
            </div>

            <div className="controls-grid">
              <button
                onClick={toggleMute}
                className={`control-btn ${isMuted ? 'secondary' : 'primary'}`}
                style={{ marginRight: '10px' }}
              >
                {isMuted ? '🔇 Unmute' : '🔊 Mute'}
              </button>
              <button onClick={leaveSession} className="control-btn danger">
                ⏹ Stop
              </button>
            </div>
          </div>
        )}

        {role === 'audience' && (
          <div className="audience-dashboard">
            <div className="status-card">
              <p>Status: <strong>{status}</strong></p>
            </div>

            {audioStream && (
              <div className="audio-player">
                <p>🔊 Audio Stream Active</p>
                <audio controls autoPlay srcObject={audioStream} ref={audio => {
                  if (audio) audio.srcObject = audioStream;
                }} />
              </div>
            )}

            <p className="hint">💡 Tip: Use headphones to avoid feedback loops.</p>

            <button onClick={leaveSession} className="control-btn secondary" style={{ marginTop: '20px' }}>
              ⬅ Leave
            </button>
          </div>
        )}
      </div>

      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.type}`}>
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;

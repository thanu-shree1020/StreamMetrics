import React, { useState, useRef, useEffect } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  RotateCw, 
  Volume2, 
  VolumeX, 
  Maximize, 
  Minimize, 
  Settings, 
  Sliders, 
  Activity,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function VideoPlayer({ 
  videoId, 
  videoTitle,
  initialPosition = 0, 
  durationSeconds = 0,
  isPreview = false,
  autoPlay = true,
  onEnded
}) {
  const { user } = useAuth();
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const progressIntervalRef = useRef(null);
  const bufferingStartRef = useRef(null);

  // Session state
  const [sessionId] = useState(() => `sess_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(durationSeconds);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [selectedQuality, setSelectedQuality] = useState('1080p');
  const selectedQualityRef = useRef('1080p');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [resumePrompt, setResumePrompt] = useState(initialPosition > 10 && !isPreview);
  const [streamError, setStreamError] = useState(null);
  const [sessionReady, setSessionReady] = useState(isPreview);

  const controlsTimeoutRef = useRef(null);

  const getPlayedSeconds = () => {
    const video = videoRef.current;
    if (!video) return 0;
    let playedSeconds = 0;
    for (let i = 0; i < video.played.length; i++) {
      playedSeconds += video.played.end(i) - video.played.start(i);
    }
    return Math.round(playedSeconds);
  };

  // Initialize playback session on mount
  useEffect(() => {
    let startupTime = 0;
    const startTimestamp = performance.now();

    async function initSession() {
      if (isPreview) return; // Do not record full viewing analytics for previews
      try {
        startupTime = Math.round(performance.now() - startTimestamp);
        await api.post('/sessions/start', {
          session_id: sessionId,
          video_id: videoId,
          selected_quality: selectedQuality,
          startup_time_ms: startupTime
        });
        setSessionReady(true);
      } catch (err) {
        console.error('Failed to initialize playback session:', err);
        setStreamError('Unable to initialize playback session. Please retry.');
      }
    }

    initSession();

    // Heartbeat every 8 seconds
    progressIntervalRef.current = setInterval(() => {
      if (videoRef.current && !videoRef.current.paused && !isPreview) {
        const cur = Math.round(videoRef.current.currentTime);
        const dur = Math.round(videoRef.current.duration || durationSeconds || 1);
        const played = getPlayedSeconds();
        
        // Update session progress
        api.post(`/sessions/${sessionId}/progress`, {
          watch_duration_seconds: played,
          current_position_seconds: cur,
          selected_quality: selectedQualityRef.current
        }).catch(() => {});

        // Update user history progress if logged in
        if (user) {
          api.put(`/user/progress/${videoId}`, {
            position_seconds: cur,
            duration_seconds: dur
          }).catch(() => {});
        }
      }
    }, 8000);

    return () => {
      clearInterval(progressIntervalRef.current);
      // End session on unmount
      if (videoRef.current && !isPreview) {
        const cur = Math.round(videoRef.current.currentTime || 0);
        api.post(`/sessions/${sessionId}/end`, {
          watch_duration_seconds: getPlayedSeconds(),
          max_position_seconds: cur
        }).catch(() => {});
      }
    };
  }, [sessionId, videoId, isPreview, user, durationSeconds]);

  // Handle Fullscreen change events
  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(!!document.fullscreenElement);
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Format seconds to mm:ss or hh:mm:ss
  const formatTime = (timeInSeconds) => {
    if (isNaN(timeInSeconds) || timeInSeconds < 0) return '00:00';
    const hrs = Math.floor(timeInSeconds / 3600);
    const mins = Math.floor((timeInSeconds % 3600) / 60);
    const secs = Math.floor(timeInSeconds % 60);
    if (hrs > 0) {
      return `${hrs}:${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
    }
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Play / Pause toggle
  const togglePlay = () => {
    if (!videoRef.current) return;
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
      if (!isPreview) {
        api.post(`/sessions/${sessionId}/events`, {
          video_id: videoId,
          event_type: 'play',
          position_seconds: Math.round(videoRef.current.currentTime)
        }).catch(() => {});
      }
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
      if (!isPreview) {
        api.post(`/sessions/${sessionId}/events`, {
          video_id: videoId,
          event_type: 'pause',
          position_seconds: Math.round(videoRef.current.currentTime)
        }).catch(() => {});
      }
    }
  };

  // Skip 10 seconds
  const skipTime = (delta) => {
    if (!videoRef.current) return;
    const newTime = Math.min(Math.max(videoRef.current.currentTime + delta, 0), videoRef.current.duration || 0);
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);
    if (!isPreview) {
      api.post(`/sessions/${sessionId}/events`, {
        video_id: videoId,
        event_type: 'seek',
        position_seconds: Math.round(newTime)
      }).catch(() => {});
    }
  };

  // Handle Seek Bar change
  const handleSeek = (e) => {
    if (!videoRef.current) return;
    const seekTime = parseFloat(e.target.value);
    videoRef.current.currentTime = seekTime;
    setCurrentTime(seekTime);
  };

  // Volume & Mute change
  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
      setIsMuted(val === 0);
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const newMuteState = !isMuted;
    setIsMuted(newMuteState);
    videoRef.current.muted = newMuteState;
    if (newMuteState) {
      videoRef.current.volume = 0;
    } else {
      videoRef.current.volume = volume || 0.7;
    }
  };

  // Playback speed
  const changeSpeed = (speed) => {
    setPlaybackSpeed(speed);
    if (videoRef.current) videoRef.current.playbackRate = speed;
    setShowSettingsMenu(false);
  };

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Handle Video Events
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      if (videoRef.current.duration && !isNaN(videoRef.current.duration)) {
        setDuration(videoRef.current.duration);
      }
    }
  };

  const handleWaiting = () => {
    setIsBuffering(true);
    bufferingStartRef.current = performance.now();
    if (!isPreview) {
      api.post(`/sessions/${sessionId}/events`, {
        video_id: videoId,
        event_type: 'buffering_start',
        position_seconds: Math.round(videoRef.current ? videoRef.current.currentTime : 0)
      }).catch(() => {});
    }
  };

  const handlePlaying = () => {
    setIsBuffering(false);
    setIsPlaying(true);
    if (bufferingStartRef.current && !isPreview) {
      const durSec = (performance.now() - bufferingStartRef.current) / 1000;
      bufferingStartRef.current = null;
      api.post(`/sessions/${sessionId}/events`, {
        video_id: videoId,
        event_type: 'buffering_end',
        buffering_duration: durSec,
        position_seconds: Math.round(videoRef.current ? videoRef.current.currentTime : 0)
      }).catch(() => {});
    }
  };

  const handleError = () => {
    setIsBuffering(false);
    setStreamError('Playback error: Unable to stream video via HTTP Range headers.');
    if (!isPreview) {
      api.post(`/sessions/${sessionId}/events`, {
        video_id: videoId,
        event_type: 'error',
        metadata: { error: 'VIDEO_ELEMENT_ERROR' }
      }).catch(() => {});
    }
  };

  const handleVideoEnded = () => {
    setIsPlaying(false);
    if (!isPreview) {
      api.post(`/sessions/${sessionId}/events`, {
        video_id: videoId,
        event_type: 'ended',
        position_seconds: Math.round(currentTime)
      }).catch(() => {});
      api.post(`/sessions/${sessionId}/end`, {
        watch_duration_seconds: getPlayedSeconds(),
        max_position_seconds: Math.round(duration)
      }).catch(() => {});
    }
    if (onEnded) onEnded();
  };

  // Auto-hide controls when idle
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3500);
  };

  // Resume playback handlers
  const handleResumePlayback = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = initialPosition;
      videoRef.current.play();
    }
    setResumePrompt(false);
  };

  const handleRestartPlayback = () => {
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play();
    }
    setResumePrompt(false);
  };

  // Construct stream URL with HTTP Range request & Session telemetry
  const streamUrl = isPreview
    ? `/api/videos/${videoId}/preview`
    : sessionReady ? `/api/videos/${videoId}/stream?sessionId=${sessionId}` : undefined;

  return (
    <div 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden select-none group shadow-2xl border border-surface-border"
    >
      {/* HTML5 Video Element */}
      <video
        ref={videoRef}
        src={streamUrl}
        className="w-full h-full object-contain cursor-pointer"
        onClick={togglePlay}
        onTimeUpdate={handleTimeUpdate}
        onWaiting={handleWaiting}
        onPlaying={handlePlaying}
        onError={handleError}
        onEnded={handleVideoEnded}
        autoPlay={autoPlay}
        playsInline
      />

      {/* Buffering Indicator */}
      {isBuffering && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-xs pointer-events-none">
          <div className="flex flex-col items-center space-y-2">
            <div className="w-12 h-12 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin"></div>
            <span className="text-xs font-semibold text-purple-300">Buffering bitstream...</span>
          </div>
        </div>
      )}

      {/* Error State */}
      {streamError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-6 text-center">
          <div className="max-w-md space-y-3">
            <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
            <h4 className="text-base font-bold text-white">Playback Error</h4>
            <p className="text-xs text-gray-400">{streamError}</p>
            <button
              onClick={() => {
                setStreamError(null);
                if (videoRef.current) videoRef.current.load();
              }}
              className="px-4 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-semibold"
            >
              Retry Playback
            </button>
          </div>
        </div>
      )}

      {/* Resume Watching Modal Banner */}
      {resumePrompt && (
        <div className="absolute inset-x-4 top-4 md:inset-x-12 p-4 bg-surface-elevated/95 backdrop-blur-md border border-purple-500/40 rounded-xl shadow-2xl flex flex-col sm:flex-row items-center justify-between z-30 space-y-3 sm:space-y-0">
          <div className="flex items-center space-x-3 text-left">
            <div className="p-2 rounded-lg bg-purple-600/20 text-purple-400">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h5 className="text-sm font-bold text-white">Resume Watching</h5>
              <p className="text-xs text-gray-300">
                You were watching at <span className="text-purple-400 font-semibold">{formatTime(initialPosition)}</span>. Continue from where you left off?
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleRestartPlayback}
              className="px-3 py-1.5 text-xs text-gray-300 hover:text-white bg-surface hover:bg-surface-highlight border border-surface-border rounded-lg transition-colors font-medium"
            >
              Start Over
            </button>
            <button
              onClick={handleResumePlayback}
              className="px-4 py-1.5 text-xs text-white bg-purple-600 hover:bg-purple-500 rounded-lg shadow-md transition-all font-semibold"
            >
              Resume ({formatTime(initialPosition)})
            </button>
          </div>
        </div>
      )}

      {/* Video Title Overlay (Top) */}
      <div className={`absolute top-0 inset-x-0 p-4 bg-gradient-to-b from-black/80 via-black/30 to-transparent transition-opacity duration-300 pointer-events-none ${
        showControls ? 'opacity-100' : 'opacity-0'
      }`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-purple-600 text-white">
              {isPreview ? 'PREVIEW / TRAILER' : selectedQuality}
            </span>
            <h3 className="text-sm font-semibold text-white drop-shadow truncate max-w-md">
              {videoTitle}
            </h3>
          </div>
          <div className="flex items-center space-x-2 text-[11px] text-gray-400">
            <Activity className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span className="hidden sm:inline">HTTP 206 Range Stream</span>
          </div>
        </div>
      </div>

      {/* Center Play/Pause Large Action Splash */}
      {!isPlaying && !isBuffering && !resumePrompt && (
        <div 
          onClick={togglePlay}
          className="absolute inset-0 flex items-center justify-center cursor-pointer bg-black/20"
        >
          <div className="w-16 h-16 rounded-full bg-purple-600/90 text-white flex items-center justify-center shadow-2xl hover:scale-110 transition-transform">
            <Play className="w-8 h-8 fill-white ml-1" />
          </div>
        </div>
      )}

      {/* Bottom Controls Bar */}
      <div className={`absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-black/95 via-black/80 to-transparent transition-opacity duration-300 z-20 ${
        showControls ? 'opacity-100' : 'opacity-0'
      }`}>
        
        {/* Progress Bar */}
        <div className="relative group/progress mb-3 cursor-pointer">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1.5 bg-gray-700/60 rounded-lg appearance-none cursor-pointer accent-purple-500 hover:h-2 transition-all"
          />
        </div>

        {/* Buttons Row */}
        <div className="flex items-center justify-between text-white">
          
          {/* Left Controls */}
          <div className="flex items-center space-x-3">
            <button
              onClick={togglePlay}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors"
              title={isPlaying ? "Pause (Space)" : "Play (Space)"}
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white" />}
            </button>

            <button
              onClick={() => skipTime(-10)}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-gray-300 hover:text-white"
              title="Rewind 10 seconds"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              onClick={() => skipTime(10)}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-gray-300 hover:text-white"
              title="Forward 10 seconds"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            {/* Volume Control */}
            <div className="flex items-center space-x-1.5 group/vol">
              <button
                onClick={toggleMute}
                className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-gray-300 hover:text-white"
              >
                {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="w-16 h-1 bg-gray-600 rounded-lg appearance-none cursor-pointer accent-purple-400 hidden group-hover/vol:inline-block transition-all"
              />
            </div>

            {/* Current Time / Duration */}
            <div className="text-xs font-medium text-gray-300 pl-2">
              <span>{formatTime(currentTime)}</span>
              <span className="text-gray-500 mx-1">/</span>
              <span className="text-gray-400">{formatTime(duration)}</span>
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center space-x-3 relative">
            
            {/* Speed & Quality Settings Menu Button */}
            <div className="relative">
              <button
                onClick={() => setShowSettingsMenu(!showSettingsMenu)}
                className="flex items-center space-x-1 px-2.5 py-1 rounded-lg hover:bg-white/10 text-xs font-semibold text-gray-200 transition-colors border border-surface-border/50"
              >
                <Settings className="w-3.5 h-3.5 text-purple-400" />
                <span>{playbackSpeed}x</span>
              </button>

              {/* Settings Dropdown */}
              {showSettingsMenu && (
                <div className="absolute right-0 bottom-full mb-2 w-48 bg-surface-elevated border border-surface-border rounded-xl shadow-2xl p-2 z-50 text-xs space-y-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-gray-400 px-2 block mb-1">Playback Speed</span>
                    <div className="grid grid-cols-3 gap-1">
                      {[0.5, 0.75, 1, 1.25, 1.5, 2].map(speed => (
                        <button
                          key={speed}
                          onClick={() => changeSpeed(speed)}
                          className={`py-1 rounded text-center font-medium transition-colors ${
                            playbackSpeed === speed ? 'bg-purple-600 text-white' : 'text-gray-300 hover:bg-surface'
                          }`}
                        >
                          {speed}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-surface-border pt-1">
                    <span className="text-[10px] font-bold uppercase text-gray-400 px-2 block mb-1">Stream Quality</span>
                    <div className="grid grid-cols-2 gap-1">
                      {['360p', '480p', '720p', '1080p', '4K'].map(q => (
                        <button
                          key={q}
                          onClick={() => {
                            selectedQualityRef.current = q;
                            setSelectedQuality(q);
                            setShowSettingsMenu(false);
                          }}
                          className={`py-1 rounded text-center font-medium transition-colors ${
                            selectedQuality === q ? 'bg-purple-600 text-white' : 'text-gray-300 hover:bg-surface'
                          }`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Fullscreen Button */}
            <button
              onClick={toggleFullscreen}
              className="p-1.5 rounded-lg hover:bg-white/10 transition-colors text-gray-300 hover:text-white"
              title="Fullscreen (f)"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>

          </div>

        </div>

      </div>

    </div>
  );
}

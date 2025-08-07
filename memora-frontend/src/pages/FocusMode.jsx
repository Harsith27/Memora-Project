import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, Pause, Square, RotateCcw, Settings, Maximize, Minimize, History, Clock } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import Toast from '../components/Toast';
import journalService from '../services/journalService';

const FocusMode = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Get user-specific localStorage keys
  const getUserStorageKey = (key) => {
    return user ? `${key}_${user.id}` : key;
  };

  // Load saved settings from localStorage (user-specific)
  const loadSettings = () => {
    const saved = localStorage.getItem(getUserStorageKey('focusModeSettings'));
    if (saved) {
      return JSON.parse(saved);
    }
    return {
      timerMode: 'countdown',
      studyMethod: 'pomodoro',
      customMinutes: 25,
      pomodoroSessions: 4
    };
  };

  // Load saved presets from localStorage (user-specific)
  const loadPresets = () => {
    const saved = localStorage.getItem(getUserStorageKey('focusModePresets'));
    if (saved) {
      return JSON.parse(saved);
    }
    return [];
  };

  // Initialize state with saved settings
  const [savedPresets, setSavedPresets] = useState([]);

  // Initialize default settings
  const defaultSettings = {
    timerMode: 'countdown',
    studyMethod: 'pomodoro',
    customMinutes: 25,
    pomodoroSessions: 4
  };

  // Initialize state with default values first
  const [isRunning, setIsRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(25 * 60); // Default 25 minutes
  const [initialTime, setInitialTime] = useState(25 * 60);
  const [studyMethod, setStudyMethod] = useState(defaultSettings.studyMethod);
  const [currentPhase, setCurrentPhase] = useState('study');
  const [showSettings, setShowSettings] = useState(false);
  const [customMinutes, setCustomMinutes] = useState(defaultSettings.customMinutes);
  const [timerMode, setTimerMode] = useState(defaultSettings.timerMode);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [pomodoroSessions, setPomodoroSessions] = useState(defaultSettings.pomodoroSessions);

  // Load settings when user changes
  useEffect(() => {
    const settings = loadSettings();
    setTimerMode(settings.timerMode);
    setStudyMethod(settings.studyMethod);
    setCustomMinutes(settings.customMinutes);
    setPomodoroSessions(settings.pomodoroSessions);

    // Update timer based on loaded settings
    if (settings.timerMode === 'countdown') {
      const time = settings.studyMethod === 'pomodoro' ? 25 * 60 : settings.customMinutes * 60;
      setTimeLeft(time);
      setInitialTime(time);
    } else {
      setElapsedTime(0);
    }

    // Also reload presets
    setSavedPresets(loadPresets());
  }, [user?.id]); // Reload when user changes

  // Save settings to localStorage (user-specific)
  const saveSettings = () => {
    const settings = {
      timerMode,
      studyMethod,
      customMinutes,
      pomodoroSessions
    };
    localStorage.setItem(getUserStorageKey('focusModeSettings'), JSON.stringify(settings));
  };

  // Save preset to localStorage (user-specific)
  const savePreset = (name, autoLoad = true) => {
    const preset = {
      id: Date.now(),
      name,
      timerMode,
      studyMethod,
      customMinutes,
      pomodoroSessions,
      createdAt: new Date()
    };
    const updatedPresets = [...savedPresets, preset];
    setSavedPresets(updatedPresets);
    localStorage.setItem(getUserStorageKey('focusModePresets'), JSON.stringify(updatedPresets));

    // Auto-load the newly created preset and close dialogs
    if (autoLoad) {
      loadPreset(preset);
      setShowPresetDialog(false);
      setShowSettings(false);
      setPresetName('');

      // Show success toast
      showToast(`Preset "${name}" created and loaded!`, 'success');
    }

    return preset;
  };

  // Load preset
  const loadPreset = (preset, showToastNotification = false) => {
    setTimerMode(preset.timerMode);
    setStudyMethod(preset.studyMethod);
    setCustomMinutes(preset.customMinutes);
    setPomodoroSessions(preset.pomodoroSessions);
    setActivePreset(preset); // Track the active preset

    // Update timer based on loaded preset
    if (preset.timerMode === 'countdown') {
      const time = preset.studyMethod === 'pomodoro' ? 25 * 60 : preset.customMinutes * 60;
      setTimeLeft(time);
      setInitialTime(time);
    } else {
      setElapsedTime(0);
    }

    // Show toast if requested (when loading from presets manager)
    if (showToastNotification) {
      showToast(`Preset "${preset.name}" loaded!`, 'success');
    }
  };

  // Delete preset (user-specific)
  const deletePreset = (presetId) => {
    const presetToDelete = savedPresets.find(p => p.id === presetId);
    const updatedPresets = savedPresets.filter(p => p.id !== presetId);
    setSavedPresets(updatedPresets);
    localStorage.setItem(getUserStorageKey('focusModePresets'), JSON.stringify(updatedPresets));

    // Clear active preset if it was the one deleted
    if (activePreset && activePreset.id === presetId) {
      setActivePreset(null);
    }

    // Show deletion toast
    if (presetToDelete) {
      showToast(`Preset "${presetToDelete.name}" deleted`, 'error');
    }
  };
  const [currentSession, setCurrentSession] = useState(1);
  const [sessionHistory, setSessionHistory] = useState([]);
  const [currentSessionData, setCurrentSessionData] = useState(null);
  const [expandedSession, setExpandedSession] = useState(null);
  const [showPresetDialog, setShowPresetDialog] = useState(false);
  const [showPresetsManager, setShowPresetsManager] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [activePreset, setActivePreset] = useState(null);
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const intervalRef = useRef(null);
  const startTimeRef = useRef(null);
  const pausedTimeRef = useRef(null);

  // Toast helper function
  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type });
  };

  // Study method configurations
  const studyMethods = {
    pomodoro: {
      name: 'Pomodoro Technique',
      description: timerMode === 'countdown'
        ? `${pomodoroSessions} sessions of 25 min study + 5 min break`
        : `Track ${pomodoroSessions} study sessions with breaks`,
      studyTime: 25 * 60,
      breakTime: 5 * 60
    },
    continuous: {
      name: 'Continuous Study',
      description: timerMode === 'countdown'
        ? 'Uninterrupted study session'
        : 'Open-ended study session',
      studyTime: customMinutes * 60,
      breakTime: 0
    }
  };

  // Session management
  const startSession = () => {
    const sessionData = {
      id: Date.now(),
      startTime: new Date(),
      endTime: null,
      method: studyMethod,
      mode: timerMode,
      preset: activePreset?.name || null,
      phase: currentPhase,
      session: studyMethod === 'pomodoro' ? currentSession : null,
      initialTime: timerMode === 'countdown' ? timeLeft : 0,
      events: [], // Track pause/resume events
      completed: false
    };
    setCurrentSessionData(sessionData);
  };

  const endSession = (completed = false) => {
    if (currentSessionData) {
      const finalSession = {
        ...currentSessionData,
        endTime: new Date(),
        finalTime: timerMode === 'countdown' ? timeLeft : elapsedTime,
        completed,
        duration: Date.now() - currentSessionData.startTime.getTime()
      };

      // Log to journal if session was completed and lasted more than 1 minute
      if (completed && finalSession.duration > 60000) {
        journalService.logFocusSession(finalSession.duration);
      }

      setSessionHistory(prev => [finalSession, ...prev.slice(0, 19)]); // Keep last 20 sessions
      setCurrentSessionData(null);
    }
  };

  const addSessionEvent = (eventType, details = {}) => {
    if (currentSessionData) {
      const event = {
        timestamp: new Date(),
        type: eventType,
        timeLeft: timerMode === 'countdown' ? timeLeft : null,
        elapsedTime: timerMode === 'stopwatch' ? elapsedTime : null,
        ...details
      };

      setCurrentSessionData(prev => ({
        ...prev,
        events: [...prev.events, event]
      }));
    }
  };

  // Robust timer logic that works even when tab is inactive
  useEffect(() => {
    if (isRunning) {
      // Set start time when timer begins
      if (!startTimeRef.current) {
        startTimeRef.current = Date.now();
        if (pausedTimeRef.current) {
          // Adjust start time if we're resuming from a pause
          startTimeRef.current -= pausedTimeRef.current;
        }
      }

      intervalRef.current = setInterval(() => {
        const now = Date.now();
        const elapsed = Math.floor((now - startTimeRef.current) / 1000);

        if (timerMode === 'countdown') {
          const remaining = initialTime - elapsed;
          if (remaining <= 0) {
            setTimeLeft(0);
            handlePhaseComplete();
          } else {
            setTimeLeft(remaining);
          }
        } else {
          // Stopwatch mode
          setElapsedTime(elapsed);
        }
      }, 100); // Check more frequently for better accuracy
    } else {
      clearInterval(intervalRef.current);
      if (startTimeRef.current) {
        // Store paused time for resume
        const now = Date.now();
        const elapsed = Math.floor((now - startTimeRef.current) / 1000);
        if (timerMode === 'countdown') {
          pausedTimeRef.current = elapsed;
        } else {
          pausedTimeRef.current = elapsed;
        }
      }
    }

    return () => clearInterval(intervalRef.current);
  }, [isRunning, timerMode, initialTime]);

  // Handle page visibility changes to ensure accuracy when tab becomes active again
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && isRunning && startTimeRef.current) {
        // Tab became visible again, sync the timer immediately
        const now = Date.now();
        const elapsed = Math.floor((now - startTimeRef.current) / 1000);

        if (timerMode === 'countdown') {
          const remaining = initialTime - elapsed;
          if (remaining <= 0) {
            setTimeLeft(0);
            handlePhaseComplete();
          } else {
            setTimeLeft(remaining);
          }
        } else {
          setElapsedTime(elapsed);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isRunning, timerMode, initialTime]);



  const handlePhaseComplete = () => {
    if (studyMethod === 'pomodoro') {
      if (currentPhase === 'study') {
        // Study session completed
        addSessionEvent('study_completed');
        setCurrentPhase('break');
        setTimeLeft(studyMethods.pomodoro.breakTime);
        setInitialTime(studyMethods.pomodoro.breakTime);
        // Auto-start break timer
        setIsRunning(true);
        addSessionEvent('break_started');
      } else {
        // Break completed
        addSessionEvent('break_completed');
        if (currentSession < pomodoroSessions) {
          // Move to next session
          setCurrentSession(prev => prev + 1);
          setCurrentPhase('study');
          setTimeLeft(studyMethods.pomodoro.studyTime);
          setInitialTime(studyMethods.pomodoro.studyTime);
          setIsRunning(false);
          addSessionEvent('next_session_ready', { session: currentSession + 1 });
        } else {
          // All sessions completed
          setIsRunning(false);
          setTimeLeft(0);
          endSession(true); // Completed successfully
        }
      }
    } else {
      // Continuous mode - session complete
      setIsRunning(false);
      setTimeLeft(0);
      endSession(true); // Completed successfully
    }
  };

  const startTimer = () => {
    setIsRunning(true);
    startTimeRef.current = Date.now();
    if (pausedTimeRef.current && timerMode === 'countdown') {
      // Adjust start time for remaining time when resuming
      startTimeRef.current -= pausedTimeRef.current * 1000;
    } else if (pausedTimeRef.current && timerMode === 'stopwatch') {
      // Adjust start time for elapsed time when resuming
      startTimeRef.current -= pausedTimeRef.current * 1000;
    }

    // Start new session or resume existing one
    if (!currentSessionData) {
      startSession();
    } else {
      addSessionEvent('resumed');
    }

    // Hide settings when timer starts for cleaner view
    setShowSettings(false);
  };

  const pauseTimer = () => {
    setIsRunning(false);
    addSessionEvent('paused');
  };

  const stopTimer = () => {
    setIsRunning(false);
    startTimeRef.current = null;
    pausedTimeRef.current = null;

    // End current session
    endSession(false); // Not completed, manually stopped

    resetTimer();
  };

  const resetTimer = () => {
    setIsRunning(false);
    startTimeRef.current = null;
    pausedTimeRef.current = null;

    // End current session if exists
    if (currentSessionData) {
      endSession(false); // Reset = not completed
    }

    if (timerMode === 'countdown') {
      const method = studyMethods[studyMethod];
      const time = currentPhase === 'study' ? method.studyTime : method.breakTime;
      setTimeLeft(time);
      setInitialTime(time);
    } else {
      setElapsedTime(0);
    }
    // Reset Pomodoro session if needed
    if (studyMethod === 'pomodoro') {
      setCurrentSession(1);
      setCurrentPhase('study');
    }
  };

  const changeStudyMethod = (method) => {
    setStudyMethod(method);
    setCurrentPhase('study');
    setIsRunning(false);
    setActivePreset(null); // Clear active preset when manually changing method

    if (timerMode === 'countdown') {
      const config = studyMethods[method];
      const time = method === 'continuous' ? customMinutes * 60 : config.studyTime;
      setTimeLeft(time);
      setInitialTime(time);
    } else {
      setElapsedTime(0);
    }
  };

  const updateCustomTime = (minutes) => {
    setCustomMinutes(minutes);
    if (studyMethod === 'continuous' && timerMode === 'countdown' && typeof minutes === 'number') {
      const time = minutes * 60;
      setTimeLeft(time);
      setInitialTime(time);
    }
  };

  const changeTimerMode = (mode) => {
    setTimerMode(mode);
    setIsRunning(false);
    setActivePreset(null); // Clear active preset when manually changing mode
    if (mode === 'countdown') {
      const method = studyMethods[studyMethod];
      const time = studyMethod === 'continuous' ? customMinutes * 60 : method.studyTime;
      setTimeLeft(time);
      setInitialTime(time);
    } else {
      setElapsedTime(0);
    }
  };

  // Format time display
  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Get display time based on mode
  const getDisplayTime = () => {
    return timerMode === 'countdown' ? timeLeft : elapsedTime;
  };

  // Calculate progress for visual indicator
  const progress = timerMode === 'countdown' && initialTime > 0
    ? ((initialTime - timeLeft) / initialTime) * 100
    : timerMode === 'stopwatch' && initialTime > 0
    ? Math.min((elapsedTime / initialTime) * 100, 100)
    : 0;

  // Fullscreen functionality
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(err => {
        console.log('Error attempting to enable fullscreen:', err);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch(err => {
        console.log('Error attempting to exit fullscreen:', err);
      });
    }
  };

  // Listen for fullscreen changes and keyboard shortcuts
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    const handleKeyPress = (event) => {
      // Escape key handling
      if (event.key === 'Escape') {
        if (showPresetDialog) {
          // Close preset dialog first
          setShowPresetDialog(false);
          setPresetName('');
        } else if (showPresetsManager) {
          // Close presets manager dialog
          setShowPresetsManager(false);
        } else if (showSettings) {
          // Close settings dialog
          setShowSettings(false);
        } else if (showHistory) {
          // Close history dialog
          setShowHistory(false);
        } else if (isFullscreen) {
          // Then exit fullscreen
          document.exitFullscreen();
        }
        return;
      }

      // F11 or Ctrl+F for fullscreen toggle (only if no dialogs open)
      if (!showSettings && !showHistory && !showPresetDialog && !showPresetsManager && (event.key === 'F11' || (event.key === 'f' && event.ctrlKey))) {
        event.preventDefault();
        toggleFullscreen();
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('keydown', handleKeyPress);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('keydown', handleKeyPress);
    };
  }, [isFullscreen]);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      {/* Landscape orientation prompt for mobile */}
      <div className="sm:hidden portrait:flex hidden fixed inset-0 bg-black z-50 items-center justify-center p-6">
        <div className="text-center">
          <div className="text-6xl mb-4">📱</div>
          <h2 className="text-xl font-bold mb-2">Rotate Your Device</h2>
          <p className="text-gray-400 mb-4">Focus Mode works best in landscape orientation</p>
          <div className="text-2xl animate-bounce">🔄</div>
          <p className="text-xs text-gray-500 mt-4">Turn your phone sideways for the best experience</p>
        </div>
      </div>

      {/* Header - Hidden in fullscreen */}
      {!isFullscreen && (
        <div className="flex items-center justify-between p-3 sm:p-6">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center space-x-1 sm:space-x-2 text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          <span className="text-sm sm:text-base">Back to Dashboard</span>
        </button>

        <div className="flex items-center space-x-2 sm:space-x-4">
          <span className="text-xs sm:text-sm text-gray-400 hidden md:inline">Focus Mode</span>
          <button
            onClick={() => setShowPresetsManager(!showPresetsManager)}
            className={`p-1.5 sm:p-2 rounded-lg transition-colors ${
              showPresetsManager
                ? 'bg-purple-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-white/10'
            }`}
            title={showPresetsManager ? 'Hide Presets' : 'My Presets'}
          >
            <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className={`p-1.5 sm:p-2 rounded-lg transition-colors ${
              showHistory
                ? 'bg-green-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-white/10'
            }`}
            title={showHistory ? 'Hide History' : 'Show History'}
          >
            <History className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
          <button
            onClick={toggleFullscreen}
            className="p-1.5 sm:p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? <Minimize className="w-4 h-4 sm:w-5 sm:h-5" /> : <Maximize className="w-4 h-4 sm:w-5 sm:h-5" />}
          </button>
          <button
            onClick={() => setShowSettings(!showSettings)}
            className={`p-1.5 sm:p-2 rounded-lg transition-colors ${
              showSettings
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:text-white hover:bg-white/10'
            }`}
            title={showSettings ? 'Hide Settings' : 'Show Settings'}
          >
            <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
        </div>
      )}

      {/* Settings Dialog Popup */}
      {showSettings && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-2 sm:p-4 animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowSettings(false);
            }
          }}
        >
          <div className="bg-black border border-white/20 rounded-xl p-4 sm:p-6 max-w-md w-full mx-2 sm:mx-4 shadow-2xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <h2 className="text-base sm:text-lg font-semibold text-white">Focus Mode Settings</h2>
              <button
                onClick={() => setShowSettings(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <Settings className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>



            {/* Timer Mode Selection */}
            <div className="mb-6">
              <h3 className="text-sm font-semibold mb-3 text-white">Timer Mode</h3>
              <div className="grid grid-cols-1 gap-3">
                <button
                  onClick={() => changeTimerMode('countdown')}
                  className={`p-4 rounded-lg border transition-colors text-left ${
                    timerMode === 'countdown'
                      ? 'border-blue-400 bg-blue-400/10'
                      : 'border-white/20 hover:border-white/40'
                  }`}
                >
                  <div className="font-medium">⏱️ Timer (Countdown)</div>
                  <div className="text-sm text-gray-400">Count down from set time</div>
                </button>
                <button
                  onClick={() => changeTimerMode('stopwatch')}
                  className={`p-4 rounded-lg border transition-colors text-left ${
                    timerMode === 'stopwatch'
                      ? 'border-green-400 bg-green-400/10'
                      : 'border-white/20 hover:border-white/40'
                  }`}
                >
                  <div className="font-medium">⏰ Stopwatch (Count Up)</div>
                  <div className="text-sm text-gray-400">Count up from zero</div>
                </button>
              </div>
            </div>

            {/* Study Method Selection - For both timer modes */}
            <>
              <h3 className="text-sm font-semibold mb-3 text-white">Study Method</h3>
              <div className="grid grid-cols-1 gap-3 mb-6">
                {Object.entries(studyMethods).map(([key, method]) => (
                  <button
                    key={key}
                    onClick={() => changeStudyMethod(key)}
                    className={`p-4 rounded-lg border transition-colors text-left ${
                      studyMethod === key
                        ? 'border-blue-400 bg-blue-400/10'
                        : 'border-white/20 hover:border-white/40'
                    }`}
                  >
                    <div className="font-medium">{method.name}</div>
                    <div className="text-sm text-gray-400">{method.description}</div>
                  </button>
                ))}
              </div>

              {studyMethod === 'pomodoro' && (
                <div className="mb-6">
                  <label className="block text-sm font-medium mb-2 text-white">Number of Sessions</label>
                  <input
                    type="number"
                    min="1"
                    max="12"
                    value={pomodoroSessions}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === '') {
                        setPomodoroSessions('');
                      } else {
                        const num = parseInt(value);
                        if (!isNaN(num) && num >= 1 && num <= 12) {
                          setPomodoroSessions(num);
                        }
                      }
                    }}
                    onBlur={(e) => {
                      if (e.target.value === '' || parseInt(e.target.value) < 1) {
                        setPomodoroSessions(1);
                      }
                    }}
                    className="w-32 px-3 py-2 bg-white/5 border border-white/20 rounded-lg text-white"
                  />
                  <p className="text-xs text-gray-400 mt-1">
                    {timerMode === 'countdown' ? 'How many 25-minute study sessions' : 'Track sessions in stopwatch mode'}
                  </p>
                </div>
              )}

              {studyMethod === 'continuous' && timerMode === 'countdown' && (
                <div className="mb-6">
                  <label className="block text-sm font-medium mb-2 text-white">Custom Duration (minutes)</label>
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={customMinutes}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (value === '') {
                        updateCustomTime('');
                      } else {
                        const num = parseInt(value);
                        if (!isNaN(num) && num >= 1 && num <= 180) {
                          updateCustomTime(num);
                        }
                      }
                    }}
                    onBlur={(e) => {
                      if (e.target.value === '' || parseInt(e.target.value) < 1) {
                        updateCustomTime(25);
                      }
                    }}
                    className="w-32 px-3 py-2 bg-white/5 border border-white/20 rounded-lg text-white"
                  />
                </div>
              )}
            </>

            {/* Action Buttons */}
            <div className="flex justify-between items-center">
              <button
                onClick={() => setShowSettings(false)}
                className="px-4 py-2 border border-white/20 text-gray-300 hover:text-white hover:border-white/40 rounded-lg transition-colors"
              >
                Cancel
              </button>

              <div className="flex space-x-3">
                <button
                  onClick={() => setShowPresetDialog(true)}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
                >
                  Save Preset
                </button>
                <button
                  onClick={() => {
                    saveSettings();
                    setShowSettings(false);
                  }}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
                >
                  Start Session
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Preset Name Dialog */}
      {showPresetDialog && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowPresetDialog(false);
              setPresetName('');
            }
          }}
        >
          <div className="bg-black border border-white/20 rounded-xl p-6 max-w-sm w-full mx-4 shadow-2xl animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-white">Save Preset</h2>
              <button
                onClick={() => {
                  setShowPresetDialog(false);
                  setPresetName('');
                }}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <Settings className="w-5 h-5" />
              </button>
            </div>

            {/* Current Settings Preview */}
            <div className="mb-6 p-3 bg-white/5 border border-white/10 rounded-lg">
              <div className="text-sm text-gray-400 mb-2">Current Settings:</div>
              <div className="text-white text-sm">
                <div>{timerMode === 'countdown' ? '⏱️ Timer' : '⏰ Stopwatch'} • {studyMethod === 'pomodoro' ? 'Pomodoro' : 'Continuous'}</div>
                {studyMethod === 'pomodoro' && (
                  <div className="text-xs text-gray-400">{pomodoroSessions} sessions</div>
                )}
                {studyMethod === 'continuous' && timerMode === 'countdown' && (
                  <div className="text-xs text-gray-400">{customMinutes} minutes</div>
                )}
              </div>
            </div>

            {/* Preset Name Input */}
            <div className="mb-6">
              <label className="block text-sm font-medium mb-2 text-white">Preset Name</label>
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && presetName.trim()) {
                    savePreset(presetName.trim(), true); // Auto-load and close dialogs
                  }
                }}
                placeholder="e.g., Deep Work, Quick Study, etc."
                className="w-full px-3 py-2 bg-white/5 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:border-purple-400 transition-colors"
                autoFocus
              />
            </div>

            {/* Action Buttons */}
            <div className="flex justify-between">
              <button
                onClick={() => {
                  setShowPresetDialog(false);
                  setPresetName('');
                }}
                className="px-4 py-2 border border-white/20 text-gray-300 hover:text-white hover:border-white/40 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (presetName.trim()) {
                    savePreset(presetName.trim(), true); // Auto-load and close dialogs
                  }
                }}
                disabled={!presetName.trim()}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white rounded-lg transition-colors"
              >
                Save & Load Preset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* My Presets Manager Dialog */}
      {showPresetsManager && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowPresetsManager(false);
            }
          }}
        >
          <div className="bg-black border border-white/20 rounded-xl p-6 max-w-lg w-full mx-4 shadow-2xl max-h-[80vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-white">My Presets</h2>
              <button
                onClick={() => setShowPresetsManager(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <Clock className="w-5 h-5" />
              </button>
            </div>

            {/* Presets List */}
            <div className="flex-1 overflow-y-auto">
              {savedPresets.length === 0 ? (
                <div className="text-center text-gray-400 py-8">
                  <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No presets saved yet</p>
                  <p className="text-sm">Create presets in Settings to save your favorite configurations</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {savedPresets.map((preset) => (
                    <div key={preset.id} className={`bg-white/5 border rounded-lg p-4 ${
                      activePreset && activePreset.id === preset.id
                        ? 'border-blue-500 bg-blue-500/10'
                        : 'border-white/10'
                    }`}>
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <div className="text-white font-medium">{preset.name}</div>
                            {activePreset && activePreset.id === preset.id && (
                              <span className="px-2 py-1 bg-blue-500 text-white text-xs rounded-full">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="text-sm text-gray-400 flex items-center space-x-2 mt-1">
                            <span>{preset.timerMode === 'countdown' ? '⏱️ Timer' : '⏰ Stopwatch'}</span>
                            <span>•</span>
                            <span>{preset.studyMethod === 'pomodoro' ? 'Pomodoro' : 'Continuous'}</span>
                            {preset.studyMethod === 'pomodoro' && (
                              <>
                                <span>•</span>
                                <span>{preset.pomodoroSessions} sessions</span>
                              </>
                            )}
                            {preset.studyMethod === 'continuous' && preset.timerMode === 'countdown' && (
                              <>
                                <span>•</span>
                                <span>{preset.customMinutes} min</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-end space-x-3">
                        <button
                          onClick={() => {
                            loadPreset(preset, true); // Show toast notification
                            setShowPresetsManager(false);
                          }}
                          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors text-sm"
                        >
                          Load
                        </button>
                        <button
                          onClick={() => deletePreset(preset.id)}
                          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors text-sm"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex justify-between items-center mt-6 pt-4 border-t border-white/10">
              <div className="text-xs text-gray-400">
                {savedPresets.length} preset{savedPresets.length !== 1 ? 's' : ''} saved
              </div>
              <button
                onClick={() => setShowPresetsManager(false)}
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* History Dialog Popup */}
      {showHistory && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowHistory(false);
            }
          }}
        >
          <div className="bg-black border border-white/20 rounded-xl p-6 max-w-lg w-full mx-4 shadow-2xl max-h-[80vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-white">Session History</h2>
              <button
                onClick={() => setShowHistory(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <History className="w-5 h-5" />
              </button>
            </div>

            {/* Session History List */}
            <div className="flex-1 overflow-y-auto">
              {sessionHistory.length === 0 ? (
                <div className="text-center text-gray-400 py-8">
                  <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No sessions yet</p>
                  <p className="text-sm">Complete a timer session to see history</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {sessionHistory.map((session) => (
                    <div key={session.id} className="bg-white/5 border border-white/10 rounded-lg p-3">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <span className="text-white text-sm font-medium">
                            {session.completed ? '✅' : '⏹️'} {session.method === 'pomodoro' ? 'Pomodoro' : 'Focus'} Session
                          </span>
                          {session.preset && (
                            <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded">
                              {session.preset}
                            </span>
                          )}
                        </div>
                        <button
                          onClick={() => setExpandedSession(expandedSession === session.id ? null : session.id)}
                          className="text-xs text-gray-400 hover:text-white transition-colors"
                        >
                          {expandedSession === session.id ? 'Hide' : 'Details'}
                        </button>
                      </div>

                      <div className="text-xs text-gray-400 flex items-center space-x-2 mb-2">
                        <span>{session.mode === 'countdown' ? '⏱️ Timer' : '⏰ Stopwatch'}</span>
                        <span>•</span>
                        <span>{new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        <span>→</span>
                        <span>{session.endTime ? new Date(session.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Running'}</span>
                        <span>•</span>
                        <span>{Math.floor(session.duration / 60000)}m {Math.floor((session.duration % 60000) / 1000)}s</span>
                      </div>

                      {/* Expanded Details */}
                      {expandedSession === session.id && (
                        <div className="mt-3 pt-3 border-t border-white/10">
                          <div className="text-xs text-gray-300 space-y-1">
                            <div>Status: {session.completed ? 'Completed' : 'Stopped'}</div>
                            {session.mode === 'countdown' && (
                              <div>Time: {Math.floor(session.initialTime / 60)}:{(session.initialTime % 60).toString().padStart(2, '0')} → {Math.floor(session.finalTime / 60)}:{(session.finalTime % 60).toString().padStart(2, '0')}</div>
                            )}
                            {session.events.length > 0 && (
                              <div className="mt-2">
                                <div className="text-gray-400 mb-1">Events:</div>
                                {session.events.map((event, idx) => (
                                  <div key={idx} className="text-xs text-gray-500 ml-2">
                                    {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} - {event.type.replace('_', ' ')}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Clear History Button */}
            {sessionHistory.length > 0 && (
              <div className="flex justify-between mt-6 pt-4 border-t border-white/10">
                <button
                  onClick={() => setSessionHistory([])}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors text-sm"
                >
                  Clear History
                </button>
                <button
                  onClick={() => setShowHistory(false)}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}



      {/* Fullscreen Exit Button - Top Left Arrow Circle */}
      {isFullscreen && (
        <div className="fixed top-4 left-4 z-50">
          <button
            onClick={() => document.exitFullscreen()}
            className="w-10 h-10 sm:w-12 sm:h-12 bg-black/50 hover:bg-black/70 border border-white/20 rounded-full flex items-center justify-center text-white transition-all duration-200"
            title="Exit Fullscreen"
          >
            <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
      )}

      {/* Main Timer Display */}
      <div className={`flex-1 flex flex-col items-center px-3 sm:px-6 ${
        isFullscreen ? 'justify-center pt-8 sm:pt-16' : 'justify-center'
      }`}>


        {/* Mode Indicator - Smaller in fullscreen */}
        <div className={`${isFullscreen ? 'mb-1 sm:mb-2' : 'mb-2 sm:mb-4'} flex items-center justify-center space-x-2 sm:space-x-3`}>
          <div className={`px-2 sm:px-3 py-1 sm:py-1.5 rounded-full font-medium ${
            isFullscreen ? 'text-xs' : 'text-xs'
          } ${
            timerMode === 'countdown'
              ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
              : 'bg-green-500/20 text-green-400 border border-green-500/30'
          }`}>
            {activePreset
              ? `📋 ${activePreset.name}`
              : (timerMode === 'countdown' ? '⏱️ Timer Mode' : '⏰ Stopwatch Mode')
            }
          </div>

          {/* Pomodoro Session Indicator */}
          {studyMethod === 'pomodoro' && timerMode === 'countdown' && (
            <div className="px-3 py-1.5 rounded-full text-xs font-medium bg-purple-500/20 text-purple-400 border border-purple-500/30">
              Session {currentSession}/{pomodoroSessions}
            </div>
          )}
        </div>

        {/* Digital Clock Display - Massive in Fullscreen */}
        <div className={`${isFullscreen ? 'mb-4 sm:mb-8 px-2 sm:px-4' : 'mb-6 sm:mb-12'}`}>
          <div className="text-center">
            <div className={`font-mono font-bold text-white leading-none select-none ${
              isFullscreen
                ? 'text-[6rem] sm:text-[8rem] md:text-[12rem] lg:text-[16rem] xl:text-[20rem] tracking-tight'
                : 'text-[3rem] sm:text-[4rem] md:text-[6rem] lg:text-[8rem] xl:text-[10rem] tracking-wider'
            }`}>
              {formatTime(getDisplayTime())}
            </div>
            {!isFullscreen && (
              <div className={`text-gray-400 text-sm sm:text-base mt-2`}>
                {timerMode === 'countdown'
                  ? studyMethods[studyMethod].name
                  : 'Free Study Session'
                }
              </div>
            )}
          </div>
        </div>

        {/* Control Buttons - Smaller in Fullscreen */}
        <div className={`flex items-center ${isFullscreen ? 'space-x-3 sm:space-x-4' : 'space-x-3 sm:space-x-6'}`}>
          {!isRunning ? (
            <button
              onClick={startTimer}
              disabled={timerMode === 'countdown' && timeLeft === 0}
              className={`flex items-center justify-center bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-full transition-colors shadow-lg ${
                isFullscreen ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-12 h-12 sm:w-16 sm:h-16'
              }`}
            >
              <Play className={`ml-1 ${isFullscreen ? 'w-6 h-6 sm:w-7 sm:h-7' : 'w-6 h-6 sm:w-8 sm:h-8'}`} />
            </button>
          ) : (
            <button
              onClick={pauseTimer}
              className={`flex items-center justify-center bg-yellow-600 hover:bg-yellow-700 rounded-full transition-colors shadow-lg ${
                isFullscreen ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-12 h-12 sm:w-16 sm:h-16'
              }`}
            >
              <Pause className={isFullscreen ? 'w-6 h-6 sm:w-7 sm:h-7' : 'w-6 h-6 sm:w-8 sm:h-8'} />
            </button>
          )}

          <button
            onClick={stopTimer}
            className={`flex items-center justify-center bg-red-600 hover:bg-red-700 rounded-full transition-colors shadow-lg ${
              isFullscreen ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-12 h-12 sm:w-16 sm:h-16'
            }`}
          >
            <Square className={isFullscreen ? 'w-6 h-6 sm:w-7 sm:h-7' : 'w-6 h-6 sm:w-8 sm:h-8'} />
          </button>

          <button
            onClick={resetTimer}
            className={`flex items-center justify-center bg-gray-600 hover:bg-gray-700 rounded-full transition-colors shadow-lg ${
              isFullscreen ? 'w-12 h-12 sm:w-14 sm:h-14' : 'w-12 h-12 sm:w-16 sm:h-16'
            }`}
          >
            <RotateCcw className={isFullscreen ? 'w-6 h-6 sm:w-7 sm:h-7' : 'w-6 h-6 sm:w-8 sm:h-8'} />
          </button>
        </div>

        {/* Session Info - Hidden on mobile and fullscreen */}
        {!isFullscreen && (
          <div className="mt-4 sm:mt-8 text-center text-gray-400 hidden sm:block">
            <p className="text-xs sm:text-sm">
              {timerMode === 'countdown' && timeLeft === 0
                ? 'Session Complete! 🎉'
                : isRunning
                  ? `${timerMode === 'countdown' ? 'Timer' : 'Stopwatch'} is running...`
                  : `Ready to start your ${timerMode === 'countdown' ? 'timer' : 'stopwatch'} session`
              }
            </p>
          </div>
        )}
      </div>

      {/* Toast Notifications */}
      <Toast
        message={toast.message}
        type={toast.type}
        isVisible={toast.show}
        onClose={() => setToast({ show: false, message: '', type: 'success' })}
        duration={3000}
      />
    </div>
  );
};

export default FocusMode;

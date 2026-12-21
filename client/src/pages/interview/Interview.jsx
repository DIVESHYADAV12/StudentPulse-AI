import React, { useState, useEffect, useRef } from 'react';
import { PageContainer } from '../../components/layout/PageContainer';
import {
  PageHeader,
  Card,
  SectionTitle,
  Badge,
  Button,
  EmptyState,
  Select,
  PageSkeleton,
  useToast,
} from '../../components/ui';
import api from '../../services/api';
import {
  BrainCircuit,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  Award,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Send,
  MessageSquare,
  ShieldAlert,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Zap,
  Radio,
  Compass,
  Check,
  Clock,
  Play,
  Eye,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

const ROLE_OPTIONS = [
  'Full-Stack Developer',
  'Backend Developer',
  'Frontend Developer',
  'DevOps Engineer',
  'Data Scientist',
  'Mobile Developer',
];

const INTERVIEW_TYPE_OPTIONS = [
  { value: 'technical', label: 'Technical Architecture & Coding' },
  { value: 'behavioral', label: 'Behavioral (STAR Method)' },
];

const DIFFICULTY_OPTIONS = [
  { value: 'entry_level', label: 'Entry Level (College Grad)' },
  { value: 'mid_level', label: 'Mid Level (1-3 yrs)' },
  { value: 'senior', label: 'Senior Level' },
];

const STATUS_META = {
  completed: { label: 'Completed', variant: 'forest' },
  in_progress: { label: 'In progress', variant: 'amber' },
};

const TYPE_LABELS = {
  technical: 'Technical',
  behavioral: 'Behavioral',
};

const DIFFICULTY_LABELS = {
  entry_level: 'Entry Level',
  mid_level: 'Mid Level',
  senior: 'Senior Level',
};

const formatEnum = (val, map) => {
  if (!val) return '';
  if (map && map[val]) return map[val];
  return String(val)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const formatDate = (iso) => {
  if (!iso) return 'Recent';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'Recent';
  }
};

export const Interview = () => {
  const { showToast } = useToast();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [session, setSession] = useState(null);
  const [starting, setStarting] = useState(false);
  const [loadingSessionId, setLoadingSessionId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Setup Form State
  const [targetRole, setTargetRole] = useState('Full-Stack Developer');
  const [interviewType, setInterviewType] = useState('technical');
  const [difficulty, setDifficulty] = useState('entry_level');
  const [questionCount, setQuestionCount] = useState(3);

  // Active Session State
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [showIdealAnswer, setShowIdealAnswer] = useState(false);

  // Voice Speech-to-Text State
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [micStatusMessage, setMicStatusMessage] = useState('');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);

  // Audio Text-to-Speech State
  const [isSpeakingQuestion, setIsSpeakingQuestion] = useState(false);
  const speechSynthesisSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // Backend AI Configuration State
  const [aiStatus, setAiStatus] = useState({
    configured: false,
    groq_configured: false,
    groq_model: 'qwen/qwen3.8-27b',
    active_provider: 'groq',
  });

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      setSpeechSupported(true);
    }
  }, []);

  useEffect(() => {
    fetchInitial();

    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const fetchInitial = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const [histRes, statusRes] = await Promise.all([
        api.get('/interview/user/history'),
        api.get('/auth/ai-status').catch(() => ({ data: null })),
      ]);
      setHistory(histRes.data || []);
      if (statusRes?.data) setAiStatus(statusRes.data);
    } catch (err) {
      console.error('Failed to load interview simulator', err);
      setLoadError('Unable to load interview simulator. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await api.get('/interview/user/history');
      setHistory(res.data || []);
    } catch (err) {
      console.error('Failed to refresh interview history', err);
    }
  };

  const startListening = async () => {
    if (isSpeakingQuestion && speechSynthesisSupported) {
      window.speechSynthesis.cancel();
      setIsSpeakingQuestion(false);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      audioChunksRef.current = [];

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : 'audio/webm',
      });

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
          streamRef.current = null;
        }

        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        audioChunksRef.current = [];

        if (audioBlob.size < 100) {
          setMicStatusMessage('No audio captured. Speak closer to your microphone and try again.');
          return;
        }

        setIsTranscribing(true);
        setMicStatusMessage('Transcribing your speech with Groq Whisper AI...');

        try {
          const formData = new FormData();
          formData.append('audio', audioBlob, 'recording.webm');

          const res = await api.post('/interview/transcribe', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });

          const transcribedText = res.data.text || '';
          if (transcribedText.trim()) {
            setCurrentAnswer((prev) => {
              const existing = prev.trim();
              return existing ? `${existing} ${transcribedText.trim()}` : transcribedText.trim();
            });
            setMicStatusMessage('Voice converted to text. Verify or edit before submitting.');
          } else {
            setMicStatusMessage('Could not detect speech. Please try again and speak clearly.');
          }
        } catch (err) {
          console.error('Transcription error:', err);
          setMicStatusMessage('Transcription failed. You can still type your response below.');
        } finally {
          setIsTranscribing(false);
        }
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start(1000);
      setIsListening(true);
      setMicStatusMessage('Recording... Speak naturally and click "Done Speaking" when finished.');
    } catch (err) {
      console.error('Microphone access error:', err);
      setMicStatusMessage('Microphone permission denied. Allow mic access in browser settings or type your answer.');
    }
  };

  const stopListening = () => {
    setIsListening(false);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {}
    } else if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const toggleListening = () => {
    if (isListening) stopListening();
    else startListening();
  };

  const toggleSpeakQuestion = (text) => {
    if (!speechSynthesisSupported) return;
    if (isSpeakingQuestion) {
      window.speechSynthesis.cancel();
      setIsSpeakingQuestion(false);
    } else {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      utterance.pitch = 1.0;
      utterance.onend = () => setIsSpeakingQuestion(false);
      utterance.onerror = () => setIsSpeakingQuestion(false);
      setIsSpeakingQuestion(true);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleStartInterview = async (e) => {
    e.preventDefault();
    try {
      setStarting(true);
      const res = await api.post('/interview/start', {
        target_role: targetRole,
        interview_type: interviewType,
        difficulty,
        question_count: questionCount,
      });
      setSession(res.data);
      setCurrentAnswer('');
      setMicStatusMessage('');
      setShowIdealAnswer(false);
    } catch (err) {
      console.error('Failed to start interview', err);
      showToast({
        message: 'Could not start mock interview session. Please try again.',
        type: 'error',
      });
    } finally {
      setStarting(false);
    }
  };

  const handleOpenHistorySession = async (historyItem) => {
    try {
      setLoadingSessionId(historyItem.id);
      const res = await api.get(`/interview/${historyItem.id}`);
      const loaded = res.data;
      // Jump to first unanswered question if in_progress
      if (loaded.status !== 'completed' && loaded.questions?.length) {
        const firstUnanswered = loaded.questions.findIndex(
          (q) => q.score === null || q.score === undefined
        );
        loaded.current_index = firstUnanswered >= 0 ? firstUnanswered : 0;
      }
      setSession(loaded);
      setCurrentAnswer('');
      setMicStatusMessage('');
      setShowIdealAnswer(false);
    } catch (err) {
      console.error('Failed to load session', err);
      showToast({ message: 'Could not open that interview session.', type: 'error' });
    } finally {
      setLoadingSessionId(null);
    }
  };

  const handleSubmitAnswer = async (e) => {
    e.preventDefault();
    if (!currentAnswer.trim() || !session) return;

    stopListening();
    if (isSpeakingQuestion && speechSynthesisSupported) {
      window.speechSynthesis.cancel();
      setIsSpeakingQuestion(false);
    }

    const currentQ = session.questions[session.current_index];

    try {
      setSubmitting(true);
      const res = await api.post(`/interview/${session.id}/submit-answer`, {
        question_id: currentQ.id,
        user_answer: currentAnswer.trim(),
      });
      setSession(res.data);
      setShowIdealAnswer(false);
    } catch (err) {
      console.error('Failed to evaluate answer', err);
      showToast({ message: err.response?.data?.detail || 'AI is temporarily unavailable. Your answer is kept; please retry.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextQuestion = () => {
    stopListening();
    if (isSpeakingQuestion && speechSynthesisSupported) {
      window.speechSynthesis.cancel();
      setIsSpeakingQuestion(false);
    }

    if (session && session.current_index < session.questions.length - 1) {
      setSession((prev) => ({
        ...prev,
        current_index: prev.current_index + 1,
      }));
    }

    setCurrentAnswer('');
    setMicStatusMessage('');
    setShowIdealAnswer(false);
  };

  const handleFinishOrReset = () => {
    stopListening();
    if (isSpeakingQuestion && speechSynthesisSupported) {
      window.speechSynthesis.cancel();
      setIsSpeakingQuestion(false);
    }
    setSession(null);
    setCurrentAnswer('');
    setMicStatusMessage('');
    fetchHistory();
  };

  const aiStatusBadge = aiStatus.groq_configured ? (
    <Badge variant="forest" size="md" icon={Zap} className="whitespace-nowrap">
      Groq AI Evaluator Active
    </Badge>
  ) : (
    <Badge
      variant="amber"
      size="md"
      icon={AlertCircle}
      className="whitespace-nowrap"
      title="Configure GROQ_API_KEY in server/.env"
    >
      Groq Key Missing
    </Badge>
  );

  if (loading) {
    return <PageSkeleton cards={2} />;
  }

  if (loadError) {
    return (
      <PageContainer className="py-10">
        <Card className="max-w-lg mx-auto">
          <EmptyState
            icon={AlertTriangle}
            title="Could not load Interview Prep"
            description={loadError}
            action={
              <Button onClick={fetchInitial} size="sm">
                <RefreshCw className="w-4 h-4" /> Retry
              </Button>
            }
          />
        </Card>
      </PageContainer>
    );
  }

  // Active or Completed Interview Session View
  if (session) {
    const isCompleted = session.status === 'completed';
    const currentQ = session.questions[session.current_index] || session.questions[0];
    const isAnswered = currentQ?.score !== null && currentQ?.score !== undefined;
    const isFlagged = isAnswered && currentQ?.score <= 1;

    return (
      <PageContainer className="py-6 sm:py-8 space-y-6">
        <PageHeader
          eyebrow={`${formatEnum(session.interview_type, TYPE_LABELS)} • ${formatEnum(
            session.difficulty,
            DIFFICULTY_LABELS
          )}`}
          eyebrowIcon={BrainCircuit}
          title={`${session.target_role} Simulation`}
          action={
            <div className="flex items-center gap-3 flex-wrap">
              {aiStatusBadge}
              <Button variant="outline" size="sm" onClick={handleFinishOrReset}>
                Exit Session
              </Button>
            </div>
          }
        />

        {isCompleted ? (
          <div className="space-y-6">
            {/* Completion Banner */}
            <Card variant="tinted" padding="p-6 sm:p-8" className="border-forest-200">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-line">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-card bg-forest-900 text-white flex items-center justify-center shrink-0 shadow-card">
                    <Award className="w-7 h-7 text-forest-300" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <Badge variant="forest" size="xs">
                        Evaluation Debrief Complete
                      </Badge>
                      <span className="text-xs text-ink-muted font-semibold">
                        {session.target_role} • {formatEnum(session.difficulty, DIFFICULTY_LABELS)}
                      </span>
                    </div>
                    <h2 className="text-2xl font-extrabold text-ink-primary">
                      End-of-Round Hiring Decision
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-4 bg-surface p-3.5 rounded-card border border-line shadow-soft self-start md:self-auto">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted block">
                      Hiring Verdict
                    </span>
                    <Badge
                      variant={
                        session.hiring_verdict === 'Strong Hire' || session.hiring_verdict === 'Hire'
                          ? 'forest'
                          : session.hiring_verdict === 'Lean Hire'
                          ? 'amber'
                          : 'danger'
                      }
                      size="sm"
                      className="mt-1"
                    >
                      {session.hiring_verdict || (session.overall_score >= 70 ? 'Hire' : 'Needs Development')}
                    </Badge>
                  </div>
                  <div className="h-10 w-px bg-line" />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted block">
                      Score
                    </span>
                    <span className="text-2xl font-black text-ink-primary tabular-nums">
                      {session.overall_score || 0}
                      <span className="text-xs text-ink-muted font-semibold">/100</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 p-3 rounded-control bg-forest-50 border border-forest-200 text-xs font-semibold text-forest-900 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-forest-700 shrink-0" aria-hidden="true" />
                  Performance credited toward your Career Readiness score.
                </span>
                <Badge variant="forest" size="xs">Updated</Badge>
              </div>
            </Card>

            {/* Executive Summary */}
            <Card padding="p-6 sm:p-8">
              <SectionTitle
                icon={BrainCircuit}
                title="Principal Staff Engineer & Hiring Manager Assessment"
                subtitle="Synthesized through Groq AI based on your answers and depth"
              />
              <div className="text-sm text-ink-primary leading-relaxed whitespace-pre-wrap">
                {session.summary_feedback}
              </div>
            </Card>

            {/* Strengths & Improvements */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card variant="forest" className="space-y-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-forest-700" aria-hidden="true" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-forest-900">
                    Demonstrated Strengths
                  </h3>
                </div>
                <ul className="space-y-2 text-xs text-forest-950">
                  {(session.key_strengths?.length > 0
                    ? session.key_strengths
                    : [
                        'Demonstrated core foundational concepts and terminology',
                        'Clear explanation structure on the initial scenario',
                      ]
                  ).map((st, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 bg-surface p-2.5 rounded-control border border-forest-200/70"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-forest-700 mt-1.5 shrink-0" />
                      <span>{st}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="bg-amber-50/40 border-amber-200 space-y-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-amber-700" aria-hidden="true" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                    Where You Need to Improve
                  </h3>
                </div>
                <ul className="space-y-2 text-xs text-amber-950">
                  {(session.key_improvements?.length > 0
                    ? session.key_improvements
                    : [
                        'Elaborate on production failure modes, rollback mechanisms, and telemetry',
                        'Quantify trade-offs (latency, memory, concurrency) rather than general statements',
                      ]
                  ).map((imp, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 bg-surface p-2.5 rounded-control border border-amber-200/70"
                    >
                      <ArrowRight className="w-3.5 h-3.5 text-amber-700 mt-0.5 shrink-0" aria-hidden="true" />
                      <span>{imp}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>

            {/* Veteran Advice */}
            {session.mentor_advice && (
              <Card variant="dark" padding="p-6 sm:p-8" className="space-y-4">
                <div className="flex items-center gap-2.5 pb-3 border-b border-white/15">
                  <div className="w-8 h-8 rounded-control bg-forest-800 text-forest-200 flex items-center justify-center">
                    <Compass className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Veteran Advice: What to Build &amp; Study Next
                    </h3>
                    <p className="text-[11px] text-white/75">
                      Actionable guidance for {session.target_role}
                    </p>
                  </div>
                </div>
                <div className="text-xs sm:text-sm text-white/90 leading-relaxed whitespace-pre-wrap">
                  {session.mentor_advice}
                </div>
              </Card>
            )}

            {/* Question Drill Review */}
            <Card className="space-y-4">
              <SectionTitle icon={MessageSquare} title="Detailed Question Drill Review" />
              <div className="space-y-3">
                {session.questions.map((q, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-control bg-surface-subtle border border-line text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold text-ink-primary">
                      <span>
                        Question {idx + 1}: {q.topic}
                      </span>
                      <Badge
                        variant={(q.score || 0) >= 7 ? 'forest' : (q.score || 0) >= 4 ? 'amber' : 'danger'}
                        shape="tag"
                        size="xs"
                      >
                        Score: {q.score || 0} / 10
                      </Badge>
                    </div>
                    <p className="text-ink-primary font-medium">{q.question_text}</p>
                    <div className="p-3 bg-surface rounded-control border border-line text-ink-secondary">
                      <span className="font-bold text-[10px] uppercase text-ink-muted block mb-0.5">
                        Your Response:
                      </span>
                      <p className="italic">{q.user_answer || 'No response recorded'}</p>
                    </div>
                    {q.feedback && (
                      <p className="text-ink-secondary">
                        <strong className="text-ink-primary">Panel Critique:</strong> {q.feedback}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Card>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-line">
              <Button variant="outline" onClick={handleFinishOrReset} className="w-full sm:w-auto">
                <RotateCcw className="w-4 h-4" aria-hidden="true" /> Practice Another Drill
              </Button>
              <Button to="/career-mentor" className="w-full sm:w-auto">
                <Compass className="w-4 h-4 text-forest-200" aria-hidden="true" /> Discuss Gaps with PulseMentor
              </Button>
            </div>
          </div>
        ) : (
          /* Active Question Step */
          <div className="space-y-6">
            <div className="flex items-center justify-between text-xs font-semibold text-ink-secondary">
              <span>
                Question {session.current_index + 1} of {session.questions.length}
              </span>
              <Badge variant="forest">{currentQ.topic}</Badge>
            </div>

            <div className="w-full h-2 rounded-pill bg-surface-muted overflow-hidden border border-line">
              <div
                className="h-full bg-forest-700 rounded-pill transition-all duration-300"
                style={{
                  width: `${
                    ((session.current_index + (isAnswered ? 1 : 0)) / session.questions.length) * 100
                  }%`,
                }}
              />
            </div>

            {/* Question Card */}
            <Card padding="p-6 sm:p-8" className="border-line-strong">
              <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
                <Badge variant="forest" shape="tag" size="xs" className="uppercase">
                  Live Scenario Question
                </Badge>

                {speechSynthesisSupported && (
                  <Button
                    variant={isSpeakingQuestion ? 'secondary' : 'outline'}
                    size="sm"
                    onClick={() => toggleSpeakQuestion(currentQ.question_text)}
                    aria-label={isSpeakingQuestion ? 'Stop reading question' : 'Read question aloud'}
                  >
                    {isSpeakingQuestion ? (
                      <>
                        <VolumeX className="w-3.5 h-3.5" aria-hidden="true" /> Stop Audio
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" aria-hidden="true" /> Read Aloud
                      </>
                    )}
                  </Button>
                )}
              </div>

              <h2 className="text-lg sm:text-xl font-bold text-ink-primary leading-relaxed">
                {currentQ.question_text}
              </h2>
            </Card>

            {!isAnswered ? (
              <Card>
                <form onSubmit={handleSubmitAnswer} className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="interview-answer-box"
                        className="text-xs font-bold uppercase tracking-wider text-ink-primary"
                      >
                        Your Spoken / Written Response
                      </label>
                      {isListening && (
                        <Badge variant="danger" size="xs" icon={Radio}>
                          Listening...
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      {speechSupported && (
                        <Button
                          variant={isListening ? 'danger' : 'secondary'}
                          size="sm"
                          onClick={toggleListening}
                          disabled={isTranscribing}
                        >
                          {isListening ? (
                            <>
                              <MicOff className="w-3.5 h-3.5" aria-hidden="true" /> Done Speaking
                            </>
                          ) : (
                            <>
                              <Mic className="w-3.5 h-3.5" aria-hidden="true" /> Speak Answer (Mic)
                            </>
                          )}
                        </Button>
                      )}
                      <span className="text-[11px] font-medium text-ink-muted tabular-nums">
                        {currentAnswer.trim().split(/\s+/).filter(Boolean).length} words
                      </span>
                    </div>
                  </div>

                  {micStatusMessage && (
                    <div
                      className={`p-2.5 rounded-control text-xs font-semibold flex items-center gap-2 border ${
                        isListening
                          ? 'bg-rose-50 text-rose-900 border-rose-200'
                          : 'bg-forest-50 text-forest-900 border-forest-200'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{micStatusMessage}</span>
                    </div>
                  )}

                  <textarea
                    id="interview-answer-box"
                    rows={6}
                    required
                    placeholder="Speak into your microphone or type your technical response here..."
                    value={currentAnswer}
                    onChange={(e) => setCurrentAnswer(e.target.value)}
                    className={`w-full p-4 rounded-control text-sm text-ink-primary focus:outline-none focus:ring-2 focus:ring-forest-600/30 leading-relaxed transition-all duration-150 ${
                      isListening
                        ? 'bg-rose-50/20 border-2 border-rose-400 focus:bg-surface'
                        : 'bg-surface-subtle border border-line-strong focus:bg-surface'
                    }`}
                  />

                  <div className="flex items-center justify-between gap-3 pt-2 flex-wrap">
                    <span className="text-xs text-ink-muted">
                      Review transcribed text before submitting. Off-topic or gibberish answers score 0.
                    </span>
                    <Button
                      type="submit"
                      loading={submitting}
                      disabled={submitting || !currentAnswer.trim()}
                      className="ml-auto"
                    >
                      {!submitting && <Send className="w-4 h-4" aria-hidden="true" />}
                      {submitting ? 'Evaluating with Groq AI...' : 'Submit Answer'}
                    </Button>
                  </div>
                </form>
              </Card>
            ) : (
              <Card
                padding="p-6 sm:p-8"
                className={`space-y-6 ${
                  isFlagged ? 'border-rose-300 bg-rose-50/20' : 'border-forest-200'
                }`}
              >
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-line flex-wrap">
                  <div className="flex items-center gap-2.5">
                    {isFlagged ? (
                      <ShieldAlert className="w-5 h-5 text-rose-600" aria-hidden="true" />
                    ) : (
                      <Sparkles className="w-5 h-5 text-forest-700" aria-hidden="true" />
                    )}
                    <h3 className="font-bold text-ink-primary text-base">
                      {isFlagged ? 'AI Evaluation — Response Rejected' : 'Groq AI Rubric Evaluation'}
                    </h3>
                  </div>

                  <Badge
                    variant={
                      currentQ.score >= 8 ? 'forest' : currentQ.score >= 5 ? 'amber' : 'danger'
                    }
                    size="md"
                  >
                    {currentQ.score} / 10 {isFlagged ? '• Failed' : ''}
                  </Badge>
                </div>

                {isFlagged && (
                  <div className="p-3.5 rounded-control bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-900 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      Zero marks awarded. Your response did not address the technical subject.
                    </span>
                  </div>
                )}

                <p className="text-sm text-ink-primary leading-relaxed font-medium">
                  {currentQ.feedback}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-control bg-forest-50 border border-forest-200">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-forest-900 mb-2">
                      Key Strengths
                    </h4>
                    {currentQ.strengths?.length > 0 ? (
                      <ul className="space-y-1.5 text-xs text-forest-950">
                        {currentQ.strengths.map((s, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-forest-700 mt-0.5 shrink-0" aria-hidden="true" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-ink-muted italic">None identified for this response.</p>
                    )}
                  </div>

                  <div className="p-4 rounded-control bg-amber-50 border border-amber-200">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 mb-2">
                      Areas to Sharpen
                    </h4>
                    <ul className="space-y-1.5 text-xs text-amber-950">
                      {currentQ.improvements?.map((imp, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <ArrowRight className="w-3.5 h-3.5 text-amber-700 mt-0.5 shrink-0" aria-hidden="true" />
                          <span>{imp}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {currentQ.ideal_answer && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowIdealAnswer(!showIdealAnswer)}
                      className="text-xs font-bold text-forest-800 hover:text-forest-950 inline-flex items-center gap-1.5"
                    >
                      {showIdealAnswer ? (
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      )}
                      {showIdealAnswer ? 'Hide Sample Model Answer' : 'Study Sample Model Answer'}
                    </button>

                    {showIdealAnswer && (
                      <div className="mt-3 p-4 rounded-control bg-surface-subtle border border-line text-xs text-ink-primary leading-relaxed">
                        {currentQ.ideal_answer}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 pt-4 border-t border-line flex-wrap">
                  <span className="text-xs text-ink-muted font-semibold">
                    Question {session.current_index + 1} of {session.questions.length} evaluated
                  </span>
                  <Button onClick={handleNextQuestion}>
                    {session.current_index < session.questions.length - 1 ? (
                      <>
                        Next Question <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        View Final Evaluation Debrief <Award className="w-4 h-4" aria-hidden="true" />
                      </>
                    )}
                  </Button>
                </div>
              </Card>
            )}
          </div>
        )}
      </PageContainer>
    );
  }

  // Interview Setup Screen
  return (
    <PageContainer className="py-6 sm:py-8 space-y-8">
      <PageHeader
        eyebrow="AI Interview Simulator"
        eyebrowIcon={BrainCircuit}
        title="Role-Specific Mock Interviews"
        subtitle="Simulate technical and behavioral rounds with voice speech recognition, strict Groq AI grading, and model answers."
        action={aiStatusBadge}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Setup Form Card */}
        <Card className="lg:col-span-2">
          <SectionTitle icon={BrainCircuit} title="Configure Interview Session" />

          <form onSubmit={handleStartInterview} className="space-y-5">
            <Select
              label="Target Role"
              value={targetRole}
              onChange={setTargetRole}
              options={ROLE_OPTIONS}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Interview Type"
                value={interviewType}
                onChange={setInterviewType}
                options={INTERVIEW_TYPE_OPTIONS}
              />

              <Select
                label="Seniority Level"
                value={difficulty}
                onChange={setDifficulty}
                options={DIFFICULTY_OPTIONS}
              />
            </div>

            <div>
              <span
                id="question-count-label"
                className="block text-xs font-bold uppercase tracking-wider text-ink-primary mb-2"
              >
                Questions per Drill
              </span>
              <div
                role="radiogroup"
                aria-labelledby="question-count-label"
                className="grid grid-cols-3 gap-3"
              >
                {[2, 3, 5].map((cnt) => {
                  const selected = questionCount === cnt;
                  return (
                    <button
                      key={cnt}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setQuestionCount(cnt)}
                      className={`h-11 rounded-control text-xs font-bold border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-forest-700 focus-visible:ring-offset-2 ${
                        selected
                          ? 'bg-forest-900 text-white border-forest-950 shadow-sm'
                          : 'bg-surface text-ink-primary border-line-strong hover:border-forest-500 hover:bg-surface-subtle'
                      }`}
                    >
                      {cnt} Questions
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-line space-y-3">
              <Button type="submit" size="lg" loading={starting} className="w-full">
                {!starting && <BrainCircuit className="w-4 h-4 text-forest-200" aria-hidden="true" />}
                {starting ? 'Generating Interview Session...' : 'Launch Live Mock Interview'}
              </Button>

              <p className="text-xs text-ink-muted flex items-center justify-center gap-1.5 text-center">
                <Mic className="w-3.5 h-3.5 text-forest-700 shrink-0" aria-hidden="true" />
                <span>
                  Voice answers use your browser microphone (optional — you can type anytime if mic access is off).
                </span>
              </p>
            </div>
          </form>
        </Card>

        {/* Sidebar Info & History */}
        <div className="space-y-6">
          <Card variant="forest" padding="p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-forest-900 mb-3 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-forest-700" aria-hidden="true" /> Interview Pro Tips
            </h2>
            <ul className="space-y-2 text-xs text-ink-secondary leading-relaxed">
              <li>
                • <strong className="text-ink-primary">Speak Continuously:</strong> Click &ldquo;Done Speaking&rdquo; to transcribe via Whisper AI.
              </li>
              <li>
                • <strong className="text-ink-primary">Review Before Submitting:</strong> Edit transcribed text freely before grading.
              </li>
              <li>
                • <strong className="text-ink-primary">Strict Evaluation:</strong> Off-topic or filler responses receive 0 marks.
              </li>
              <li>
                • <strong className="text-ink-primary">End-of-Round Debrief:</strong> Receive a hiring verdict and actionable study notes.
              </li>
            </ul>
          </Card>

          <Card padding="p-5">
            <SectionTitle
              icon={Clock}
              title="Past Practice History"
              divided={true}
              className="pb-3 mb-4"
            />

            {history.length === 0 ? (
              <EmptyState
                compact
                icon={BrainCircuit}
                title="No interview sessions yet"
                description="Launch your first mock drill to track scores and review feedback."
              />
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {history.slice(0, 6).map((h) => {
                  const statusInfo = STATUS_META[h.status] || {
                    label: formatEnum(h.status),
                    variant: 'neutral',
                  };
                  const isDone = h.status === 'completed';
                  const isLoadingThis = loadingSessionId === h.id;

                  return (
                    <div
                      key={h.id}
                      className="p-3.5 rounded-control bg-surface-subtle border border-line hover:border-forest-300 transition-all duration-150 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-ink-primary truncate">
                            {h.target_role}
                          </p>
                          <p className="text-[11px] text-ink-muted mt-0.5">
                            {formatEnum(h.interview_type, TYPE_LABELS)} • {formatDate(h.created_at)}
                          </p>
                        </div>
                        <Badge variant={statusInfo.variant} size="xs">
                          {statusInfo.label}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-line">
                        <span className="text-xs font-bold text-ink-primary tabular-nums">
                          Score:{' '}
                          <span className="text-forest-800">
                            {h.overall_score !== null && h.overall_score !== undefined
                              ? `${h.overall_score}/100`
                              : 'Pending'}
                          </span>
                        </span>

                        <Button
                          variant={isDone ? 'outline' : 'secondary'}
                          size="sm"
                          className="h-7 px-2.5 text-[11px]"
                          loading={isLoadingThis}
                          onClick={() => handleOpenHistorySession(h)}
                        >
                          {!isLoadingThis &&
                            (isDone ? (
                              <Eye className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <Play className="w-3 h-3" aria-hidden="true" />
                            ))}
                          {isDone ? 'Review' : 'Resume'}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      </div>
    </PageContainer>
  );
};

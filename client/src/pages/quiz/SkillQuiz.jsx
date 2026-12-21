import React, { useState, useEffect, useMemo } from 'react';
import confetti from 'canvas-confetti';
import api from '../../services/api';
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
import {
  Gamepad2,
  Sparkles,
  Flame,
  Trophy,
  Zap,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Lightbulb,
  Target,
  Clock,
  Plus,
  Award,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';

const DIFFICULTY_OPTIONS = [
  { value: 'beginner', label: 'Beginner — Fundamentals & Syntax' },
  { value: 'intermediate', label: 'Intermediate — Practical Scenarios' },
  { value: 'advanced', label: 'Advanced — Architecture & Edge Cases' },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

const guessCategory = (name) => {
  const n = (name || '').toLowerCase();
  if (['docker', 'kubernetes', 'git', 'linux', 'ci/cd', 'aws', 'gcp', 'cloud'].some((x) => n.includes(x))) {
    return 'tools';
  }
  if (['sql', 'postgres', 'mysql', 'mongo', 'redis', 'vector'].some((x) => n.includes(x))) {
    return 'databases';
  }
  if (['react', 'fastapi', 'tailwind', 'vue', 'django', 'node'].some((x) => n.includes(x))) {
    return 'frameworks';
  }
  if (['rest', 'system design', 'algorithm', 'machine learning', 'statistics', 'llm'].some((x) => n.includes(x))) {
    return 'core_cs';
  }
  return 'languages';
};

export const SkillQuiz = () => {
  const { showToast } = useToast();
  const [topicsData, setTopicsData] = useState({ target_role: '', stats: {}, topics: [] });
  const [history, setHistory] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Setup State
  const [selectedTopic, setSelectedTopic] = useState('Surprise Mix');
  const [difficulty, setDifficulty] = useState('intermediate');
  const [questionCount, setQuestionCount] = useState(5);
  const [starting, setStarting] = useState(false);

  // Active Session State
  const [session, setSession] = useState(null);
  const [viewIndex, setViewIndex] = useState(0);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  const [graduating, setGraduating] = useState(false);

  useEffect(() => {
    fetchLobbyData();
  }, []);

  const fetchLobbyData = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const [topicsRes, histRes, profileRes] = await Promise.all([
        api.get('/quiz/topics'),
        api.get('/quiz/history'),
        api.get('/profile').catch(() => ({ data: null })),
      ]);

      setTopicsData(topicsRes.data);
      setHistory(histRes.data || []);
      if (profileRes?.data) setProfile(profileRes.data);

      const firstGap = topicsRes.data?.topics?.find((t) => t.status === 'gap');
      if (firstGap) {
        setSelectedTopic(firstGap.name);
      } else if (topicsRes.data?.topics?.length > 0) {
        setSelectedTopic(topicsRes.data.topics[0].name);
      }
    } catch (err) {
      console.error('Failed to load quiz lobby', err);
      setLoadError('Unable to load AI Skill Quizzes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartQuiz = async (topicOverride) => {
    const topic = topicOverride || selectedTopic;
    try {
      setStarting(true);
      const res = await api.post('/quiz/start', {
        topic,
        difficulty,
        question_count: questionCount,
      });
      setSession(res.data);
      setViewIndex(0);
    } catch (err) {
      console.error('Failed to start quiz', err);
      showToast({ message: 'Could not launch quiz. Please retry.', type: 'error' });
    } finally {
      setStarting(false);
    }
  };

  const handleSelectOption = async (optionIdx) => {
    if (!session || submittingAnswer) return;
    const currentQ = session.questions[viewIndex];
    if (!currentQ || currentQ.user_answer_index !== null && currentQ.user_answer_index !== undefined) {
      return;
    }

    try {
      setSubmittingAnswer(true);
      const res = await api.post(`/quiz/${session.id}/answer`, {
        question_id: currentQ.id,
        selected_index: optionIdx,
      });
      const updatedSession = res.data;
      setSession(updatedSession);

      if (updatedSession.status === 'completed' && updatedSession.score_percent >= 60) {
        confetti({ particleCount: 80, spread: 75, origin: { y: 0.65 } });
      }
    } catch (err) {
      console.error('Failed to submit quiz answer', err);
      showToast({ message: 'Could not grade your answer. Please retry.', type: 'error' });
    } finally {
      setSubmittingAnswer(false);
    }
  };

  // Keyboard shortcuts 1-4 during active unanswered question
  useEffect(() => {
    if (!session || session.status === 'completed') return;
    const currentQ = session.questions[viewIndex];
    if (!currentQ || currentQ.user_answer_index !== null && currentQ.user_answer_index !== undefined) {
      return;
    }
    const onKey = (e) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (currentQ.options?.[idx] !== undefined) {
          handleSelectOption(idx);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [session, viewIndex, submittingAnswer]);

  const handleAdvanceQuestion = () => {
    if (!session) return;
    if (viewIndex < session.questions.length - 1) {
      setViewIndex((prev) => prev + 1);
    }
  };

  const handleExitToLobby = () => {
    setSession(null);
    setViewIndex(0);
    fetchLobbyData();
  };

  const profileSkillMap = useMemo(() => {
    const map = new Map();
    (profile?.skills || []).forEach((s) => {
      map.set(s.name.trim().toLowerCase(), s);
    });
    return map;
  }, [profile?.skills]);

  const handleGraduateTopic = async (topicName) => {
    if (!profile || !topicName || topicName.toLowerCase() === 'surprise mix') return;
    try {
      setGraduating(true);
      const existing = profileSkillMap.get(topicName.trim().toLowerCase());
      let updatedSkills;
      if (!existing) {
        updatedSkills = [
          ...(profile.skills || []),
          { name: topicName, category: guessCategory(topicName), proficiency: 'intermediate' },
        ];
      } else if (existing.proficiency === 'beginner') {
        updatedSkills = (profile.skills || []).map((s) =>
          s.name.toLowerCase() === topicName.trim().toLowerCase()
            ? { ...s, proficiency: 'intermediate' }
            : s
        );
      } else {
        return;
      }

      const res = await api.put('/profile', {
        education: profile.education,
        skills: updatedSkills,
        target_roles: profile.target_roles,
        github_username: profile.github_username,
        github_repos: profile.github_repos,
      });
      setProfile(res.data);
      confetti({ particleCount: 55, spread: 60, origin: { y: 0.7 } });
      showToast({
        message: `${topicName} updated in your Profile & Readiness Score recalculated!`,
        type: 'success',
      });
    } catch (err) {
      console.error('Failed to update profile skill', err);
      showToast({ message: 'Could not update skill in Profile.', type: 'error' });
    } finally {
      setGraduating(false);
    }
  };

  if (loading) {
    return <PageSkeleton cards={3} />;
  }

  if (loadError) {
    return (
      <PageContainer className="py-10">
        <Card className="max-w-lg mx-auto">
          <EmptyState
            icon={AlertTriangle}
            title="Could not load Skill Quiz Arena"
            description={loadError}
            action={
              <Button onClick={fetchLobbyData} size="sm">
                <RefreshCw className="w-4 h-4" /> Retry
              </Button>
            }
          />
        </Card>
      </PageContainer>
    );
  }

  // Active or Completed Quiz Session View
  if (session) {
    const allAnswered = session.questions.every(
      (q) => q.user_answer_index !== null && q.user_answer_index !== undefined
    );
    const showResults = session.status === 'completed' && allAnswered && viewIndex >= session.questions.length - 1 && (session.questions[viewIndex]?.user_answer_index !== null && session.questions[viewIndex]?.user_answer_index !== undefined);

    // Wait: let user read the last question's explanation before clicking "Finish & See Results"!
    const currentQ = session.questions[viewIndex] || session.questions[0];
    const currentAnswered =
      currentQ?.user_answer_index !== null && currentQ?.user_answer_index !== undefined;
    const isLastQuestion = viewIndex === session.questions.length - 1;

    if (session.status === 'completed' && viewIndex >= session.questions.length) {
      const passed = session.score_percent >= 60;
      const canClaimSkill =
        session.score_percent >= 70 &&
        session.topic.toLowerCase() !== 'surprise mix' &&
        (!profileSkillMap.has(session.topic.toLowerCase()) ||
          profileSkillMap.get(session.topic.toLowerCase())?.proficiency === 'beginner');

      return (
        <PageContainer className="py-6 sm:py-8 space-y-6">
          <PageHeader
            eyebrow="Quiz Complete"
            eyebrowIcon={Trophy}
            title={`${session.topic} Challenge Results`}
            action={
              <Button variant="outline" size="sm" onClick={handleExitToLobby}>
                Back to Quiz Lobby
              </Button>
            }
          />

          <Card variant="tinted" padding="p-6 sm:p-8" className="border-forest-200">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div
                  className={`w-16 h-16 rounded-card flex items-center justify-center shrink-0 shadow-card ${
                    passed ? 'bg-forest-800 text-white' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  <Trophy className="w-8 h-8" aria-hidden="true" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <Badge variant={passed ? 'forest' : 'amber'} size="sm">
                      {session.badge_earned || 'Challenge Complete'}
                    </Badge>
                    <Badge variant="cream" size="xs" className="capitalize">
                      {session.difficulty}
                    </Badge>
                  </div>
                  <h2 className="text-2xl font-extrabold text-ink-primary">
                    {session.correct_count} of {session.questions.length} Correct ({Math.round(session.score_percent)}%)
                  </h2>
                  <p className="text-xs text-ink-secondary mt-1">
                    {passed
                      ? 'Strong command of the core concepts! Keep the momentum going.'
                      : 'Good practice run — review the explanations below and try again to unlock Skill Verified!'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 shrink-0">
                <div className="p-3 rounded-control bg-surface border border-line text-center">
                  <span className="text-[10px] font-bold uppercase text-ink-muted block">Score</span>
                  <span className="text-xl font-black text-forest-800 tabular-nums">
                    {Math.round(session.score_percent)}%
                  </span>
                </div>
                <div className="p-3 rounded-control bg-surface border border-line text-center">
                  <span className="text-[10px] font-bold uppercase text-ink-muted block">XP Earned</span>
                  <span className="text-xl font-black text-amber-700 tabular-nums">
                    +{session.xp_earned}
                  </span>
                </div>
                <div className="p-3 rounded-control bg-surface border border-line text-center">
                  <span className="text-[10px] font-bold uppercase text-ink-muted block">Best Streak</span>
                  <span className="text-xl font-black text-ink-primary tabular-nums">
                    {session.streak_best}x
                  </span>
                </div>
              </div>
            </div>

            {canClaimSkill && (
              <div className="mt-6 pt-5 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-forest-50/70 p-4 rounded-control border border-forest-200">
                <div className="flex items-center gap-2.5">
                  <Sparkles className="w-5 h-5 text-forest-700 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-bold text-forest-950">
                      You scored {Math.round(session.score_percent)}% on {session.topic}!
                    </p>
                    <p className="text-[11px] text-forest-900">
                      {profileSkillMap.has(session.topic.toLowerCase())
                        ? `Upgrade ${session.topic} from Beginner to Intermediate in your Profile.`
                        : `Add ${session.topic} to your Verified Skills Inventory to boost Readiness.`}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  loading={graduating}
                  onClick={() => handleGraduateTopic(session.topic)}
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  {profileSkillMap.has(session.topic.toLowerCase())
                    ? `Upgrade ${session.topic}`
                    : `Add ${session.topic} to Profile`}
                </Button>
              </div>
            )}
          </Card>

          {/* Answer Review */}
          <Card>
            <SectionTitle icon={Lightbulb} title="Question-by-Question Review" />
            <div className="space-y-3">
              {session.questions.map((q, i) => (
                <div
                  key={q.id}
                  className={`p-4 rounded-control border text-xs space-y-2 ${
                    q.is_correct
                      ? 'bg-forest-50/40 border-forest-200'
                      : 'bg-rose-50/30 border-rose-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-ink-primary text-sm">
                      {i + 1}. {q.question}
                    </span>
                    <Badge variant={q.is_correct ? 'forest' : 'danger'} size="xs">
                      {q.is_correct ? 'Correct' : 'Missed'}
                    </Badge>
                  </div>
                  <p className="text-ink-secondary">
                    <strong>Your answer:</strong> {q.options[q.user_answer_index]}
                    {!q.is_correct && q.correct_index !== null && (
                      <>
                        {' '}
                        • <strong className="text-forest-800">Correct:</strong>{' '}
                        {q.options[q.correct_index]}
                      </>
                    )}
                  </p>
                  {q.explanation && (
                    <p className="text-ink-secondary bg-surface p-2.5 rounded-lg border border-line">
                      <strong>Why:</strong> {q.explanation}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </Card>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <Button variant="outline" onClick={handleExitToLobby} className="w-full sm:w-auto">
              Choose Another Topic
            </Button>
            <Button
              onClick={() => handleStartQuiz(session.topic)}
              loading={starting}
              className="w-full sm:w-auto"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" /> Play {session.topic} Again
            </Button>
          </div>
        </PageContainer>
      );
    }

    const progressPct = Math.round(
      ((viewIndex + (currentAnswered ? 1 : 0)) / session.questions.length) * 100
    );

    return (
      <PageContainer className="py-6 sm:py-8 space-y-6">
        <PageHeader
          eyebrow={session.ai_generated ? 'AI-Generated Quiz' : 'Curated Skill Challenge'}
          eyebrowIcon={Sparkles}
          title={`${session.topic} Quiz`}
          action={
            <div className="flex items-center gap-2.5 flex-wrap">
              <Badge variant="amber" size="md" icon={Zap} className="tabular-nums">
                {session.xp_earned} XP
              </Badge>
              {session.current_streak > 0 && (
                <Badge variant="danger" size="md" icon={Flame} className="tabular-nums">
                  {session.current_streak}x Streak
                </Badge>
              )}
              <Button variant="outline" size="sm" onClick={handleExitToLobby}>
                Exit Quiz
              </Button>
            </div>
          }
        />

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-ink-secondary">
            <span>
              Question {viewIndex + 1} of {session.questions.length}
            </span>
            <Badge variant="forest" size="xs">
              {currentQ.topic}
            </Badge>
          </div>
          <div className="w-full h-2.5 rounded-pill bg-surface-muted overflow-hidden border border-line">
            <div
              className="h-full bg-forest-700 rounded-pill transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Question Card */}
        <Card padding="p-6 sm:p-8" className="space-y-6">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-bold text-ink-primary leading-snug">
              {currentQ.question}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3" role="radiogroup" aria-label="Quiz options">
            {currentQ.options.map((opt, idx) => {
              const isSelected = currentQ.user_answer_index === idx;
              const isCorrectChoice = currentAnswered && currentQ.correct_index === idx;
              const isWrongSelected = currentAnswered && isSelected && !currentQ.is_correct;

              let styleClass =
                'bg-surface-subtle border-line-strong hover:border-forest-500 hover:bg-surface text-ink-primary';
              if (currentAnswered) {
                if (isCorrectChoice) {
                  styleClass = 'bg-forest-50 border-forest-600 text-forest-950 ring-1 ring-forest-600';
                } else if (isWrongSelected) {
                  styleClass = 'bg-rose-50 border-rose-500 text-rose-950 ring-1 ring-rose-500';
                } else {
                  styleClass = 'bg-surface-subtle border-line text-ink-muted opacity-75';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={currentAnswered || submittingAnswer}
                  onClick={() => handleSelectOption(idx)}
                  className={`w-full p-4 rounded-control border text-left flex items-center justify-between gap-3 transition-all duration-150 ${styleClass}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 border ${
                        isCorrectChoice
                          ? 'bg-forest-700 text-white border-forest-800'
                          : isWrongSelected
                          ? 'bg-rose-600 text-white border-rose-700'
                          : 'bg-surface text-ink-primary border-line-strong'
                      }`}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="text-sm font-semibold leading-snug">{opt}</span>
                  </div>

                  {isCorrectChoice && (
                    <CheckCircle2 className="w-5 h-5 text-forest-700 shrink-0" aria-hidden="true" />
                  )}
                  {isWrongSelected && (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          {!currentAnswered && (
            <p className="text-[11px] text-ink-muted text-center">
              Tip: Press keys <kbd className="px-1.5 py-0.5 rounded bg-surface-muted border border-line font-mono">1</kbd>–<kbd className="px-1.5 py-0.5 rounded bg-surface-muted border border-line font-mono">4</kbd> or click an option to lock in your answer.
            </p>
          )}

          {/* Instant Feedback & Fun Fact */}
          {currentAnswered && (
            <div className="space-y-3 pt-4 border-t border-line">
              <div
                className={`p-4 rounded-control border ${
                  currentQ.is_correct
                    ? 'bg-forest-50/70 border-forest-200 text-forest-950'
                    : 'bg-amber-50/70 border-amber-200 text-amber-950'
                }`}
              >
                <p className="text-xs font-extrabold uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  {currentQ.is_correct ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-forest-700" aria-hidden="true" />
                      Spot on! +{20 + Math.max(0, session.current_streak - 1) * 5} XP
                    </>
                  ) : (
                    <>
                      <Lightbulb className="w-4 h-4 text-amber-700" aria-hidden="true" />
                      Good try! Here&apos;s why:
                    </>
                  )}
                </p>
                <p className="text-xs leading-relaxed font-medium">{currentQ.explanation}</p>
              </div>

              {currentQ.fun_fact && (
                <div className="p-3.5 rounded-control bg-surface-subtle border border-line text-xs text-ink-secondary flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-forest-700 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    <strong className="text-ink-primary">Did you know?</strong> {currentQ.fun_fact}
                  </span>
                </div>
              )}

              <div className="flex justify-end pt-2">
                {!isLastQuestion ? (
                  <Button onClick={handleAdvanceQuestion}>
                    Next Question <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Button>
                ) : (
                  <Button onClick={() => setViewIndex(session.questions.length)}>
                    View Final Results <Trophy className="w-4 h-4" aria-hidden="true" />
                  </Button>
                )}
              </div>
            </div>
          )}
        </Card>
      </PageContainer>
    );
  }

  // Lobby View
  const stats = topicsData.stats || {};
  const topicOptions = (topicsData.topics || []).map((t) => ({
    value: t.name,
    label:
      t.status === 'gap'
        ? `${t.name} (Gap Target)`
        : t.status === 'in_profile'
        ? `${t.name} (In Profile)`
        : t.name,
  }));

  const gapTopics = (topicsData.topics || []).filter((t) => t.status === 'gap');

  return (
    <PageContainer className="py-6 sm:py-8 space-y-8">
      <PageHeader
        eyebrow="Interactive Learning & Verification"
        eyebrowIcon={Gamepad2}
        title="AI Skill Quiz Arena"
        subtitle={`Test your knowledge on ${topicsData.target_role || 'your target role'} concepts with quick AI-crafted challenges, streaks, and XP.`}
        action={
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="amber" size="md" icon={Zap} className="tabular-nums">
              {stats.total_xp || 0} Total XP
            </Badge>
            <Badge variant="forest" size="md" icon={Trophy} className="tabular-nums">
              {stats.completed_quizzes || 0} Completed
            </Badge>
            <Badge variant="danger" size="md" icon={Flame} className="tabular-nums">
              {stats.best_streak || 0}x Best Streak
            </Badge>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Main Quiz Launcher + Quick Gap Picks */}
        <div className="lg:col-span-2 space-y-6">
          {gapTopics.length > 0 && (
            <Card variant="forest">
              <SectionTitle
                icon={Target}
                title="Recommended Gap Challenges"
                subtitle="Score 70%+ on a missing skill quiz to add it straight to your Profile"
              />
              <div className="flex flex-wrap gap-2.5">
                {gapTopics.map((t) => {
                  const isActive = selectedTopic === t.name;
                  return (
                    <button
                      key={t.name}
                      type="button"
                      onClick={() => setSelectedTopic(t.name)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-control text-xs font-bold border transition-all duration-150 ${
                        isActive
                          ? 'bg-forest-900 text-white border-forest-950 shadow-sm'
                          : 'bg-surface text-ink-primary border-line-strong hover:border-forest-500'
                      }`}
                    >
                      <span>{t.name}</span>
                      {t.verified ? (
                        <Badge variant="forest" size="xs">Verified</Badge>
                      ) : (
                        <Badge variant="amber" size="xs">Gap</Badge>
                      )}
                    </button>
                  );
                })}
              </div>
            </Card>
          )}

          <Card>
            <SectionTitle icon={Sparkles} title="Configure Your Quiz" />

            <div className="space-y-5">
              <Select
                label="Skill Topic"
                value={selectedTopic}
                onChange={setSelectedTopic}
                options={topicOptions}
              />

              <Select
                label="Difficulty Level"
                value={difficulty}
                onChange={setDifficulty}
                options={DIFFICULTY_OPTIONS}
              />

              <div>
                <span
                  id="quiz-count-label"
                  className="block text-xs font-bold uppercase tracking-wider text-ink-primary mb-2"
                >
                  Number of Questions
                </span>
                <div
                  role="radiogroup"
                  aria-labelledby="quiz-count-label"
                  className="grid grid-cols-3 gap-3"
                >
                  {[3, 5, 7].map((cnt) => {
                    const active = questionCount === cnt;
                    return (
                      <button
                        key={cnt}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setQuestionCount(cnt)}
                        className={`h-11 rounded-control text-xs font-bold border transition-all duration-150 ${
                          active
                            ? 'bg-forest-900 text-white border-forest-950 shadow-sm'
                            : 'bg-surface text-ink-primary border-line-strong hover:border-forest-500'
                        }`}
                      >
                        {cnt} Questions
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-line flex flex-col sm:flex-row gap-3">
                <Button
                  size="lg"
                  loading={starting}
                  onClick={() => handleStartQuiz(selectedTopic)}
                  className="flex-1"
                >
                  {!starting && <Gamepad2 className="w-4 h-4 text-forest-200" aria-hidden="true" />}
                  {starting ? 'Generating AI Quiz...' : `Start ${selectedTopic} Quiz`}
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  disabled={starting}
                  onClick={() => {
                    setSelectedTopic('Surprise Mix');
                    handleStartQuiz('Surprise Mix');
                  }}
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  Surprise Mix
                </Button>
              </div>
            </div>
          </Card>
        </div>

        {/* Sidebar: How XP Works & Quiz History */}
        <div className="space-y-6">
          <Card variant="tinted" padding="p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-forest-900 mb-3 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-forest-700" aria-hidden="true" /> Combo &amp; Verification Rules
            </h2>
            <ul className="space-y-2 text-xs text-ink-secondary leading-relaxed">
              <li>• <strong className="text-ink-primary">+20 XP</strong> for every correct answer plus <strong className="text-ink-primary">+5 XP</strong> streak combo bonus.</li>
              <li>• Score <strong className="text-ink-primary">70%+</strong> on a Gap Skill to unlock one-click addition to your Profile.</li>
              <li>• Hit <strong className="text-ink-primary">100%</strong> to earn the <strong className="text-forest-800">Flawless Mastery</strong> badge.</li>
            </ul>
          </Card>

          <Card padding="p-5">
            <SectionTitle
              icon={Clock}
              title="Recent Quiz Runs"
              className="pb-3 mb-4"
            />
            {history.length === 0 ? (
              <EmptyState
                compact
                icon={Gamepad2}
                title="No quizzes played yet"
                description="Pick a topic or try Surprise Mix to earn your first XP and badge!"
              />
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {history.slice(0, 6).map((h) => (
                  <div
                    key={h.id}
                    className="p-3 rounded-control bg-surface-subtle border border-line space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink-primary truncate">
                        {h.topic}
                      </span>
                      <Badge
                        variant={h.score_percent >= 70 ? 'forest' : h.status === 'completed' ? 'amber' : 'neutral'}
                        size="xs"
                      >
                        {h.status === 'completed' ? `${Math.round(h.score_percent)}%` : 'In progress'}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-ink-muted">
                      <span>{h.badge_earned || h.difficulty}</span>
                      <span className="font-bold text-amber-700">+{h.xp_earned} XP</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </PageContainer>
  );
};

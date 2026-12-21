import React, { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import confetti from 'canvas-confetti';
import { PageContainer } from '../../components/layout/PageContainer';
import {
  PageHeader,
  Card,
  Badge,
  Button,
  EmptyState,
  Input,
  Textarea,
  Select,
  Modal,
  PageSkeleton,
  useToast,
} from '../../components/ui';
import {
  TrendingUp,
  CheckCircle2,
  Circle,
  Clock,
  RefreshCw,
  BookOpen,
  Code2,
  FolderGit2,
  BrainCircuit,
  ChevronDown,
  ExternalLink,
  Trash2,
  AlertTriangle,
  Plus,
  Sparkles,
} from 'lucide-react';

const CATEGORY_META = {
  theory: { label: 'Theory', variant: 'info', icon: BookOpen },
  project: { label: 'Project', variant: 'forest', icon: FolderGit2 },
  practice: { label: 'Practice', variant: 'amber', icon: Code2 },
  interview: { label: 'Interview', variant: 'purple', icon: BrainCircuit },
};

const CATEGORY_OPTIONS = [
  { value: 'theory', label: 'Theory & Documentation' },
  { value: 'practice', label: 'Practice & Exercises' },
  { value: 'project', label: 'Hands-On Project' },
  { value: 'interview', label: 'Interview Drill' },
];

const guessSkillCategory = (name) => {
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

const formatDuration = (task) => {
  if (task.estimated_minutes) {
    if (task.estimated_minutes >= 60) {
      const hrs = Math.round((task.estimated_minutes / 60) * 10) / 10;
      return `${hrs} hr${hrs > 1 ? 's' : ''}`;
    }
    return `${task.estimated_minutes} min`;
  }
  const pts = task.points || 15;
  if (task.category === 'project') return pts >= 35 ? '2.5 hrs' : '90 min';
  if (task.category === 'interview') return '45 min';
  if (task.category === 'practice') return '45 min';
  return '30 min';
};

const getDefaultOpenWeeks = (planData) => {
  const weeks = planData?.weeks || [];
  const firstIncomplete = weeks.find((w) => w.tasks.some((t) => !t.is_completed));
  const openNum = firstIncomplete ? firstIncomplete.week_number : weeks[0]?.week_number || 1;
  const map = {};
  weeks.forEach((w) => {
    map[w.week_number] = w.week_number === openNum;
  });
  return map;
};

export const ActionPlan = () => {
  const { showToast } = useToast();
  const [plan, setPlan] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [openWeeks, setOpenWeeks] = useState({});
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const [graduatingSkill, setGraduatingSkill] = useState(null);

  // Add Custom Task Modal State
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [creatingTask, setCreatingTask] = useState(false);
  const [newTask, setNewTask] = useState({
    week_number: 1,
    title: '',
    category: 'practice',
    description: '',
    skill_name: '',
    estimated_minutes: 45,
    points: 20,
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const pct = Math.round(plan?.progress_percentage || 0);
    const id = requestAnimationFrame(() => setAnimatedProgress(pct));
    return () => cancelAnimationFrame(id);
  }, [plan?.progress_percentage]);

  const fetchData = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const [planRes, profileRes] = await Promise.all([
        api.get('/action-plan/current'),
        api.get('/profile').catch(() => ({ data: null })),
      ]);
      setPlan(planRes.data);
      if (profileRes?.data) setProfile(profileRes.data);
      setOpenWeeks(getDefaultOpenWeeks(planRes.data));
    } catch (err) {
      console.error('Failed to load action plan', err);
      setLoadError('Unable to load your 4-week action plan. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const profileSkillNames = useMemo(
    () => new Set((profile?.skills || []).map((s) => s.name.trim().toLowerCase())),
    [profile?.skills]
  );

  const handleGraduateSkill = async (skillName) => {
    if (!skillName || !profile) return;
    if (profileSkillNames.has(skillName.trim().toLowerCase())) return;

    try {
      setGraduatingSkill(skillName);
      const updatedSkills = [
        ...(profile.skills || []),
        {
          name: skillName,
          category: guessSkillCategory(skillName),
          proficiency: 'intermediate',
        },
      ];
      const res = await api.put('/profile', {
        education: profile.education,
        skills: updatedSkills,
        target_roles: profile.target_roles,
        github_username: profile.github_username,
        github_repos: profile.github_repos,
      });
      setProfile(res.data);
      confetti({ particleCount: 45, spread: 55, origin: { y: 0.72 } });
      showToast({
        message: `"${skillName}" added to your Skills Inventory and readiness updated!`,
        type: 'success',
      });
    } catch (err) {
      console.error('Failed to graduate skill', err);
      showToast({
        message: `Could not add "${skillName}" to your profile.`,
        type: 'error',
      });
    } finally {
      setGraduatingSkill(null);
    }
  };

  const handleToggleTask = async (weekNumber, task, currentStatus) => {
    if (!plan) return;
    const prevPlan = plan;
    const nextStatus = !currentStatus;

    // Optimistic update
    const optimisticWeeks = plan.weeks.map((w) => {
      if (w.week_number !== weekNumber) return w;
      return {
        ...w,
        tasks: w.tasks.map((t) =>
          t.id === task.id ? { ...t, is_completed: nextStatus } : t
        ),
      };
    });

    const total = optimisticWeeks.reduce((acc, w) => acc + w.tasks.length, 0);
    const completed = optimisticWeeks.reduce(
      (acc, w) => acc + w.tasks.filter((t) => t.is_completed).length,
      0
    );
    const progress_percentage = total > 0 ? Math.round((completed / total) * 1000) / 10 : 0;

    setPlan({
      ...plan,
      weeks: optimisticWeeks,
      total_tasks: total,
      completed_tasks: completed,
      progress_percentage,
    });

    const updatedWeek = optimisticWeeks.find((w) => w.week_number === weekNumber);
    const weekJustCompleted =
      nextStatus &&
      updatedWeek &&
      updatedWeek.tasks.length > 0 &&
      updatedWeek.tasks.every((t) => t.is_completed);

    if (weekJustCompleted) {
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.68 } });
      showToast({
        message: `Week ${weekNumber} completed! Readiness score updated.`,
        type: 'success',
      });
    } else if (
      nextStatus &&
      task.skill_name &&
      !profileSkillNames.has(task.skill_name.trim().toLowerCase())
    ) {
      showToast({
        message: `Completed "${task.skill_name}" task! Ready to verify it in your Profile?`,
        type: 'success',
        action: {
          label: `Add ${task.skill_name}`,
          onClick: () => handleGraduateSkill(task.skill_name),
        },
      });
    }

    try {
      const res = await api.patch(`/action-plan/tasks/${task.id}`, {
        is_completed: nextStatus,
      });
      setPlan(res.data);
    } catch (err) {
      console.error('Failed to toggle task', err);
      setPlan(prevPlan);
      showToast({
        message: 'Could not update task status. Changes reverted.',
        type: 'error',
      });
    }
  };

  const handleRegenerate = async () => {
    try {
      setRefreshing(true);
      const res = await api.post('/action-plan/generate');
      setPlan(res.data);
      setOpenWeeks(getDefaultOpenWeeks(res.data));
      showToast({
        message: 'Action plan re-synced with your latest skill gaps.',
        type: 'success',
      });
    } catch (err) {
      console.error('Failed to regenerate plan', err);
      showToast({ message: 'Failed to re-sync action plan.', type: 'error' });
    } finally {
      setRefreshing(false);
    }
  };

  const handleCreateCustomTask = async (e) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;
    try {
      setCreatingTask(true);
      const res = await api.post('/action-plan/tasks', {
        week_number: Number(newTask.week_number) || 1,
        title: newTask.title.trim(),
        category: newTask.category,
        description: newTask.description.trim() || null,
        skill_name: newTask.skill_name.trim() || null,
        points: Number(newTask.points) || 20,
        estimated_minutes: Number(newTask.estimated_minutes) || 45,
      });
      setPlan(res.data);
      setOpenWeeks((prev) => ({ ...prev, [Number(newTask.week_number) || 1]: true }));
      setNewTask({
        week_number: 1,
        title: '',
        category: 'practice',
        description: '',
        skill_name: '',
        estimated_minutes: 45,
        points: 20,
      });
      setShowTaskModal(false);
      showToast({ message: 'Custom task added to your sprint plan.', type: 'success' });
    } catch (err) {
      console.error('Failed to add custom task', err);
      showToast({ message: 'Could not add custom task.', type: 'error' });
    } finally {
      setCreatingTask(false);
    }
  };

  const handleDeleteCustomTask = async (e, taskId) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const res = await api.delete(`/action-plan/tasks/${taskId}`);
      setPlan(res.data);
      showToast({ message: 'Task removed from sprint plan.', type: 'info' });
    } catch (err) {
      console.error('Failed to delete task', err);
      showToast({ message: 'Could not remove task.', type: 'error' });
    }
  };

  const toggleWeekAccordion = (weekNum) => {
    setOpenWeeks((prev) => ({ ...prev, [weekNum]: !prev[weekNum] }));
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
            title="Could not load Action Plan"
            description={loadError}
            action={
              <Button onClick={fetchData} size="sm">
                <RefreshCw className="w-4 h-4" /> Retry
              </Button>
            }
          />
        </Card>
      </PageContainer>
    );
  }

  const progressPct = Math.round(plan?.progress_percentage || 0);
  const weekOptions = (plan?.weeks || []).map((w) => ({
    value: String(w.week_number),
    label: `Week ${w.week_number}: ${w.theme}`,
  }));

  return (
    <PageContainer className="py-6 sm:py-8 space-y-8">
      <PageHeader
        eyebrow="Adaptive 4-Week Roadmap"
        eyebrowIcon={TrendingUp}
        title="Personalized Action Plan"
        subtitle={
          <>
            Weekly structured goals designed to bridge your skill gaps for{' '}
            <span className="font-bold text-forest-800">{plan?.target_role}</span>.
          </>
        }
        action={
          <div className="flex items-center gap-2.5 flex-wrap">
            <Button variant="outline" onClick={() => setShowTaskModal(true)}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Custom Task
            </Button>
            <Button
              variant="secondary"
              onClick={handleRegenerate}
              loading={refreshing}
              disabled={refreshing}
            >
              {!refreshing && <RefreshCw className="w-4 h-4" aria-hidden="true" />}
              {refreshing ? 'Re-optimizing...' : 'Re-sync Plan with Gaps'}
            </Button>
          </div>
        }
      />

      {/* Sprint Progress Hero Card */}
      <Card variant="tinted">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted">
              Sprint Roadmap Progress
            </span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-4xl font-black text-ink-primary tabular-nums">
                {plan?.completed_tasks || 0}
              </span>
              <span className="text-sm text-ink-secondary font-semibold">
                of {plan?.total_tasks || 0} Tasks Completed
              </span>
            </div>
          </div>

          <div className="sm:text-right">
            <span className="text-3xl font-black text-forest-800 tabular-nums">
              {progressPct}% complete
            </span>
            {progressPct > 0 && (
              <p className="text-xs text-forest-800 font-semibold mt-0.5">
                Readiness Boost Active (+{Math.round((progressPct / 100) * 15 * 10) / 10} pts)
              </p>
            )}
          </div>
        </div>

        <div
          className="w-full h-3 rounded-pill bg-surface-muted overflow-hidden border border-line"
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Action plan completion"
        >
          <div
            className="h-full bg-forest-700 rounded-pill transition-all duration-700 ease-out"
            style={{ width: `${animatedProgress}%` }}
          />
        </div>
      </Card>

      {/* Weekly Sprints Accordion */}
      <div className="space-y-4">
        {plan?.weeks?.map((week) => {
          const isOpen = !!openWeeks[week.week_number];
          const completedCount = week.tasks.filter((t) => t.is_completed).length;
          const isWeekDone = completedCount === week.tasks.length && week.tasks.length > 0;

          return (
            <Card
              key={week.week_number}
              padding="p-0"
              className={`overflow-hidden ${
                isWeekDone ? 'border-forest-300 bg-forest-50/20' : ''
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleWeekAccordion(week.week_number)}
                className="w-full p-5 sm:p-6 flex items-center justify-between gap-4 text-left hover:bg-surface-subtle transition-colors duration-150"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-control font-bold flex items-center justify-center text-sm border shrink-0 transition-colors ${
                      isWeekDone
                        ? 'bg-forest-700 text-white border-forest-800'
                        : 'bg-surface text-ink-primary border-line-strong'
                    }`}
                  >
                    W{week.week_number}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base font-bold text-ink-primary">{week.theme}</h2>
                      {isWeekDone && (
                        <Badge variant="forest" size="xs">
                          Complete
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-ink-secondary mt-0.5 max-w-2xl">{week.goal}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-semibold text-ink-muted hidden sm:inline tabular-nums">
                    {completedCount} / {week.tasks.length} done
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-ink-muted transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </div>
              </button>

              {/* Smooth Accordion Expand */}
              <div
                className={`grid transition-[grid-template-rows] duration-200 ease-out ${
                  isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="px-5 sm:px-6 pb-6 pt-3 border-t border-line space-y-3">
                    {week.tasks.map((task) => {
                      const catMeta = CATEGORY_META[task.category] || CATEGORY_META.practice;
                      const CatIcon = catMeta.icon;
                      const estTime = formatDuration(task);
                      const canGraduate =
                        task.is_completed &&
                        task.skill_name &&
                        profile &&
                        !profileSkillNames.has(task.skill_name.trim().toLowerCase());

                      return (
                        <div
                          key={task.id}
                          className={`p-4 rounded-control border transition-all duration-150 ${
                            task.is_completed
                              ? 'bg-forest-50/60 border-forest-200'
                              : 'bg-surface border-line-strong hover:border-forest-400 shadow-soft'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <label className="flex items-start gap-3.5 min-w-0 flex-1 cursor-pointer">
                              <div className="relative mt-0.5 shrink-0">
                                <input
                                  type="checkbox"
                                  checked={task.is_completed}
                                  onChange={() =>
                                    handleToggleTask(week.week_number, task, task.is_completed)
                                  }
                                  className="sr-only"
                                />
                                {task.is_completed ? (
                                  <CheckCircle2
                                    className="w-5 h-5 fill-forest-700 text-white"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <Circle
                                    className="w-5 h-5 text-ink-muted hover:text-forest-700 transition-colors"
                                    aria-hidden="true"
                                  />
                                )}
                              </div>

                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span
                                    className={`text-sm font-bold ${
                                      task.is_completed
                                        ? 'line-through text-ink-muted'
                                        : 'text-ink-primary'
                                    }`}
                                  >
                                    {task.title}
                                  </span>
                                  <Badge
                                    variant={catMeta.variant}
                                    shape="tag"
                                    size="xs"
                                    icon={CatIcon}
                                  >
                                    {catMeta.label}
                                  </Badge>
                                  {task.is_custom && (
                                    <Badge variant="cream" shape="tag" size="xs">
                                      Custom
                                    </Badge>
                                  )}
                                </div>
                                {task.description && (
                                  <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                                    {task.description}
                                  </p>
                                )}
                                {task.resource_url && (
                                  <a
                                    href={task.resource_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="text-xs font-semibold text-forest-800 hover:underline inline-flex items-center gap-1 mt-1.5"
                                  >
                                    Study resource <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                  </a>
                                )}
                              </div>
                            </label>

                            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pl-8 sm:pl-0">
                              <div className="flex items-center gap-1.5">
                                <Badge variant="forest" shape="tag" size="xs" className="tabular-nums">
                                  +{task.points} pts
                                </Badge>
                                {task.is_custom && (
                                  <button
                                    type="button"
                                    onClick={(e) => handleDeleteCustomTask(e, task.id)}
                                    aria-label={`Remove task ${task.title}`}
                                    className="p-1 rounded-lg text-ink-muted hover:text-rose-700 hover:bg-rose-50 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                              <span className="text-[11px] font-medium text-ink-muted inline-flex items-center gap-1 whitespace-nowrap">
                                <Clock className="w-3 h-3" aria-hidden="true" /> {estTime}
                              </span>
                            </div>
                          </div>

                          {/* Skill Graduation Banner when task is done & skill not yet in Profile */}
                          {canGraduate && (
                            <div className="mt-3 pt-3 border-t border-forest-200/80 flex items-center justify-between gap-3 flex-wrap pl-8">
                              <span className="text-xs font-semibold text-forest-900 flex items-center gap-1.5">
                                <Sparkles className="w-3.5 h-3.5 text-forest-700" aria-hidden="true" />
                                Ready to claim {task.skill_name} in your Skills Inventory?
                              </span>
                              <Button
                                size="sm"
                                variant="secondary"
                                className="h-7 px-3 text-[11px]"
                                loading={graduatingSkill === task.skill_name}
                                onClick={() => handleGraduateSkill(task.skill_name)}
                              >
                                <Plus className="w-3 h-3" aria-hidden="true" /> Add {task.skill_name} to Profile
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add Custom Task Modal */}
      <Modal
        open={showTaskModal}
        onClose={() => setShowTaskModal(false)}
        title="Add Custom Sprint Task"
        description="Add a personal study goal or target skill directly into your 4-week roadmap."
      >
        <form onSubmit={handleCreateCustomTask} className="space-y-4">
          <Select
            label="Target Week"
            value={String(newTask.week_number)}
            onChange={(val) => setNewTask({ ...newTask, week_number: Number(val) })}
            options={weekOptions}
          />

          <Input
            label="Task Title"
            required
            placeholder="e.g. Build Docker Compose stack for FastAPI + Postgres"
            value={newTask.title}
            onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category"
              value={newTask.category}
              onChange={(val) => setNewTask({ ...newTask, category: val })}
              options={CATEGORY_OPTIONS}
            />
            <Input
              label="Target Skill (Optional)"
              placeholder="e.g. Docker"
              value={newTask.skill_name}
              onChange={(e) => setNewTask({ ...newTask, skill_name: e.target.value })}
            />
          </div>

          <Textarea
            label="Notes / Acceptance Criteria"
            rows={2}
            placeholder="Optional details on what 'done' looks like..."
            value={newTask.description}
            onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Estimated Minutes"
              type="number"
              min="5"
              max="480"
              value={newTask.estimated_minutes}
              onChange={(e) => setNewTask({ ...newTask, estimated_minutes: e.target.value })}
            />
            <Input
              label="Sprint Points"
              type="number"
              min="5"
              max="100"
              value={newTask.points}
              onChange={(e) => setNewTask({ ...newTask, points: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-line">
            <Button variant="outline" size="sm" onClick={() => setShowTaskModal(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={creatingTask} disabled={!newTask.title.trim()}>
              Add to Plan
            </Button>
          </div>
        </form>
      </Modal>
    </PageContainer>
  );
};

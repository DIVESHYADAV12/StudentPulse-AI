import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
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
  Target,
  Sparkles,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
  RefreshCw,
  Lightbulb,
  FolderGit2,
  Award,
  ExternalLink,
  Plus,
  Check,
  AlertTriangle,
} from 'lucide-react';

const SKILL_RESOURCE_MAP = {
  javascript: { label: 'MDN JavaScript Guide', url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide' },
  typescript: { label: 'TypeScript Handbook', url: 'https://www.typescriptlang.org/docs/handbook/intro.html' },
  react: { label: 'React Official Docs', url: 'https://react.dev/learn' },
  python: { label: 'Python Docs Tutorial', url: 'https://docs.python.org/3/tutorial/' },
  fastapi: { label: 'FastAPI User Guide', url: 'https://fastapi.tiangolo.com/tutorial/' },
  sql: { label: 'PostgreSQL / SQL Tutorial', url: 'https://www.postgresql.org/docs/current/tutorial.html' },
  postgresql: { label: 'PostgreSQL Docs', url: 'https://www.postgresql.org/docs/' },
  mongodb: { label: 'MongoDB University & Docs', url: 'https://www.mongodb.com/docs/' },
  redis: { label: 'Redis Documentation', url: 'https://redis.io/docs/latest/' },
  git: { label: 'Pro Git Book', url: 'https://git-scm.com/book/en/v2' },
  docker: { label: 'Docker Get Started', url: 'https://docs.docker.com/get-started/' },
  kubernetes: { label: 'Kubernetes Basics', url: 'https://kubernetes.io/docs/tutorials/kubernetes-basics/' },
  'rest apis': { label: 'RESTful API Design Guide', url: 'https://restfulapi.net/' },
  'tailwind css': { label: 'Tailwind CSS Docs', url: 'https://tailwindcss.com/docs' },
  'html5 & css3': { label: 'MDN Web Docs', url: 'https://developer.mozilla.org/en-US/docs/Learn' },
  'system design': { label: 'System Design Primer', url: 'https://github.com/donnemartin/system-design-primer' },
  'data structures & algorithms': { label: 'NeetCode DSA Roadmap', url: 'https://neetcode.io/roadmap' },
  'machine learning': { label: 'Scikit-Learn User Guide', url: 'https://scikit-learn.org/stable/user_guide.html' },
  'data visualization': { label: 'Python Graph Gallery', url: 'https://python-graph-gallery.com/' },
  'statistics & probability': { label: 'Seeing Theory Stats', url: 'https://seeing-theory.brown.edu/' },
  linux: { label: 'Linux Journey', url: 'https://linuxjourney.com/' },
  'ci/cd': { label: 'GitHub Actions Docs', url: 'https://docs.github.com/en/actions' },
  'cloud (aws/gcp)': { label: 'AWS Cloud Practitioner', url: 'https://aws.amazon.com/training/' },
  'llms & prompt engineering': { label: 'Prompt Engineering Guide', url: 'https://www.promptingguide.ai/' },
  'vector databases': { label: 'Pinecone Learning Center', url: 'https://www.pinecone.io/learn/' },
};

const getSkillResource = (skillName) => {
  const key = (skillName || '').trim().toLowerCase();
  if (SKILL_RESOURCE_MAP[key]) return SKILL_RESOURCE_MAP[key];
  return {
    label: `Learn ${skillName} on roadmap.sh`,
    url: `https://roadmap.sh/search?q=${encodeURIComponent(skillName)}`,
  };
};

const PRIORITY_META = {
  critical: {
    label: 'Critical',
    badgeVariant: 'danger',
    cardBorder: 'border-rose-200 hover:border-rose-300 bg-rose-50/20',
    dotColor: 'bg-rose-600',
  },
  important: {
    label: 'Important',
    badgeVariant: 'amber',
    cardBorder: 'border-amber-200 hover:border-amber-400 bg-amber-50/20',
    dotColor: 'bg-amber-500',
  },
  bonus: {
    label: 'Nice-to-have',
    badgeVariant: 'neutral',
    cardBorder: 'border-line-strong hover:border-forest-300 bg-surface',
    dotColor: 'bg-slate-400',
  },
};

export const SkillGap = () => {
  const { showToast } = useToast();
  const [benchmarks, setBenchmarks] = useState([]);
  const [selectedRole, setSelectedRole] = useState('Full-Stack Developer');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [addingSkillName, setAddingSkillName] = useState(null);
  const [plannedSkillNames, setPlannedSkillNames] = useState([]);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const syncPlannedFromPlan = (planData) => {
    const names = [];
    (planData?.weeks || []).forEach((w) => {
      (w.tasks || []).forEach((t) => {
        if (t.is_custom && t.skill_name) names.push(t.skill_name.toLowerCase());
      });
    });
    setPlannedSkillNames(Array.from(new Set(names)));
  };

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const [benchRes, latestRes, planRes] = await Promise.all([
        api.get('/skill-gap/benchmarks'),
        api.get('/skill-gap/latest'),
        api.get('/action-plan/current').catch(() => ({ data: null })),
      ]);

      setBenchmarks(benchRes.data);
      if (latestRes.data) {
        setAnalysis(latestRes.data);
        setSelectedRole(latestRes.data.target_role);
      } else if (benchRes.data.length > 0) {
        setSelectedRole(benchRes.data[0].role_title);
      }
      if (planRes?.data) {
        syncPlannedFromPlan(planRes.data);
      }
    } catch (err) {
      console.error('Failed to load skill gap data', err);
      setLoadError('Unable to load industry benchmarks. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRunAnalysis = async (roleToAnalyze) => {
    const role = roleToAnalyze || selectedRole;
    try {
      setAnalyzing(true);
      const res = await api.post('/skill-gap/analyze', { target_role: role });
      setAnalysis(res.data);
      setSelectedRole(role);
      showToast({
        message: `Skill gap evaluation updated for ${role}.`,
        type: 'success',
      });
    } catch (err) {
      console.error('Failed to analyze skill gap', err);
      showToast({
        message: 'Failed to run skill gap analysis. Please try again.',
        type: 'error',
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAddToActionPlan = async (skill) => {
    const resource = getSkillResource(skill.name);
    try {
      setAddingSkillName(skill.name);
      const res = await api.post('/action-plan/tasks', {
        week_number: skill.importance === 'critical' ? 1 : 2,
        title: `Master ${skill.name} for ${selectedRole}`,
        category: 'practice',
        description: skill.recommendation,
        resource_url: resource.url,
        skill_name: skill.name,
        points: skill.importance === 'critical' ? 25 : 20,
        estimated_minutes: 60,
      });
      syncPlannedFromPlan(res.data);
      showToast({
        message: `Added "${skill.name}" to your Action Plan.`,
        type: 'success',
      });
    } catch (err) {
      console.error('Failed to add task to action plan', err);
      showToast({
        message: `Could not add "${skill.name}" to Action Plan.`,
        type: 'error',
      });
    } finally {
      setAddingSkillName(null);
    }
  };

  const roleOptions = useMemo(
    () => benchmarks.map((b) => ({ value: b.role_title, label: b.role_title })),
    [benchmarks]
  );

  if (loading) {
    return <PageSkeleton cards={3} />;
  }

  if (loadError) {
    return (
      <PageContainer className="py-10">
        <Card className="max-w-lg mx-auto">
          <EmptyState
            icon={AlertTriangle}
            title="Could not load Skill Gap Analyzer"
            description={loadError}
            action={
              <Button onClick={fetchInitialData} size="sm">
                <RefreshCw className="w-4 h-4" /> Retry
              </Button>
            }
          />
        </Card>
      </PageContainer>
    );
  }

  const matchedSkills = analysis?.analyzed_skills?.filter((s) => s.status !== 'missing') || [];
  const missingSkills = analysis?.analyzed_skills?.filter((s) => s.status === 'missing') || [];
  const score = Math.round(analysis?.readiness_percentage || 0);
  const plannedSet = new Set(plannedSkillNames);

  const barColor =
    score >= 70 ? 'bg-forest-700' : score >= 40 ? 'bg-amber-500' : 'bg-rose-600';

  return (
    <PageContainer className="py-6 sm:py-8 space-y-8">
      <PageHeader
        eyebrow="Industry Benchmarking Engine"
        eyebrowIcon={Target}
        title="AI Skill Gap Analyzer"
        subtitle="Compare your profile and project evidence against industry requirements to identify missing skills and learning paths."
        action={
          <div className="flex items-center gap-3 flex-wrap">
            <Select
              aria-label="Target role benchmark"
              value={selectedRole}
              onChange={(val) => {
                setSelectedRole(val);
                handleRunAnalysis(val);
              }}
              options={roleOptions}
              disabled={analyzing}
              className="w-56"
            />
            <Button
              onClick={() => handleRunAnalysis(selectedRole)}
              loading={analyzing}
              disabled={analyzing}
            >
              {!analyzing && <Sparkles className="w-4 h-4 text-forest-200" aria-hidden="true" />}
              {analyzing ? 'Evaluating...' : 'Re-Analyze Skills'}
            </Button>
          </div>
        }
      />

      {analysis?.ai_notice && (
        <p role="status" className="rounded-control border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{analysis.ai_notice}</p>
      )}
      {/* Hero Summary Card */}
      <Card variant="tinted" padding="p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-center">
          <div className="lg:col-span-1 flex flex-col items-start border-b lg:border-b-0 lg:border-r border-line pb-6 lg:pb-0 lg:pr-6">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-muted mb-2">
              Role Match Score
            </span>
            <div className="flex items-baseline gap-2 mb-3">
              <span className="text-5xl font-black text-forest-800 tabular-nums">{score}%</span>
              <span className="text-xs font-bold text-ink-muted">/ 100</span>
            </div>

            <div className="w-full h-2.5 rounded-pill bg-surface-muted overflow-hidden border border-line mb-3">
              <div
                className={`h-full rounded-pill transition-all duration-700 ${barColor}`}
                style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="forest" size="sm">
                {matchedSkills.length} Matched
              </Badge>
              <Badge variant="amber" size="sm">
                {missingSkills.length} Gaps
              </Badge>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <div className="flex items-center gap-2 text-forest-800">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <h2 className="text-xs font-bold uppercase tracking-wider">
                AI Hiring Manager Assessment
              </h2>
            </div>
            <p className="text-sm text-ink-primary leading-relaxed font-medium">
              {analysis?.ai_summary}
            </p>

            {analysis?.priority_action_items?.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {analysis.priority_action_items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 text-xs text-ink-primary bg-surface px-3 py-2 rounded-control border border-line shadow-sm"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Main Breakdown: Matched vs Missing */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Matched Skills */}
        <Card>
          <SectionTitle
            icon={CheckCircle2}
            title={`Matched Competencies (${matchedSkills.length})`}
            rightSlot={<Badge variant="forest" size="xs">Ready in Profile</Badge>}
          />

          {matchedSkills.length === 0 ? (
            <EmptyState
              icon={AlertCircle}
              title="No matching skills yet"
              description={`Add core ${selectedRole} skills in your Profile to match industry requirements.`}
              action={
                <Button to="/profile" variant="secondary" size="sm">
                  Go to Profile
                </Button>
              }
            />
          ) : (
            <div className="space-y-3">
              {matchedSkills.map((skill) => (
                <div
                  key={skill.name}
                  className="p-4 rounded-control bg-forest-50/40 border border-forest-200/80 hover:bg-forest-50/70 transition-colors duration-150"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                    <span className="font-bold text-ink-primary text-sm flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-forest-600" aria-hidden="true" />
                      {skill.name}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {skill.evidenced_by_projects?.length > 0 && (
                        <Badge variant="info" shape="tag" size="xs" icon={FolderGit2}>
                          Project Evidence
                        </Badge>
                      )}
                      <Badge variant="forest" shape="tag" size="xs" className="uppercase">
                        {skill.proficiency || 'intermediate'}
                      </Badge>
                    </div>
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed">
                    {skill.recommendation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Missing Skills & High-Priority Gaps */}
        <Card>
          <SectionTitle
            icon={XCircle}
            title={`Identified Skill Gaps (${missingSkills.length})`}
            rightSlot={<Badge variant="amber" size="xs">Recommended to Learn</Badge>}
          />

          {missingSkills.length === 0 ? (
            <EmptyState
              tone="success"
              icon={Award}
              title="All Core Skills Covered!"
              description="You have every canonical skill for this role in your profile."
            />
          ) : (
            <div className="space-y-3">
              {missingSkills.map((skill) => {
                const priority = PRIORITY_META[skill.importance] || PRIORITY_META.important;
                const resource = getSkillResource(skill.name);
                const isPlanned = plannedSet.has(skill.name.toLowerCase());
                const isAddingThis = addingSkillName === skill.name;

                return (
                  <div
                    key={skill.name}
                    className={`p-4 rounded-control border transition-all duration-150 shadow-sm ${priority.cardBorder}`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                      <span className="font-bold text-ink-primary text-sm flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${priority.dotColor}`} aria-hidden="true" />
                        {skill.name}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {skill.evidenced_by_projects?.length > 0 && (
                          <Badge variant="info" shape="tag" size="xs" icon={FolderGit2}>
                            Used in Project
                          </Badge>
                        )}
                        <Badge variant={priority.badgeVariant} shape="tag" size="xs">
                          {priority.label}
                        </Badge>
                      </div>
                    </div>

                    <p className="text-xs text-ink-secondary leading-relaxed mb-3">
                      {skill.recommendation}
                    </p>

                    <div className="flex items-center justify-between gap-2 flex-wrap pt-2.5 border-t border-line">
                      <a
                        href={resource.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-semibold text-forest-800 hover:underline inline-flex items-center gap-1"
                      >
                        {resource.label}
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>

                      {isPlanned ? (
                        <Link
                          to="/action-plan"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-forest-800 bg-forest-50 border border-forest-200 px-2.5 py-1 rounded-lg hover:bg-forest-100 transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" /> In Action Plan
                        </Link>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="h-7 px-2.5 text-[11px]"
                          loading={isAddingThis}
                          onClick={() => handleAddToActionPlan(skill)}
                        >
                          {!isAddingThis && <Plus className="w-3.5 h-3.5" aria-hidden="true" />}
                          Add to Action Plan
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Recommended Projects */}
      <Card>
        <SectionTitle
          icon={FolderGit2}
          title="Curated Capstone Project Recommendations"
          subtitle="Building these projects proves practical proficiency in your missing skills."
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {analysis?.recommended_project_ideas?.map((idea, index) => (
            <div
              key={index}
              className="p-5 rounded-card bg-surface-subtle border border-line hover:border-forest-300 transition-all duration-150 flex flex-col justify-between"
            >
              <div>
                <Badge variant="cream" shape="tag" size="xs" className="mb-3 uppercase">
                  Recommended Project #{index + 1}
                </Badge>
                <h3 className="text-sm font-bold text-ink-primary leading-snug mb-2">
                  {idea}
                </h3>
              </div>
              <div className="pt-3 mt-4 border-t border-line flex items-center justify-between text-xs">
                <span className="text-forest-800 font-semibold">Targets Missing Skills</span>
                <ArrowRight className="w-4 h-4 text-forest-800" aria-hidden="true" />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </PageContainer>
  );
};

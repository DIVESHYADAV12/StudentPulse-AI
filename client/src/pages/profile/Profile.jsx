import React, { useState, useEffect, useMemo } from 'react';
import api from '../../services/api';
import { PageContainer } from '../../components/layout/PageContainer';
import {
  PageHeader,
  Card,
  SectionTitle,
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
  GraduationCap,
  Target,
  Code2,
  FolderGit2,
  Github,
  Plus,
  Trash2,
  Check,
  ExternalLink,
  Sparkles,
  Save,
  RefreshCw,
  Star,
  GitFork,
  Search,
  ArrowDownToLine,
  UserCheck,
  AlertTriangle,
  FileText,
  Upload,
  Award,
  Map as MapIcon,
} from 'lucide-react';

const POPULAR_ROLES = [
  'Frontend Developer',
  'Backend Developer',
  'Full-Stack Developer',
  'Data Scientist',
  'DevOps Engineer',
  'AI / ML Engineer',
];

const SKILL_CATEGORIES = [
  { id: 'languages', label: 'Languages' },
  { id: 'frameworks', label: 'Frameworks / Libs' },
  { id: 'databases', label: 'Databases' },
  { id: 'tools', label: 'Tools & DevOps' },
  { id: 'core_cs', label: 'Core CS Fundamentals' },
];

const PROFICIENCY_OPTIONS = [
  { value: 'beginner', label: 'Beginner — Familiar with syntax & basics' },
  { value: 'intermediate', label: 'Intermediate — Built projects with it' },
  { value: 'advanced', label: 'Advanced — Deep knowledge & production ready' },
];

const PROFICIENCY_BADGE_VARIANT = {
  beginner: 'neutral',
  intermediate: 'amber',
  advanced: 'forest',
};

const SKILL_SUGGESTIONS = {
  languages: ['Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'Go', 'Rust', 'HTML5 & CSS3', 'SQL'],
  frameworks: ['React', 'Next.js', 'FastAPI', 'Django', 'Flask', 'Express', 'Node.js', 'Tailwind CSS', 'Vue'],
  databases: ['PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'SQLite', 'Prisma', 'Vector Databases'],
  tools: ['Git', 'Docker', 'Kubernetes', 'CI/CD', 'Linux', 'AWS', 'GCP', 'Terraform', 'Data Visualization'],
  core_cs: ['REST APIs', 'System Design', 'Data Structures & Algorithms', 'Machine Learning', 'Statistics & Probability', 'LLMs & Prompt Engineering'],
};

const normalizeCategory = (category) => {
  if (!category) return 'languages';
  const c = category.toLowerCase();
  if (c === 'devops_cloud' || c === 'devops' || c === 'tooling') return 'tools';
  return SKILL_CATEGORIES.some((cat) => cat.id === c) ? c : 'tools';
};

const guessCategory = (name) => {
  const n = name.toLowerCase();
  if (
    ['docker', 'kubernetes', 'git', 'linux', 'ci/cd', 'aws', 'gcp', 'azure', 'terraform', 'actions', 'nginx'].some(
      (x) => n.includes(x)
    )
  ) {
    return 'tools';
  }
  if (['sql', 'postgres', 'postgresql', 'mysql', 'mongo', 'mongodb', 'redis', 'prisma', 'sqlite'].some((x) => n.includes(x))) {
    return 'databases';
  }
  if (
    ['react', 'vue', 'angular', 'fastapi', 'django', 'express', 'node', 'nextjs', 'next.js', 'tailwind', 'flask'].some(
      (x) => n.includes(x)
    )
  ) {
    return 'frameworks';
  }
  if (['algorithm', 'system design', 'rest', 'machine learning', 'statistics'].some((x) => n.includes(x))) {
    return 'core_cs';
  }
  return 'languages';
};

export const Profile = () => {
  const { showToast } = useToast();
  const [profile, setProfile] = useState(null);
  const [savedSnapshot, setSavedSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);

  // GitHub Sync & Repos State
  const [githubUsername, setGithubUsername] = useState('');
  const [syncingGithub, setSyncingGithub] = useState(false);
  const [githubData, setGithubData] = useState(null);
  const [repoSearch, setRepoSearch] = useState('');
  const [repoTechFilter, setRepoTechFilter] = useState('all');
  const [importingProjects, setImportingProjects] = useState(false);

  // New Skill Modal State
  const [showSkillModal, setShowSkillModal] = useState(false);
  const [newSkill, setNewSkill] = useState({
    name: '',
    category: 'languages',
    proficiency: 'intermediate',
  });

  // New Project Modal State
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [newProject, setNewProject] = useState({
    title: '',
    description: '',
    tech_stack: '',
    github_url: '',
    live_url: '',
  });

  // Resume Upload & Certifications State
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeTextInput, setResumeTextInput] = useState('');
  const [uploadingResume, setUploadingResume] = useState(false);
  const [newCert, setNewCert] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const syncSnapshot = (data) => {
    setSavedSnapshot({
      education: {
        university: data?.education?.university || '',
        degree: data?.education?.degree || '',
        grad_year: data?.education?.grad_year ?? '',
        cgpa: data?.education?.cgpa ?? '',
      },
      github_username: data?.github_username || '',
    });
  };

  const fetchProfile = async () => {
    try {
      setLoading(true);
      setLoadError('');
      const res = await api.get('/profile');
      setProfile(res.data);
      syncSnapshot(res.data);

      if (res.data.github_username) {
        setGithubUsername(res.data.github_username);
      }
      if (res.data.github_repos && res.data.github_repos.length > 0) {
        setGithubData({
          username: res.data.github_username,
          repositories: res.data.github_repos,
          public_repos: res.data.github_repos.length,
          top_languages: [...new Set(res.data.github_repos.map((r) => r.language).filter(Boolean))],
          detected_skills: [...new Set(res.data.github_repos.flatMap((r) => r.tech_stack || []))],
        });
      }
    } catch (err) {
      console.error('Error loading profile', err);
      setLoadError('Could not load your student profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Validation for academic inputs
  const validationErrors = useMemo(() => {
    const errors = {};
    const edu = profile?.education || {};
    const gradStr = String(edu.grad_year ?? '').trim();
    if (gradStr !== '') {
      const gradNum = Number(gradStr);
      if (!/^\d{4}$/.test(gradStr) || gradNum < 1990 || gradNum > 2035) {
        errors.grad_year = 'Enter a valid 4-digit year (1990–2035).';
      }
    }
    const cgpaRaw = edu.cgpa;
    if (cgpaRaw !== '' && cgpaRaw !== null && cgpaRaw !== undefined) {
      const cgpaNum = Number(cgpaRaw);
      if (Number.isNaN(cgpaNum) || cgpaNum < 0 || cgpaNum > 100) {
        errors.cgpa = 'Enter a numeric score between 0–10 (GPA) or 0–100 (%).';
      }
    }
    return errors;
  }, [profile?.education]);

  const hasValidationErrors = Object.keys(validationErrors).length > 0;

  // Dirty check for Save Profile button
  const isDirty = useMemo(() => {
    if (!profile || !savedSnapshot) return false;
    const edu = profile.education || {};
    return (
      (edu.university || '') !== savedSnapshot.education.university ||
      (edu.degree || '') !== savedSnapshot.education.degree ||
      String(edu.grad_year ?? '') !== String(savedSnapshot.education.grad_year ?? '') ||
      String(edu.cgpa ?? '') !== String(savedSnapshot.education.cgpa ?? '') ||
      (githubUsername || '') !== savedSnapshot.github_username
    );
  }, [profile, savedSnapshot, githubUsername]);

  const persistProfile = async (updatedFields, successMessage, undoAction = null) => {
    try {
      setSaving(true);
      const rawEdu = updatedFields.education !== undefined ? updatedFields.education : profile.education;
      const cleanEdu = {
        ...rawEdu,
        grad_year:
          rawEdu?.grad_year === '' || rawEdu?.grad_year === null || Number.isNaN(Number(rawEdu?.grad_year))
            ? 2026
            : parseInt(rawEdu.grad_year, 10),
        cgpa:
          rawEdu?.cgpa === '' || rawEdu?.cgpa === null || Number.isNaN(Number(rawEdu?.cgpa))
            ? null
            : parseFloat(rawEdu.cgpa),
      };

      const payload = {
        education: cleanEdu,
        skills: updatedFields.skills !== undefined ? updatedFields.skills : profile.skills,
        target_roles: updatedFields.target_roles !== undefined ? updatedFields.target_roles : profile.target_roles,
        github_username: updatedFields.github_username !== undefined ? updatedFields.github_username : githubUsername,
        github_repos: updatedFields.github_repos !== undefined ? updatedFields.github_repos : profile.github_repos,
        certifications: updatedFields.certifications !== undefined ? updatedFields.certifications : (profile.certifications || []),
      };

      const res = await api.put('/profile', payload);
      setProfile(res.data);
      syncSnapshot(res.data);

      if (successMessage) {
        showToast({
          message: successMessage,
          type: 'success',
          action: undoAction,
        });
      }
      return res.data;
    } catch (err) {
      console.error('Error saving profile', err);
      showToast({
        message: 'Failed to save changes. Please verify your inputs and try again.',
        type: 'error',
      });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = async () => {
    if (hasValidationErrors || !isDirty) return;
    await persistProfile({}, 'Profile saved and Skill Gap Analysis updated.');
  };

  const handleEducationChange = (field, value) => {
    setProfile((prev) => ({
      ...prev,
      education: { ...prev.education, [field]: value },
    }));
  };

  const handleRoleToggle = async (role) => {
    const current = profile?.target_roles || [];
    if (current.includes(role) && current.length === 1) {
      showToast({
        message: 'Select at least one target role for career benchmarking.',
        type: 'info',
      });
      return;
    }
    const updated = current.includes(role)
      ? current.filter((r) => r !== role)
      : [...current, role];

    setProfile((prev) => ({ ...prev, target_roles: updated }));
    await persistProfile({ target_roles: updated }, `Updated target roles (${updated.length} selected).`);
  };

  const openAddSkillModal = (category = 'languages') => {
    setNewSkill({ name: '', category, proficiency: 'intermediate' });
    setShowSkillModal(true);
  };

  const handleAddSkill = async (e) => {
    e.preventDefault();
    const skillName = newSkill.name.trim();
    if (!skillName) return;

    const exists = (profile?.skills || []).some(
      (s) => s.name.toLowerCase() === skillName.toLowerCase()
    );
    if (exists) {
      showToast({ message: `"${skillName}" is already in your skills list.`, type: 'error' });
      return;
    }

    const updatedSkills = [
      ...(profile?.skills || []),
      {
        name: skillName,
        category: newSkill.category,
        proficiency: newSkill.proficiency,
      },
    ];

    setProfile((prev) => ({ ...prev, skills: updatedSkills }));
    setNewSkill({ name: '', category: 'languages', proficiency: 'intermediate' });
    setShowSkillModal(false);

    await persistProfile(
      { skills: updatedSkills },
      `Added "${skillName}" to your skills.`
    );
  };

  const handleQuickAddDetectedSkill = async (skillName, category = 'tools') => {
    const exists = (profile?.skills || []).some(
      (s) => s.name.toLowerCase() === skillName.toLowerCase()
    );
    if (exists) return;

    const updatedSkills = [
      ...(profile?.skills || []),
      { name: skillName, category, proficiency: 'intermediate' },
    ];
    setProfile((prev) => ({ ...prev, skills: updatedSkills }));
    await persistProfile({ skills: updatedSkills }, `Added "${skillName}" to Tools & DevOps.`);
  };

  const handleRemoveSkill = async (skillToRemove) => {
    const previousSkills = profile?.skills || [];
    const updatedSkills = previousSkills.filter((s) => s.name !== skillToRemove.name);
    setProfile((prev) => ({ ...prev, skills: updatedSkills }));

    await persistProfile(
      { skills: updatedSkills },
      `Removed "${skillToRemove.name}".`,
      {
        label: 'Undo',
        onClick: async () => {
          setProfile((prev) => ({ ...prev, skills: previousSkills }));
          await persistProfile({ skills: previousSkills }, `Restored "${skillToRemove.name}".`);
        },
      }
    );
  };

  const handleSyncGithub = async (e) => {
    e.preventDefault();
    if (!githubUsername.trim() || syncingGithub) return;

    try {
      setSyncingGithub(true);
      const res = await api.post('/profile/sync-github', {
        username: githubUsername.trim(),
      });
      setGithubData(res.data);
      setGithubUsername(res.data.username);
      setRepoSearch('');
      setRepoTechFilter('all');
      setProfile((prev) => ({
        ...prev,
        github_username: res.data.username,
        github_repos: res.data.repositories,
      }));
      setSavedSnapshot((prev) =>
        prev ? { ...prev, github_username: res.data.username } : prev
      );
      showToast({
        message: res.data.notice || `Synced ${res.data.repositories.length} GitHub repositories for @${res.data.username}.`,
        type: res.data.sync_status === 'saved' ? 'info' : 'success',
      });
    } catch (err) {
      showToast({
        message: err.response?.data?.detail || 'Could not verify GitHub profile. Check the username.',
        type: 'error',
      });
    } finally {
      setSyncingGithub(false);
    }
  };

  const handleImportGithubSkills = async () => {
    if (!githubData && !profile?.github_username) return;

    const candidateSet = new Set();
    // Always infer Git when GitHub is connected
    if (githubData?.username || profile?.github_username) {
      candidateSet.add('Git');
    }
    (githubData?.detected_skills || []).forEach((s) => candidateSet.add(s));
    (githubData?.top_languages || []).forEach((l) => candidateSet.add(l));
    (githubData?.repositories || []).forEach((r) => {
      if (r.language) candidateSet.add(r.language);
      (r.topics || []).forEach((t) => candidateSet.add(t));
      (r.tech_stack || []).forEach((t) => candidateSet.add(t));
    });

    const existingNames = new Set((profile?.skills || []).map((s) => s.name.toLowerCase()));
    const newItems = [];

    candidateSet.forEach((skillName) => {
      if (skillName && typeof skillName === 'string' && !existingNames.has(skillName.toLowerCase())) {
        newItems.push({
          name: skillName,
          category: guessCategory(skillName),
          proficiency: 'intermediate',
        });
      }
    });

    if (newItems.length === 0) {
      showToast({
        message: 'All detected GitHub skills are already in your profile.',
        type: 'info',
      });
      return;
    }

    const updatedSkills = [...(profile?.skills || []), ...newItems];
    setProfile((prev) => ({ ...prev, skills: updatedSkills }));

    await persistProfile(
      { skills: updatedSkills, github_username: githubData?.username || profile?.github_username },
      `Imported ${newItems.length} skill${newItems.length > 1 ? 's' : ''} from GitHub.`
    );
  };

  const handleImportAllProjects = async () => {
    if (!githubData?.repositories?.length) return;
    try {
      setImportingProjects(true);
      const res = await api.post('/profile/import-github-projects', {});
      setProfile(res.data);
      showToast({
        message: 'Imported GitHub repositories into your Portfolio Projects.',
        type: 'success',
      });
    } catch (err) {
      showToast({ message: 'Failed to import GitHub projects.', type: 'error' });
    } finally {
      setImportingProjects(false);
    }
  };

  const handleImportSingleProject = async (repo) => {
    try {
      setImportingProjects(true);
      const res = await api.post('/profile/import-github-projects', {
        repo_names: [repo.name],
      });
      setProfile(res.data);
      showToast({
        message: `Imported "${repo.name}" into your Portfolio.`,
        type: 'success',
      });
    } catch (err) {
      showToast({ message: 'Failed to import project.', type: 'error' });
    } finally {
      setImportingProjects(false);
    }
  };

  const handleAddProject = async (e) => {
    e.preventDefault();
    if (!newProject.title.trim() || !newProject.description.trim()) return;

    try {
      setSavingProject(true);
      const techArray = newProject.tech_stack
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await api.post('/profile/projects', {
        title: newProject.title.trim(),
        description: newProject.description.trim(),
        tech_stack: techArray,
        github_url: newProject.github_url.trim() || null,
        live_url: newProject.live_url.trim() || null,
      });

      setProfile(res.data);
      setNewProject({ title: '', description: '', tech_stack: '', github_url: '', live_url: '' });
      setShowProjectModal(false);
      showToast({
        message: 'Project added and readiness score updated.',
        type: 'success',
      });
    } catch (err) {
      showToast({ message: 'Failed to add project.', type: 'error' });
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async (projectId) => {
    try {
      const res = await api.delete(`/profile/projects/${projectId}`);
      setProfile(res.data);
      showToast({ message: 'Project removed from portfolio.', type: 'info' });
    } catch (err) {
      showToast({ message: 'Failed to delete project.', type: 'error' });
    }
  };

  const handleUploadResume = async (e) => {
    e.preventDefault();
    if (!resumeFile && !resumeTextInput.trim()) {
      showToast({ message: 'Select a PDF/TXT file or paste resume text.', type: 'error' });
      return;
    }
    try {
      setUploadingResume(true);
      let res;
      if (resumeFile) {
        const formData = new FormData();
        formData.append('file', resumeFile);
        formData.append('auto_add_skills', 'true');
        res = await api.post('/profile/upload-resume', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        res = await api.post('/profile/parse-resume-text', {
          resume_text: resumeTextInput.trim(),
          filename: 'pasted-resume.txt',
          auto_add_skills: true,
        });
      }
      setProfile(res.data.profile);
      syncSnapshot(res.data.profile);
      setResumeFile(null);
      setResumeTextInput('');
      const added = res.data?.parsed?.added_skills?.length || 0;
      const detected = res.data?.parsed?.detected_skills?.length || 0;
      showToast({
        message: `Resume parsed! Found ${detected} skills (${added} newly added) and synced to Roadmaps.`,
        type: 'success',
      });
    } catch (err) {
      showToast({
        message: err.response?.data?.detail || 'Could not parse resume.',
        type: 'error',
      });
    } finally {
      setUploadingResume(false);
    }
  };

  const handleAddCertification = async (e) => {
    e.preventDefault();
    if (saving) return;
    const trimmed = newCert.trim();
    if (!trimmed) return;
    const existing = profile?.certifications || [];
    if (existing.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      showToast({ message: 'Certification already listed.', type: 'info' });
      return;
    }
    const updatedCerts = [...existing, trimmed];
    const saved = await persistProfile({ certifications: updatedCerts }, `Added "${trimmed}" certification.`);
    if (saved) setNewCert('');
  };

  const handleRemoveCertification = async (certName) => {
    if (saving) return;
    const updatedCerts = (profile?.certifications || []).filter((c) => c !== certName);
    await persistProfile({ certifications: updatedCerts }, 'Certification removed.');
  };

  // Autocomplete suggestions for Add Skill Modal
  const autocompleteOptions = useMemo(() => {
    const existingSet = new Set((profile?.skills || []).map((s) => s.name.toLowerCase()));
    const pool = new Set([
      ...(SKILL_SUGGESTIONS[newSkill.category] || []),
      ...Object.values(SKILL_SUGGESTIONS).flat(),
      ...(githubData?.detected_skills || []),
      ...(profile?.github_username ? ['Git'] : []),
    ]);

    const query = newSkill.name.trim().toLowerCase();
    return Array.from(pool)
      .filter((item) => !existingSet.has(item.toLowerCase()))
      .filter((item) => !query || item.toLowerCase().includes(query))
      .slice(0, 8);
  }, [newSkill.name, newSkill.category, profile?.skills, profile?.github_username, githubData]);

  // Filter repos by search and tech tag
  const allRepos = githubData?.repositories || [];
  const filteredRepos = allRepos.filter((repo) => {
    const matchesSearch =
      repo.name.toLowerCase().includes(repoSearch.toLowerCase()) ||
      (repo.description && repo.description.toLowerCase().includes(repoSearch.toLowerCase())) ||
      (repo.tech_stack && repo.tech_stack.some((t) => t.toLowerCase().includes(repoSearch.toLowerCase())));

    if (repoTechFilter === 'all') return matchesSearch;
    return matchesSearch && repo.tech_stack?.some((t) => t.toLowerCase() === repoTechFilter.toLowerCase());
  });

  const allRepoTechTags = Array.from(new Set(allRepos.flatMap((r) => r.tech_stack || [])));
  const repoFilterOptions = [
    { value: 'all', label: `All Technologies (${allRepos.length})` },
    ...allRepoTechTags.slice(0, 15).map((t) => ({ value: t, label: t })),
  ];

  const portfolioGithubUrls = new Set((profile?.projects || []).map((p) => p.github_url).filter(Boolean));
  const portfolioTitles = new Set(
    (profile?.projects || []).map((p) => p.title.toLowerCase().replace(/[^a-z0-9]/g, ''))
  );

  const hasGitInProfile = (profile?.skills || []).some((s) => s.name.toLowerCase() === 'git');
  const isGithubConnected = Boolean(profile?.github_username);

  if (loading) {
    return <PageSkeleton cards={3} />;
  }

  if (loadError) {
    return (
      <PageContainer className="py-10">
        <Card className="max-w-lg mx-auto">
          <EmptyState
            icon={AlertTriangle}
            title="Could not load profile"
            description={loadError}
            action={
              <Button onClick={fetchProfile} size="sm">
                <RefreshCw className="w-4 h-4" /> Retry
              </Button>
            }
          />
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer className="py-6 sm:py-8 space-y-8 pb-24 sm:pb-10">
      <PageHeader
        eyebrow="Career Foundation"
        eyebrowIcon={UserCheck}
        title="Student Profile & Background"
        subtitle="Skills, academics, and GitHub projects automatically sync with your AI Skill Gap Analyzer."
        action={
          <Button
            onClick={handleSaveProfile}
            loading={saving}
            disabled={!isDirty || hasValidationErrors}
            className="hidden sm:inline-flex"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            {saving ? 'Saving...' : isDirty ? 'Save Profile' : 'Saved'}
          </Button>
        }
      />

      {/* Section 1: Academic Information & Target Roles */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        {/* Academic Details */}
        <Card className="lg:col-span-2">
          <SectionTitle icon={GraduationCap} title="Academic Education" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="College / University"
              type="text"
              value={profile?.education?.university || ''}
              onChange={(e) => handleEducationChange('university', e.target.value)}
              placeholder="e.g. Stanford University"
            />

            <Input
              label="Degree / Major"
              type="text"
              value={profile?.education?.degree || ''}
              onChange={(e) => handleEducationChange('degree', e.target.value)}
              placeholder="e.g. B.Tech Computer Science"
            />

            <Input
              label="Expected Graduation Year"
              type="number"
              min="1990"
              max="2035"
              value={profile?.education?.grad_year ?? ''}
              onChange={(e) => handleEducationChange('grad_year', e.target.value)}
              placeholder="e.g. 2026"
              error={validationErrors.grad_year}
            />

            <Input
              label="CGPA or Percentage"
              type="number"
              step="0.01"
              min="0"
              max="100"
              value={profile?.education?.cgpa ?? ''}
              onChange={(e) => handleEducationChange('cgpa', e.target.value)}
              placeholder="e.g. 3.8 or 85"
              error={validationErrors.cgpa}
              hint="Scale 0–10 (GPA) or 0–100 (%)"
            />
          </div>
        </Card>

        {/* Target Roles Multi-select */}
        <Card className="flex flex-col justify-between">
          <div>
            <SectionTitle icon={Target} title="Target Roles" />
            <p className="text-xs text-ink-muted mb-4 leading-relaxed">
              Select one or more target roles. AI benchmarks your readiness against these industry baselines.
            </p>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Target roles">
              {POPULAR_ROLES.map((role) => {
                const selected = profile?.target_roles?.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleRoleToggle(role)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-control text-xs font-semibold border transition-all duration-150 ${
                      selected
                        ? 'bg-forest-800 text-white border-forest-900 shadow-sm hover:bg-forest-900'
                        : 'bg-surface-subtle text-ink-secondary border-line-strong hover:bg-surface hover:border-forest-400'
                    }`}
                  >
                    {selected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                    <span>{role}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] text-ink-muted mt-5 pt-3 border-t border-line">
            Primary role:{' '}
            <span className="font-bold text-forest-800">
              {profile?.target_roles?.[0] || 'Full-Stack Developer'}
            </span>
          </p>
        </Card>
      </div>

      {/* Section 2: Technical Skills Inventory */}
      <Card>
        <SectionTitle
          icon={Code2}
          title="Technical Skills Inventory"
          subtitle="Skills added here auto-save and sync directly with your AI Skill Gap Analyzer."
          rightSlot={
            <Button size="sm" onClick={() => openAddSkillModal('languages')}>
              <Plus className="w-4 h-4" aria-hidden="true" /> Add Skill
            </Button>
          }
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {SKILL_CATEGORIES.map((cat) => {
            const catSkills = (profile?.skills || []).filter(
              (s) => normalizeCategory(s.category) === cat.id
            );

            return (
              <div
                key={cat.id}
                className="p-4 rounded-card bg-surface-subtle border border-line flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-ink-primary">
                      {cat.label} ({catSkills.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => openAddSkillModal(cat.id)}
                      className="text-[11px] font-semibold text-forest-800 hover:text-forest-950 inline-flex items-center gap-1 rounded-lg px-2 py-0.5 hover:bg-forest-50 transition-colors"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" /> Add
                    </button>
                  </div>

                  {/* Git detected hint in Tools & DevOps when GitHub is connected */}
                  {cat.id === 'tools' && isGithubConnected && !hasGitInProfile && (
                    <div className="mb-3 p-2.5 rounded-control bg-forest-50/80 border border-forest-200 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Github className="w-3.5 h-3.5 text-forest-800 shrink-0" aria-hidden="true" />
                        <span className="text-[11px] font-semibold text-forest-900 truncate">
                          Git detected via @{profile.github_username}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-7 px-2.5 text-[11px]"
                        onClick={() => handleQuickAddDetectedSkill('Git', 'tools')}
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" /> Add Git
                      </Button>
                    </div>
                  )}

                  {catSkills.length === 0 ? (
                    <EmptyState
                      compact
                      icon={Code2}
                      title="No skills added yet"
                      action={
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openAddSkillModal(cat.id)}
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add {cat.label}
                        </Button>
                      }
                    />
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {catSkills.map((skill) => {
                        const prof = (skill.proficiency || 'intermediate').toLowerCase();
                        return (
                          <div
                            key={skill.name}
                            className="group inline-flex items-center gap-2 min-h-[34px] px-3 py-1 rounded-control bg-surface border border-line-strong text-xs text-ink-primary shadow-sm hover:border-forest-300 transition-all duration-150"
                          >
                            <span className="font-semibold">{skill.name}</span>
                            <Badge
                              variant={PROFICIENCY_BADGE_VARIANT[prof] || 'neutral'}
                              shape="tag"
                              size="xs"
                              className="capitalize"
                            >
                              {prof}
                            </Badge>
                            <button
                              type="button"
                              onClick={() => handleRemoveSkill(skill)}
                              aria-label={`Remove ${skill.name}`}
                              title={`Remove ${skill.name}`}
                              className="p-0.5 rounded text-ink-muted hover:text-rose-700 hover:bg-rose-50 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus:opacity-100 transition-all duration-150"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Section 2B: Resume Upload & Certifications Evidence */}
      <Card>
        <SectionTitle
          icon={FileText}
          title="Resume & Certifications Evidence"
          subtitle="Upload your PDF/TXT resume or paste text—skills & certifications auto-check your Global IT Roadmaps."
          rightSlot={
            <Button to="/roadmaps" variant="secondary" size="sm">
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" /> View Checked Roadmaps
            </Button>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Resume Upload Form */}
          <form onSubmit={handleUploadResume} className="space-y-3 p-4 rounded-card bg-surface-subtle border border-line">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-primary">
                Upload Resume (.pdf / .txt)
              </span>
              {profile?.resume_filename && (
                <Badge variant="purple" size="xs">
                  Synced: {profile.resume_filename}
                </Badge>
              )}
            </div>

            <label className="flex items-center justify-between gap-3 px-4 py-3 rounded-control bg-surface border border-dashed border-line-strong hover:border-forest-500 cursor-pointer transition-colors">
              <div className="flex items-center gap-2.5 min-w-0">
                <Upload className="w-4 h-4 text-forest-700 shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-ink-primary truncate">
                  {resumeFile ? resumeFile.name : 'Choose PDF or TXT resume file...'}
                </span>
              </div>
              <span className="text-[11px] font-bold text-forest-800 shrink-0">Browse</span>
              <input
                type="file"
                accept=".pdf,.txt,.md"
                onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                className="sr-only"
              />
            </label>

            <Textarea
              rows={3}
              aria-label="Or paste resume text"
              placeholder="Or paste your resume summary, skills, and certifications here..."
              value={resumeTextInput}
              onChange={(e) => setResumeTextInput(e.target.value)}
            />

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="text-[11px] text-ink-muted">
                {profile?.resume_skills?.length > 0
                  ? `${profile.resume_skills.length} skills matched from resume`
                  : 'Auto-extracts skills, tools & certs'}
              </span>
              <Button
                type="submit"
                size="sm"
                loading={uploadingResume}
                disabled={!resumeFile && !resumeTextInput.trim()}
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                {uploadingResume ? 'Parsing...' : 'Parse & Sync Resume'}
              </Button>
            </div>
          </form>

          {/* Certifications Manager */}
          <div className="space-y-3 p-4 rounded-card bg-surface-subtle border border-line flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-ink-primary flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-forest-700" aria-hidden="true" />
                  Earned Certifications ({profile?.certifications?.length || 0})
                </span>
              </div>

              {profile?.certifications?.length ? (
                <div className="flex flex-wrap gap-2 mb-3">
                  {profile.certifications.map((cert) => (
                    <span
                      key={cert}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-control bg-surface border border-line-strong text-xs font-semibold text-ink-primary"
                    >
                      <span>{cert}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveCertification(cert)}
                        aria-label={`Remove certification ${cert}`}
                        disabled={saving}
                        className="text-ink-muted hover:text-rose-700 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-muted italic mb-3">
                  No certifications added yet. Upload a resume or add one below.
                </p>
              )}
            </div>

            <form onSubmit={handleAddCertification} className="flex items-center gap-2 pt-2 border-t border-line">
              <div className="flex-1">
                <Input
                  type="text"
                  aria-label="Add certification"
                  placeholder="e.g. AWS Cloud Practitioner, HackerRank SQL"
                  value={newCert}
                  onChange={(e) => setNewCert(e.target.value)}
                />
              </div>
              <Button type="submit" variant="secondary" size="md" disabled={saving || !newCert.trim()}>
                <Plus className="w-4 h-4" aria-hidden="true" /> Add
              </Button>
            </form>
          </div>
        </div>
      </Card>

      {/* Section 3: GitHub Integration */}
      <Card>
        <SectionTitle
          icon={Github}
          title="GitHub Projects & Repositories Showcase"
          subtitle="Sync your public GitHub repositories, detect tech stacks, and import them into your portfolio."
          rightSlot={
            isGithubConnected && (
              <Badge variant="forest" icon={Check}>
                @{profile.github_username}
              </Badge>
            )
          }
        />

        <form onSubmit={handleSyncGithub} className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="flex-1">
            <Input
              icon={Github}
              type="text"
              aria-label="GitHub username"
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
              placeholder="GitHub username or profile URL"
            />
          </div>
          <Button
            type="submit"
            loading={syncingGithub}
            disabled={syncingGithub || !githubUsername.trim()}
            className="h-11 shrink-0"
          >
            {!syncingGithub && <RefreshCw className="w-4 h-4" aria-hidden="true" />}
            {syncingGithub ? 'Syncing...' : 'Sync GitHub Projects'}
          </Button>
        </form>

        {githubData && (
          <div className="space-y-6">
            {githubData.notice && (
              <p role="status" className="rounded-control border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                {githubData.notice}
              </p>
            )}
            <div className="p-5 rounded-card bg-surface-subtle border border-line space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-3">
                  {githubData.avatar_url && (
                    <img
                      src={githubData.avatar_url}
                      alt={`${githubData.username} avatar`}
                      className="w-12 h-12 rounded-full border border-forest-200 shadow-sm"
                    />
                  )}
                  <div>
                    <h3 className="text-sm font-bold text-ink-primary flex items-center gap-2">
                      {githubData.name || githubData.username}
                      <span className="text-xs font-normal text-ink-muted">
                        (@{githubData.username})
                      </span>
                    </h3>
                    <p className="text-xs text-ink-muted">
                      {githubData.bio || 'Verified GitHub Public Profile'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="cream" shape="tag" size="md">
                    {allRepos.length} Repositories
                  </Badge>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleImportGithubSkills}
                    disabled={saving}
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    Import Detected Skills
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleImportAllProjects}
                    loading={importingProjects}
                  >
                    <ArrowDownToLine className="w-3.5 h-3.5" aria-hidden="true" />
                    Import All to Portfolio
                  </Button>
                </div>
              </div>

              {githubData.top_languages?.length > 0 && (
                <div className="pt-3 border-t border-line flex items-center gap-2 flex-wrap text-xs">
                  <span className="font-bold text-ink-primary">Primary Languages:</span>
                  {githubData.top_languages.map((lang) => (
                    <Badge key={lang} variant="forest" shape="tag" size="xs">
                      {lang}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Search & Custom Tech Filter */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="w-full sm:w-72">
                <Input
                  icon={Search}
                  type="text"
                  aria-label="Search repositories"
                  placeholder="Search by repo or tech..."
                  value={repoSearch}
                  onChange={(e) => setRepoSearch(e.target.value)}
                />
              </div>

              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <span className="text-xs font-semibold text-ink-muted whitespace-nowrap">
                  Filter Tech:
                </span>
                <Select
                  value={repoTechFilter}
                  onChange={setRepoTechFilter}
                  options={repoFilterOptions}
                  size="sm"
                  className="w-full sm:w-52"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[560px] overflow-y-auto pr-1">
              {filteredRepos.length === 0 ? (
                <div className="col-span-full">
                  <EmptyState
                    compact
                    icon={Search}
                    title="No matching repositories"
                    description="Try clearing your search query or selecting All Technologies."
                  />
                </div>
              ) : (
                filteredRepos.map((repo) => {
                  const isImported =
                    portfolioGithubUrls.has(repo.html_url) ||
                    portfolioTitles.has(repo.name.toLowerCase().replace(/[^a-z0-9]/g, ''));

                  return (
                    <div
                      key={repo.name}
                      className="p-4 rounded-card bg-surface border border-line hover:border-forest-400 transition-all duration-150 shadow-soft flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-1.5">
                          <a
                            href={repo.html_url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-bold text-ink-primary hover:text-forest-800 text-sm inline-flex items-center gap-1.5 transition-colors group"
                          >
                            <span>{repo.name}</span>
                            <ExternalLink className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" aria-hidden="true" />
                          </a>

                          <div className="flex items-center gap-2 text-ink-muted text-xs shrink-0">
                            {repo.stars > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                <Star className="w-3 h-3 text-amber-500 fill-amber-500" aria-hidden="true" />{' '}
                                {repo.stars}
                              </span>
                            )}
                            {repo.forks > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                <GitFork className="w-3 h-3" aria-hidden="true" /> {repo.forks}
                              </span>
                            )}
                          </div>
                        </div>

                        <p className="text-xs text-ink-secondary leading-relaxed line-clamp-2 mb-3">
                          {repo.description || 'No description provided on GitHub.'}
                        </p>
                      </div>

                      <div>
                        <div className="flex flex-wrap gap-1.5 mb-3 pt-2 border-t border-line">
                          {repo.tech_stack?.length > 0
                            ? repo.tech_stack.map((tech) => (
                                <Badge key={tech} variant="forest" shape="tag" size="xs">
                                  {tech}
                                </Badge>
                              ))
                            : repo.language && (
                                <Badge variant="neutral" shape="tag" size="xs">
                                  {repo.language}
                                </Badge>
                              )}
                        </div>

                        <div className="flex items-center justify-between text-xs pt-2 border-t border-line">
                          <a
                            href={repo.html_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-forest-800 hover:underline font-semibold inline-flex items-center gap-1"
                          >
                            <Github className="w-3.5 h-3.5" aria-hidden="true" /> View on GitHub
                          </a>

                          {isImported ? (
                            <Badge variant="forest" shape="tag" size="xs" icon={Check}>
                              In Portfolio
                            </Badge>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              className="h-7 px-2.5 text-[11px]"
                              onClick={() => handleImportSingleProject(repo)}
                              disabled={importingProjects}
                            >
                              + Import
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </Card>

      {/* Section 4: Portfolio Projects */}
      <Card>
        <SectionTitle
          icon={FolderGit2}
          title={`Active Portfolio Projects (${profile?.projects?.length || 0})`}
          subtitle="Projects grant +5% each (up to +15% max) toward your Career Readiness Score."
          rightSlot={
            <Button variant="secondary" size="sm" onClick={() => setShowProjectModal(true)}>
              <Plus className="w-4 h-4" aria-hidden="true" /> Add Manual Project
            </Button>
          }
        />

        {profile?.projects?.length === 0 ? (
          <EmptyState
            icon={FolderGit2}
            title="No projects added yet"
            description="Sync your GitHub repositories above or add a project manually to unlock your portfolio readiness bonus."
            action={
              <Button variant="secondary" size="sm" onClick={() => setShowProjectModal(true)}>
                <Plus className="w-4 h-4" aria-hidden="true" /> Add Project
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {profile?.projects?.map((project) => (
              <div
                key={project.id}
                className="p-5 rounded-card bg-surface-subtle border border-line hover:border-forest-300 transition-all duration-150 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <h3 className="font-bold text-ink-primary text-base">{project.title}</h3>
                    <button
                      type="button"
                      onClick={() => handleDeleteProject(project.id)}
                      aria-label={`Delete project ${project.title}`}
                      title="Delete project"
                      className="p-1.5 rounded-lg text-ink-muted hover:text-rose-700 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-xs text-ink-secondary leading-relaxed mb-4">
                    {project.description}
                  </p>
                </div>

                <div>
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {project.tech_stack?.map((tech) => (
                      <Badge key={tech} variant="forest" shape="tag" size="xs">
                        {tech}
                      </Badge>
                    ))}
                  </div>

                  {(project.github_url || project.live_url) && (
                    <div className="flex items-center gap-4 pt-3 border-t border-line text-xs">
                      {project.github_url && (
                        <a
                          href={project.github_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-forest-800 hover:underline"
                        >
                          <Github className="w-3.5 h-3.5" aria-hidden="true" /> Code Repo
                        </a>
                      )}
                      {project.live_url && (
                        <a
                          href={project.live_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-ink-primary hover:text-forest-800 hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" /> Live Demo
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Sticky Mobile Save Bar */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-40 p-3 bg-surface/95 backdrop-blur-md border-t border-line shadow-premium">
        <Button
          onClick={handleSaveProfile}
          loading={saving}
          disabled={!isDirty || hasValidationErrors}
          className="w-full"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          {saving ? 'Saving...' : isDirty ? 'Save Profile Changes' : 'All Changes Saved'}
        </Button>
      </div>

      {/* Add Skill Modal with Autocomplete */}
      <Modal
        open={showSkillModal}
        onClose={() => setShowSkillModal(false)}
        title="Add Technical Skill"
        description="Select a category, pick or type a skill, and choose your proficiency level."
      >
        <form onSubmit={handleAddSkill} className="space-y-4">
          <Select
            label="Category"
            value={newSkill.category}
            onChange={(val) => setNewSkill({ ...newSkill, category: val })}
            options={SKILL_CATEGORIES.map((c) => ({ value: c.id, label: c.label }))}
          />

          <div>
            <Input
              label="Skill Name"
              type="text"
              required
              autoFocus
              placeholder="e.g. Docker, TypeScript, Redis, Git"
              value={newSkill.name}
              onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
            />
            {autocompleteOptions.length > 0 && (
              <div className="mt-2">
                <p className="text-[11px] font-semibold text-ink-muted mb-1.5">
                  Suggestions:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {autocompleteOptions.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        setNewSkill((prev) => ({
                          ...prev,
                          name: item,
                          category: guessCategory(item),
                        }))
                      }
                      className="px-2.5 py-1 rounded-pill text-[11px] font-semibold bg-surface-muted hover:bg-forest-50 text-ink-secondary hover:text-forest-900 border border-line-strong hover:border-forest-300 transition-colors"
                    >
                      + {item}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-ink-primary mb-2">
              Proficiency Level
            </span>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Proficiency level">
              {['beginner', 'intermediate', 'advanced'].map((level) => {
                const active = newSkill.proficiency === level;
                return (
                  <button
                    key={level}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setNewSkill({ ...newSkill, proficiency: level })}
                    className={`py-2 px-2.5 rounded-control text-xs font-bold capitalize border transition-all duration-150 ${
                      active
                        ? 'bg-forest-800 text-white border-forest-900 shadow-sm'
                        : 'bg-surface-subtle text-ink-secondary border-line-strong hover:bg-surface'
                    }`}
                  >
                    {level}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-ink-muted mt-1.5">
              {PROFICIENCY_OPTIONS.find((o) => o.value === newSkill.proficiency)?.label}
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-line">
            <Button variant="outline" size="sm" onClick={() => setShowSkillModal(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={saving} disabled={!newSkill.name.trim()}>
              Add &amp; Save Skill
            </Button>
          </div>
        </form>
      </Modal>

      {/* Add Project Modal */}
      <Modal
        open={showProjectModal}
        onClose={() => setShowProjectModal(false)}
        title="Add Portfolio Project"
        description="Describe a project you built and the technologies used."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleAddProject} className="space-y-4">
          <Input
            label="Project Title"
            type="text"
            required
            placeholder="e.g. Distributed Task Queue"
            value={newProject.title}
            onChange={(e) => setNewProject({ ...newProject, title: e.target.value })}
          />

          <Textarea
            label="Description & Impact"
            required
            rows={3}
            placeholder="e.g. Built an asynchronous task worker with Redis and FastAPI, reducing latency by 40%."
            value={newProject.description}
            onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
          />

          <Input
            label="Tech Stack (Comma Separated)"
            type="text"
            placeholder="e.g. React, Python, PostgreSQL, Docker"
            value={newProject.tech_stack}
            onChange={(e) => setNewProject({ ...newProject, tech_stack: e.target.value })}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="GitHub URL (Optional)"
              type="url"
              placeholder="https://github.com/..."
              value={newProject.github_url}
              onChange={(e) => setNewProject({ ...newProject, github_url: e.target.value })}
            />
            <Input
              label="Live Demo Link (Optional)"
              type="url"
              placeholder="https://myproject.com"
              value={newProject.live_url}
              onChange={(e) => setNewProject({ ...newProject, live_url: e.target.value })}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-line">
            <Button variant="outline" size="sm" onClick={() => setShowProjectModal(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" loading={savingProject}>
              Save Project
            </Button>
          </div>
        </form>
      </Modal>
    </PageContainer>
  );
};

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { Layout } from './components/layout/Layout';
import { Login } from './pages/auth/Login';
import { Register } from './pages/auth/Register';
import { Profile } from './pages/profile/Profile';
import { Dashboard } from './pages/dashboard/Dashboard';
import { SkillGap } from './pages/skill_gap/SkillGap';
import { ActionPlan } from './pages/action_plan/ActionPlan';
import { Interview } from './pages/interview/Interview';
import { Mentor } from './pages/mentor/Mentor';
import { SkillQuiz } from './pages/quiz/SkillQuiz';
import { Roadmaps } from './pages/roadmaps/Roadmaps';

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected App Routes */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="profile" element={<Profile />} />
            <Route path="skill-gap" element={<SkillGap />} />
            <Route path="roadmaps" element={<Roadmaps />} />
            <Route path="interview-prep" element={<Interview />} />
            <Route path="interview" element={<Navigate to="/interview-prep" replace />} />
            <Route path="skill-quiz" element={<SkillQuiz />} />
            <Route path="action-plan" element={<ActionPlan />} />
            <Route path="career-mentor" element={<Mentor />} />
            <Route path="mentor" element={<Navigate to="/career-mentor" replace />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;

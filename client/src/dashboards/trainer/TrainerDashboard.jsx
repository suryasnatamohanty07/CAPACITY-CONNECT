import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  Accessibility,
  BadgeCheck,
  Bell,
  BookOpen,
  Calendar,
  ClipboardCheck,
  FileQuestion,
  FolderKanban,
  FolderOpen,
  FolderPlus,
  LayoutDashboard,
  Library,
  MessageSquare,
  Network,
  PlusSquare,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  UserPlus,
  Users,
  Wand2,
  Workflow,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import TrainerOverview from './TrainerOverview';
import TrainerProfilePage from './TrainerProfilePage';
import TrainerCoursesPage from './TrainerCoursesPage';
import TrainerAssessmentsPage from './TrainerAssessmentsPage';
import TrainerPerformancePage from './TrainerPerformancePage';
import TrainerLibraryPage from './TrainerLibraryPage';
import TrainerFeedbackPage from './TrainerFeedbackPage';
import TrainerAIGeneratorPage from './TrainerAIGeneratorPage';
import TrainerSessionsPage from './TrainerSessionsPage';
import TrainerDiscussionsPage from './TrainerDiscussionsPage';
import KnowledgeRepositoryPage from '../trainee/KnowledgeRepositoryPage';
import FindMentorPage from '../shared/FindMentorPage';
import MarketplacePage from '../shared/MarketplacePage';
import StudyGroupsPage from '../shared/StudyGroupsPage';
import SkillVerificationPage from '../shared/SkillVerificationPage';
import KnowledgeGraphPage from '../shared/KnowledgeGraphPage';
import ProjectSkillIntelligencePage from '../shared/ProjectSkillIntelligencePage';
import SkillCredentialsPage from '../shared/SkillCredentialsPage';
import Feedback360Page from '../shared/Feedback360Page';
import ComplianceCentrePage from '../shared/ComplianceCentrePage';
import AIAgentHubPage from '../shared/AIAgentHubPage';
import AccessibilitySettingsPage from '../../pages/shared/AccessibilitySettingsPage';
import NotificationsPage from '../../pages/shared/NotificationsPage';
import SettingsPage from '../../pages/shared/SettingsPage';

const NAV_ITEMS = [
  { group: 'Overview', to: '/trainer', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { group: 'Courses & AI', to: '/trainer/ai-course', label: 'Course Generator', icon: Wand2 },
  { group: 'Courses & AI', to: '/trainer/courses', label: 'My Courses', icon: BookOpen },
  { group: 'Courses & AI', to: '/trainer/manage-courses', label: 'Course Management', icon: PlusSquare },
  { group: 'Courses & AI', to: '/trainer/marketplace', label: 'Marketplace', icon: ShoppingBag },
  { group: 'Courses & AI', to: '/trainer/ai-quiz', label: 'Quiz Generator', icon: Sparkles },
  { group: 'Courses & AI', to: '/trainer/questionnaires', label: 'Questionnaires', icon: FileQuestion },
  { group: 'Courses & AI', to: '/trainer/assessments', label: 'Assessments', icon: ClipboardCheck },
  { group: 'Delivery & People', to: '/trainer/sessions', label: 'Training Sessions', icon: Calendar },
  { group: 'Delivery & People', to: '/trainer/performance', label: 'Trainee Management', icon: Users },
  { group: 'Delivery & People', to: '/trainer/project-skills', label: 'Project Evaluation', icon: FolderKanban },
  { group: 'Delivery & People', to: '/trainer/credentials', label: 'Credential Issuance', icon: ShieldCheck },
  { group: 'Delivery & People', to: '/trainer/feedback-360', label: '360 Feedback', icon: Users },
  { group: 'Delivery & People', to: '/trainer/compliance', label: 'Compliance Training', icon: ShieldCheck },
  { group: 'Delivery & People', to: '/trainer/agent-hub', label: 'AI Agent Hub', icon: Workflow },
  { group: 'Delivery & People', to: '/trainer/skill-verification', label: 'Skill Verification', icon: BadgeCheck },
  { group: 'Delivery & People', to: '/trainer/knowledge-graph', label: 'Knowledge Graph', icon: Network },
  { group: 'Delivery & People', to: '/trainer/mentors', label: 'Mentor Activities', icon: UserPlus },
  { group: 'Delivery & People', to: '/trainer/study-groups', label: 'Study Groups', icon: Users },
  { group: 'Delivery & People', to: '/trainer/discussions', label: 'Discussions', icon: MessageSquare },
  { group: 'Resources', to: '/trainer/repository', label: 'Knowledge Repo (RAG)', icon: FolderOpen },
  { group: 'Resources', to: '/trainer/library', label: 'Learning Resources', icon: Library },
  { group: 'Resources', to: '/trainer/upload', label: 'Upload Content', icon: FolderPlus },
  { group: 'Resources', to: '/trainer/feedback', label: 'Feedback', icon: MessageSquare },
  { group: 'Account', to: '/trainer/notifications', label: 'Notifications', icon: Bell },
  { group: 'Account', to: '/trainer/profile', label: 'Profile Settings', icon: User },
  { group: 'Account', to: '/trainer/accessibility', label: 'Accessibility', icon: Accessibility },
  { group: 'Account', to: '/trainer/settings', label: 'Security', icon: Settings },
];

export default function TrainerDashboard() {
  return (
    <DashboardLayout navItems={NAV_ITEMS} roleLabel="Trainer">
      <Routes>
        <Route index element={<TrainerOverview />} />
        <Route path="ai-course" element={<TrainerAIGeneratorPage mode="course" />} />
        <Route path="ai-quiz" element={<TrainerAIGeneratorPage mode="quiz" />} />
        <Route path="sessions" element={<TrainerSessionsPage />} />
        <Route path="discussions" element={<TrainerDiscussionsPage />} />
        <Route path="mentors" element={<FindMentorPage mode="trainer" />} />
        <Route path="marketplace" element={<MarketplacePage />} />
        <Route path="study-groups" element={<StudyGroupsPage />} />
        <Route path="repository" element={<KnowledgeRepositoryPage />} />
        <Route path="profile" element={<TrainerProfilePage />} />
        <Route path="courses" element={<TrainerCoursesPage openCreate={false} />} />
        <Route path="manage-courses" element={<TrainerCoursesPage openCreate />} />
        <Route path="questionnaires" element={<TrainerAssessmentsPage kind="questionnaire" />} />
        <Route path="assessments" element={<TrainerAssessmentsPage kind="assessment" />} />
        <Route path="performance" element={<TrainerPerformancePage />} />
        <Route path="skill-verification" element={<SkillVerificationPage mode="trainer" />} />
        <Route path="knowledge-graph" element={<KnowledgeGraphPage />} />
        <Route path="project-skills" element={<ProjectSkillIntelligencePage mode="trainer" />} />
        <Route path="credentials" element={<SkillCredentialsPage mode="trainer" />} />
        <Route path="feedback-360" element={<Feedback360Page />} />
        <Route path="compliance" element={<ComplianceCentrePage mode="trainer" />} />
        <Route path="agent-hub" element={<AIAgentHubPage role="trainer" />} />
        <Route path="accessibility" element={<AccessibilitySettingsPage />} />
        <Route path="library" element={<TrainerLibraryPage defaultOpenUpload={false} />} />
        <Route path="upload" element={<TrainerLibraryPage defaultOpenUpload />} />
        <Route path="feedback" element={<TrainerFeedbackPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/trainer" replace />} />
      </Routes>
    </DashboardLayout>
  );
}

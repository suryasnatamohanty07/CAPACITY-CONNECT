import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  Accessibility,
  Award,
  BadgeCheck,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Brain,
  Briefcase,
  ClipboardCheck,
  Code2,
  Compass,
  FileSearch,
  FolderKanban,
  FolderOpen,
  Gauge,
  Layers,
  LayoutDashboard,
  Map,
  MessageSquareHeart,
  Mic,
  Network,
  Route as RouteIcon,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Target,
  Trophy,
  User,
  UserPlus,
  Users,
  Workflow,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import TraineeOverview from './TraineeOverview';
import TraineeProfilePage from './TraineeProfilePage';
import ExploreCoursesPage from './ExploreCoursesPage';
import CourseDetailPage from './CourseDetailPage';
import MyEnrollmentsPage from './MyEnrollmentsPage';
import LearningResourcesPage from './LearningResourcesPage';
import TraineeAssessmentsPage from './TraineeAssessmentsPage';
import TraineePerformancePage from './TraineePerformancePage';
import CertificatesPage from './CertificatesPage';
import FeedbackPage from './FeedbackPage';
import SkillGapPage from './SkillGapPage';
import RoadmapPage from './RoadmapPage';
import CareerReadinessPage from './CareerReadinessPage';
import AIAssistantPage from './AIAssistantPage';
import MockInterviewPage from './MockInterviewPage';
import PortfolioPage from './PortfolioPage';
import GamificationPage from './GamificationPage';
import VoiceTutorPage from './VoiceTutorPage';
import KnowledgeRepositoryPage from './KnowledgeRepositoryPage';
import AdaptiveLearningPage from './AdaptiveLearningPage';
import FindMentorPage from '../shared/FindMentorPage';
import MarketplacePage from '../shared/MarketplacePage';
import ChallengesPage from '../shared/ChallengesPage';
import StudyGroupsPage from '../shared/StudyGroupsPage';
import SkillVerificationPage from '../shared/SkillVerificationPage';
import KnowledgeGraphPage from '../shared/KnowledgeGraphPage';
import ProjectSkillIntelligencePage from '../shared/ProjectSkillIntelligencePage';
import CareerPathExplorerPage from './CareerPathExplorerPage';
import ProfileIntelligencePage from './ProfileIntelligencePage';
import InternalOpportunitiesPage from '../shared/InternalOpportunitiesPage';
import SkillCredentialsPage from '../shared/SkillCredentialsPage';
import Feedback360Page from '../shared/Feedback360Page';
import AIAgentHubPage from '../shared/AIAgentHubPage';
import AccessibilitySettingsPage from '../../pages/shared/AccessibilitySettingsPage';
import NotificationsPage from '../../pages/shared/NotificationsPage';
import SettingsPage from '../../pages/shared/SettingsPage';

const NAV_ITEMS = [
  { group: 'Learning', to: '/trainee', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { group: 'Learning', to: '/trainee/enrollments', label: 'My Courses', icon: BookOpen },
  { group: 'Learning', to: '/trainee/marketplace', label: 'Training Marketplace', icon: ShoppingBag },
  { group: 'Learning', to: '/trainee/courses', label: 'Explore Catalog', icon: Compass },
  { group: 'Learning', to: '/trainee/adaptive', label: 'Adaptive Learning', icon: Brain },
  { group: 'Learning', to: '/trainee/assessments', label: 'Assessments', icon: ClipboardCheck },
  { group: 'AI Intelligence', to: '/trainee/agent-hub', label: 'AI Agent Hub', icon: Workflow },
  { group: 'AI Intelligence', to: '/trainee/project-skills', label: 'Project Skill Intel', icon: FolderKanban },
  { group: 'AI Intelligence', to: '/trainee/career-paths', label: 'Career Path Explorer', icon: RouteIcon },
  { group: 'AI Intelligence', to: '/trainee/profile-intel', label: 'AI Profile Intel', icon: FileSearch },
  { group: 'AI Intelligence', to: '/trainee/voice-tutor', label: 'AI Voice Tutor', icon: Mic },
  { group: 'AI Intelligence', to: '/trainee/assistant', label: 'AI Learning Assistant', icon: Bot },
  { group: 'AI Intelligence', to: '/trainee/repository', label: 'Knowledge Repository', icon: FolderOpen },
  { group: 'AI Intelligence', to: '/trainee/skill-gap', label: 'AI Skill Analyzer', icon: Target },
  { group: 'AI Intelligence', to: '/trainee/skill-verification', label: 'Skill Verification', icon: BadgeCheck },
  { group: 'AI Intelligence', to: '/trainee/knowledge-graph', label: 'Knowledge Graph', icon: Network },
  { group: 'AI Intelligence', to: '/trainee/roadmap', label: 'Learning Roadmap', icon: Map },
  { group: 'AI Intelligence', to: '/trainee/readiness', label: 'Career Readiness', icon: Gauge },
  { group: 'AI Intelligence', to: '/trainee/interview', label: 'Mock Interview', icon: Mic },
  { group: 'Growth & Community', to: '/trainee/opportunities', label: 'Internal Opportunities', icon: Briefcase },
  { group: 'Growth & Community', to: '/trainee/credentials', label: 'Skill Credentials', icon: ShieldCheck },
  { group: 'Growth & Community', to: '/trainee/feedback-360', label: '360 Feedback', icon: Users },
  { group: 'Growth & Community', to: '/trainee/mentors', label: 'Find a Mentor', icon: UserPlus },
  { group: 'Growth & Community', to: '/trainee/challenges', label: 'Practical Challenges', icon: Code2 },
  { group: 'Growth & Community', to: '/trainee/study-groups', label: 'Study Groups', icon: Users },
  { group: 'Growth & Community', to: '/trainee/portfolio', label: 'My Portfolio', icon: Layers },
  { group: 'Growth & Community', to: '/trainee/gamification', label: 'Achievements & XP', icon: Trophy },
  { group: 'Growth & Community', to: '/trainee/certificates', label: 'Certificates', icon: Award },
  { group: 'Growth & Community', to: '/trainee/performance', label: 'My Performance', icon: BarChart3 },
  { group: 'Account', to: '/trainee/resources', label: 'Resource Library', icon: FolderOpen },
  { group: 'Account', to: '/trainee/feedback', label: 'Feedback', icon: MessageSquareHeart },
  { group: 'Account', to: '/trainee/notifications', label: 'Notifications', icon: Bell },
  { group: 'Account', to: '/trainee/profile', label: 'Profile Settings', icon: User },
  { group: 'Account', to: '/trainee/accessibility', label: 'Accessibility', icon: Accessibility },
  { group: 'Account', to: '/trainee/settings', label: 'Security Settings', icon: Settings },
];

export default function TraineeDashboard() {
  return (
    <DashboardLayout navItems={NAV_ITEMS} roleLabel="Trainee">
      <Routes>
        <Route index element={<TraineeOverview />} />
        <Route path="skill-gap" element={<SkillGapPage />} />
        <Route path="skill-verification" element={<SkillVerificationPage mode="trainee" />} />
        <Route path="knowledge-graph" element={<KnowledgeGraphPage />} />
        <Route path="agent-hub" element={<AIAgentHubPage role="trainee" />} />
        <Route path="project-skills" element={<ProjectSkillIntelligencePage mode="trainee" />} />
        <Route path="career-paths" element={<CareerPathExplorerPage />} />
        <Route path="profile-intel" element={<ProfileIntelligencePage />} />
        <Route path="opportunities" element={<InternalOpportunitiesPage mode="trainee" />} />
        <Route path="credentials" element={<SkillCredentialsPage mode="trainee" />} />
        <Route path="feedback-360" element={<Feedback360Page />} />
        <Route path="accessibility" element={<AccessibilitySettingsPage />} />
        <Route path="roadmap" element={<RoadmapPage />} />
        <Route path="readiness" element={<CareerReadinessPage />} />
        <Route path="voice-tutor" element={<VoiceTutorPage />} />
        <Route path="assistant" element={<AIAssistantPage />} />
        <Route path="repository" element={<KnowledgeRepositoryPage />} />
        <Route path="adaptive" element={<AdaptiveLearningPage />} />
        <Route path="mentors" element={<FindMentorPage mode="trainee" />} />
        <Route path="marketplace" element={<MarketplacePage />} />
        <Route path="challenges" element={<ChallengesPage />} />
        <Route path="study-groups" element={<StudyGroupsPage />} />
        <Route path="interview" element={<MockInterviewPage />} />
        <Route path="portfolio" element={<PortfolioPage />} />
        <Route path="gamification" element={<GamificationPage />} />
        <Route path="profile" element={<TraineeProfilePage />} />
        <Route path="courses" element={<ExploreCoursesPage />} />
        <Route path="courses/:id" element={<CourseDetailPage />} />
        <Route path="enrollments" element={<MyEnrollmentsPage />} />
        <Route path="resources" element={<LearningResourcesPage />} />
        <Route path="assessments" element={<TraineeAssessmentsPage />} />
        <Route path="performance" element={<TraineePerformancePage />} />
        <Route path="certificates" element={<CertificatesPage />} />
        <Route path="feedback" element={<FeedbackPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/trainee" replace />} />
      </Routes>
    </DashboardLayout>
  );
}

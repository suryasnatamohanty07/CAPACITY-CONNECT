import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  Accessibility,
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Briefcase,
  ClipboardCheck,
  FileSearch,
  FolderOpen,
  Gauge,
  LayoutDashboard,
  MessageSquareHeart,
  Route as RouteIcon,
  Settings,
  ShoppingBag,
  Target,
  Trophy,
  User,
  UserPlus,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import TraineeOverview from './TraineeOverview';
import TraineeProfilePage from './TraineeProfilePage';
import CourseDetailPage from './CourseDetailPage';
import MyEnrollmentsPage from './MyEnrollmentsPage';
import LearningResourcesPage from './LearningResourcesPage';
import TraineeAssessmentsPage from './TraineeAssessmentsPage';
import TraineePerformancePage from './TraineePerformancePage';
import CertificatesPage from './CertificatesPage';
import FeedbackPage from './FeedbackPage';
import SkillGapPage from './SkillGapPage';
import CareerReadinessPage from './CareerReadinessPage';
import AIAssistantPage from './AIAssistantPage';
import GamificationPage from './GamificationPage';
import FindMentorPage from '../shared/FindMentorPage';
import MarketplacePage from '../shared/MarketplacePage';
import CareerPathExplorerPage from './CareerPathExplorerPage';
import ProfileIntelligencePage from './ProfileIntelligencePage';
import InternalOpportunitiesPage from '../shared/InternalOpportunitiesPage';
import AccessibilitySettingsPage from '../../pages/shared/AccessibilitySettingsPage';
import LiveClassroomPage from '../../pages/shared/LiveClassroomPage';
import NotificationsPage from '../../pages/shared/NotificationsPage';
import SettingsPage from '../../pages/shared/SettingsPage';

const NAV_ITEMS = [
  { group: 'Learning', to: '/trainee', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { group: 'Learning', to: '/trainee/enrollments', label: 'My Courses', icon: BookOpen },
  { group: 'Learning', to: '/trainee/marketplace', label: 'Training Marketplace', icon: ShoppingBag },
  { group: 'Learning', to: '/trainee/assessments', label: 'Assessments', icon: ClipboardCheck },
  { group: 'AI Intelligence', to: '/trainee/career-paths', label: 'Career Path Explorer', icon: RouteIcon },
  { group: 'AI Intelligence', to: '/trainee/profile-intel', label: 'AI Profile Intel', icon: FileSearch },
  { group: 'AI Intelligence', to: '/trainee/assistant', label: 'AI Assistant & Voice', icon: Bot },
  { group: 'AI Intelligence', to: '/trainee/skill-gap', label: 'AI Skill Analyzer', icon: Target },
  { group: 'AI Intelligence', to: '/trainee/readiness', label: 'Career Readiness', icon: Gauge },
  { group: 'Growth & Community', to: '/trainee/opportunities', label: 'Internal Opportunities', icon: Briefcase },
  { group: 'Growth & Community', to: '/trainee/mentors', label: 'Find a Mentor', icon: UserPlus },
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
        <Route path="enrollments" element={<MyEnrollmentsPage />} />
        <Route path="marketplace" element={<MarketplacePage />} />
        <Route path="courses/:id" element={<CourseDetailPage />} />
        <Route path="courses/:id/live/:moduleId" element={<LiveClassroomPage role="trainee" />} />
        <Route path="assessments" element={<TraineeAssessmentsPage />} />
        <Route path="career-paths" element={<CareerPathExplorerPage />} />
        <Route path="profile-intel" element={<ProfileIntelligencePage />} />
        <Route path="voice-tutor" element={<Navigate to="/trainee/assistant" replace />} />
        <Route path="assistant" element={<AIAssistantPage />} />
        <Route path="skill-gap" element={<SkillGapPage />} />
        <Route path="readiness" element={<CareerReadinessPage />} />
        <Route path="opportunities" element={<InternalOpportunitiesPage mode="trainee" />} />
        <Route path="mentors" element={<FindMentorPage mode="trainee" />} />
        <Route path="gamification" element={<GamificationPage />} />
        <Route path="certificates" element={<CertificatesPage />} />
        <Route path="performance" element={<TraineePerformancePage />} />
        <Route path="resources" element={<LearningResourcesPage />} />
        <Route path="feedback" element={<FeedbackPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<TraineeProfilePage />} />
        <Route path="accessibility" element={<AccessibilitySettingsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/trainee" replace />} />
      </Routes>
    </DashboardLayout>
  );
}

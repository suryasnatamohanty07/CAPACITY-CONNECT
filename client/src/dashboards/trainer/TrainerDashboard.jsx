import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  Accessibility,
  BadgeCheck,
  Bell,
  BookOpen,
  Calendar,
  ClipboardCheck,
  LayoutDashboard,
  Library,
  MessageSquare,
  Settings,
  ShoppingBag,
  User,
  Users,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import TrainerOverview from './TrainerOverview';
import TrainerProfilePage from './TrainerProfilePage';
import TrainerCoursesPage from './TrainerCoursesPage';
import TrainerAssessmentsPage from './TrainerAssessmentsPage';
import TrainerPerformancePage from './TrainerPerformancePage';
import TrainerLibraryPage from './TrainerLibraryPage';
import TrainerFeedbackPage from './TrainerFeedbackPage';
import TrainerSessionsPage from './TrainerSessionsPage';
import TrainerDiscussionsPage from './TrainerDiscussionsPage';
import MarketplacePage from '../shared/MarketplacePage';
import StudyGroupsPage from '../shared/StudyGroupsPage';
import SkillVerificationPage from '../shared/SkillVerificationPage';
import AccessibilitySettingsPage from '../../pages/shared/AccessibilitySettingsPage';
import LiveClassroomPage from '../../pages/shared/LiveClassroomPage';
import NotificationsPage from '../../pages/shared/NotificationsPage';
import SettingsPage from '../../pages/shared/SettingsPage';

const NAV_ITEMS = [
  { group: 'Overview', to: '/trainer', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { group: 'Courses', to: '/trainer/courses', label: 'My Courses', icon: BookOpen },
  { group: 'Courses', to: '/trainer/marketplace', label: 'Marketplace', icon: ShoppingBag },
  { group: 'Courses', to: '/trainer/assessments', label: 'Assessments', icon: ClipboardCheck },
  { group: 'Delivery & People', to: '/trainer/sessions', label: 'Training Sessions', icon: Calendar },
  { group: 'Delivery & People', to: '/trainer/performance', label: 'Trainee Management', icon: Users },
  { group: 'Delivery & People', to: '/trainer/skill-verification', label: 'Skill Verification', icon: BadgeCheck },
  { group: 'Delivery & People', to: '/trainer/study-groups', label: 'Study Groups', icon: Users },
  { group: 'Delivery & People', to: '/trainer/discussions', label: 'Discussions', icon: MessageSquare },
  { group: 'Resources', to: '/trainer/library', label: 'Learning Resources', icon: Library },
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
        <Route path="courses" element={<TrainerCoursesPage openCreate={false} />} />
        <Route path="courses/:id/live/:moduleId" element={<LiveClassroomPage role="trainer" />} />
        <Route path="marketplace" element={<MarketplacePage />} />
        <Route path="assessments" element={<TrainerAssessmentsPage kind="assessment" />} />
        <Route path="sessions" element={<TrainerSessionsPage />} />
        <Route path="performance" element={<TrainerPerformancePage />} />
        <Route path="skill-verification" element={<SkillVerificationPage mode="trainer" />} />
        <Route path="study-groups" element={<StudyGroupsPage />} />
        <Route path="discussions" element={<TrainerDiscussionsPage />} />
        <Route path="library" element={<TrainerLibraryPage defaultOpenUpload={false} />} />
        <Route path="feedback" element={<TrainerFeedbackPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<TrainerProfilePage />} />
        <Route path="accessibility" element={<AccessibilitySettingsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/trainer" replace />} />
      </Routes>
    </DashboardLayout>
  );
}

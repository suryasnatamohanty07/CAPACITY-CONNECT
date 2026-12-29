import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  Accessibility,
  AlertTriangle,
  Award,
  BadgeCheck,
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  ClipboardCheck,
  DollarSign,
  Download,
  FileText,
  GraduationCap,
  Grid,
  LayoutDashboard,
  Megaphone,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
  Terminal,
  Trophy,
  UserPlus,
  Users,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import AdminOverview from './AdminOverview';
import AdminUsersPage from './AdminUsersPage';
import AdminProfilesPage from './AdminProfilesPage';
import AdminMonitoringPage from './AdminMonitoringPage';
import AdminCompetencyPage from './AdminCompetencyPage';
import AdminCommunicationsPage from './AdminCommunicationsPage';
import AdminAchievementsPage from './AdminAchievementsPage';
import AdminDropoutPage from './AdminDropoutPage';
import AdminReportsPage from './AdminReportsPage';
import AdminSkillsHeatmapPage from './AdminSkillsHeatmapPage';
import AdminROIPage from './AdminROIPage';
import AdminCommandCentrePage from './AdminCommandCentrePage';
import FindMentorPage from '../shared/FindMentorPage';
import SkillVerificationPage from '../shared/SkillVerificationPage';
import WorkforceScenarioPage from './WorkforceScenarioPage';
import InternalOpportunitiesPage from '../shared/InternalOpportunitiesPage';
import SkillCredentialsPage from '../shared/SkillCredentialsPage';
import AccessibilitySettingsPage from '../../pages/shared/AccessibilitySettingsPage';
import LiveClassroomPage from '../../pages/shared/LiveClassroomPage';
import NotificationsPage from '../../pages/shared/NotificationsPage';
import SettingsPage from '../../pages/shared/SettingsPage';
import TrainerSessionsPage from '../trainer/TrainerSessionsPage';

const NAV_ITEMS = [
  { group: 'Intelligence', to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { group: 'Intelligence', to: '/admin/scenarios', label: 'Scenario Planning', icon: Sliders },
  { group: 'Intelligence', to: '/admin/command-centre', label: 'AI Command Centre', icon: Terminal },
  { group: 'Intelligence', to: '/admin/heatmap', label: 'Skills Heatmap', icon: Grid },
  { group: 'Intelligence', to: '/admin/skill-verification', label: 'Skill Verification', icon: BadgeCheck },
  { group: 'Intelligence', to: '/admin/roi', label: 'Training ROI', icon: DollarSign },
  { group: 'Intelligence', to: '/admin/dropout-risk', label: 'Dropout Risk AI', icon: AlertTriangle },
  { group: 'Operations', to: '/admin/opportunities', label: 'Internal Opportunities', icon: Briefcase },
  { group: 'Operations', to: '/admin/credentials', label: 'Skill Credentials', icon: ShieldCheck },
  { group: 'Operations', to: '/admin/competency', label: 'Trainer Matching', icon: Sparkles },
  { group: 'Operations', to: '/admin/sessions', label: 'Training Sessions', icon: Calendar },
  { group: 'Operations', to: '/admin/mentors', label: 'Mentor Management', icon: UserPlus },
  { group: 'Operations', to: '/admin/reports', label: 'Reports & Export', icon: Download },
  { group: 'Governance', to: '/admin/users', label: 'User Management', icon: Users },
  { group: 'Governance', to: '/admin/trainers', label: 'Trainer Directory', icon: GraduationCap },
  { group: 'Governance', to: '/admin/courses', label: 'Course Management', icon: BookOpen },
  { group: 'Governance', to: '/admin/certifications', label: 'Certifications', icon: Award },
  { group: 'Governance', to: '/admin/assessments', label: 'Assessments', icon: ClipboardCheck },
  { group: 'Governance', to: '/admin/content', label: 'Content Library', icon: FileText },
  { group: 'Comms & Config', to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
  { group: 'Comms & Config', to: '/admin/achievements', label: 'Achievements', icon: Trophy },
  { group: 'Comms & Config', to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { group: 'Comms & Config', to: '/admin/accessibility', label: 'Accessibility', icon: Accessibility },
  { group: 'Comms & Config', to: '/admin/settings', label: 'System Settings', icon: Settings },
];

export default function AdminDashboard() {
  return (
    <DashboardLayout navItems={NAV_ITEMS} roleLabel="Admin">
      <Routes>
        <Route index element={<AdminOverview />} />
        <Route path="scenarios" element={<WorkforceScenarioPage />} />
        <Route path="command-centre" element={<AdminCommandCentrePage />} />
        <Route path="heatmap" element={<AdminSkillsHeatmapPage />} />
        <Route path="skill-verification" element={<SkillVerificationPage mode="admin" />} />
        <Route path="roi" element={<AdminROIPage />} />
        <Route path="dropout-risk" element={<AdminDropoutPage />} />
        <Route path="opportunities" element={<InternalOpportunitiesPage mode="admin" />} />
        <Route path="credentials" element={<SkillCredentialsPage mode="admin" />} />
        <Route path="competency" element={<AdminCompetencyPage />} />
        <Route path="sessions" element={<TrainerSessionsPage />} />
        <Route path="courses/:id/live/:moduleId" element={<LiveClassroomPage role="admin" />} />
        <Route path="mentors" element={<FindMentorPage mode="admin" />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="users" element={<AdminUsersPage mode="all" />} />
        <Route path="trainers" element={<AdminProfilesPage type="trainers" />} />
        <Route path="courses" element={<AdminMonitoringPage section="courses" />} />
        <Route path="enrollments" element={<AdminMonitoringPage section="enrollments" />} />
        <Route path="certifications" element={<AdminMonitoringPage section="certificates" />} />
        <Route path="assessments" element={<AdminMonitoringPage section="assessments" />} />
        <Route path="content" element={<AdminMonitoringPage section="content" />} />
        <Route path="analytics" element={<AdminOverview analyticsOnly />} />
        <Route path="announcements" element={<AdminCommunicationsPage />} />
        <Route path="achievements" element={<AdminAchievementsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="accessibility" element={<AccessibilitySettingsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </DashboardLayout>
  );
}

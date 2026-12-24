import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  Accessibility,
  AlertTriangle,
  Award,
  BadgeCheck,
  BarChart3,
  Bell,
  BookOpen,
  BrainCircuit,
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
  Network,
  Settings,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Sparkles,
  Terminal,
  TrendingUp,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Workflow,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import AdminOverview from './AdminOverview';
import AdminUsersPage from './AdminUsersPage';
import AdminProfilesPage from './AdminProfilesPage';
import AdminMonitoringPage from './AdminMonitoringPage';
import AdminCompetencyPage from './AdminCompetencyPage';
import AdminCommunicationsPage from './AdminCommunicationsPage';
import AdminAchievementsPage from './AdminAchievementsPage';
import AdminDemandPage from './AdminDemandPage';
import AdminEffectivenessPage from './AdminEffectivenessPage';
import AdminDropoutPage from './AdminDropoutPage';
import AdminSchedulingPage from './AdminSchedulingPage';
import AdminReportsPage from './AdminReportsPage';
import AdminSkillsHeatmapPage from './AdminSkillsHeatmapPage';
import AdminROIPage from './AdminROIPage';
import AdminCommandCentrePage from './AdminCommandCentrePage';
import FindMentorPage from '../shared/FindMentorPage';
import MarketplacePage from '../shared/MarketplacePage';
import SkillVerificationPage from '../shared/SkillVerificationPage';
import KnowledgeGraphPage from '../shared/KnowledgeGraphPage';
import WorkforceTwinPage from './WorkforceTwinPage';
import WorkforceScenarioPage from './WorkforceScenarioPage';
import GovernanceSecurityPage from './GovernanceSecurityPage';
import AIAgentHubPage from '../shared/AIAgentHubPage';
import InternalOpportunitiesPage from '../shared/InternalOpportunitiesPage';
import SkillCredentialsPage from '../shared/SkillCredentialsPage';
import ComplianceCentrePage from '../shared/ComplianceCentrePage';
import Feedback360Page from '../shared/Feedback360Page';
import AccessibilitySettingsPage from '../../pages/shared/AccessibilitySettingsPage';
import NotificationsPage from '../../pages/shared/NotificationsPage';
import SettingsPage from '../../pages/shared/SettingsPage';

const NAV_ITEMS = [
  { group: 'Intelligence', to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { group: 'Intelligence', to: '/admin/workforce-twin', label: 'Workforce Twin', icon: BrainCircuit },
  { group: 'Intelligence', to: '/admin/agent-hub', label: 'AI Agent Hub', icon: Workflow },
  { group: 'Intelligence', to: '/admin/scenarios', label: 'Scenario Planning', icon: Sliders },
  { group: 'Intelligence', to: '/admin/command-centre', label: 'AI Command Centre', icon: Terminal },
  { group: 'Intelligence', to: '/admin/heatmap', label: 'Skills Heatmap', icon: Grid },
  { group: 'Intelligence', to: '/admin/knowledge-graph', label: 'Knowledge Graph', icon: Network },
  { group: 'Intelligence', to: '/admin/skill-verification', label: 'Skill Verification', icon: BadgeCheck },
  { group: 'Intelligence', to: '/admin/roi', label: 'Training ROI', icon: DollarSign },
  { group: 'Intelligence', to: '/admin/demand', label: 'Demand Prediction', icon: TrendingUp },
  { group: 'Intelligence', to: '/admin/effectiveness', label: 'Effectiveness', icon: BarChart3 },
  { group: 'Intelligence', to: '/admin/dropout-risk', label: 'Dropout Risk AI', icon: AlertTriangle },
  { group: 'Operations', to: '/admin/opportunities', label: 'Internal Opportunities', icon: Briefcase },
  { group: 'Operations', to: '/admin/credentials', label: 'Skill Credentials', icon: ShieldCheck },
  { group: 'Operations', to: '/admin/feedback-360', label: '360 Feedback Analytics', icon: Users },
  { group: 'Operations', to: '/admin/competency', label: 'Trainer Matching', icon: Sparkles },
  { group: 'Operations', to: '/admin/marketplace', label: 'Training Marketplace', icon: ShoppingBag },
  { group: 'Operations', to: '/admin/mentors', label: 'Mentor Management', icon: UserPlus },
  { group: 'Operations', to: '/admin/scheduling', label: 'Smart Scheduling', icon: Calendar },
  { group: 'Operations', to: '/admin/reports', label: 'Reports & Export', icon: Download },
  { group: 'Governance', to: '/admin/compliance', label: 'Compliance Centre', icon: ShieldCheck },
  { group: 'Governance', to: '/admin/governance', label: 'Governance & Security', icon: Shield },
  { group: 'Governance', to: '/admin/users', label: 'User Management', icon: Users },
  { group: 'Governance', to: '/admin/roles', label: 'Role Management', icon: Shield },
  { group: 'Governance', to: '/admin/trainees', label: 'Trainee Directory', icon: UserCheck },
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
        <Route path="command-centre" element={<AdminCommandCentrePage />} />
        <Route path="heatmap" element={<AdminSkillsHeatmapPage />} />
        <Route path="knowledge-graph" element={<KnowledgeGraphPage />} />
        <Route path="workforce-twin" element={<WorkforceTwinPage />} />
        <Route path="agent-hub" element={<AIAgentHubPage role="admin" />} />
        <Route path="scenarios" element={<WorkforceScenarioPage />} />
        <Route path="opportunities" element={<InternalOpportunitiesPage mode="admin" />} />
        <Route path="credentials" element={<SkillCredentialsPage mode="admin" />} />
        <Route path="compliance" element={<ComplianceCentrePage mode="admin" />} />
        <Route path="governance" element={<GovernanceSecurityPage />} />
        <Route path="feedback-360" element={<Feedback360Page />} />
        <Route path="accessibility" element={<AccessibilitySettingsPage />} />
        <Route path="skill-verification" element={<SkillVerificationPage mode="admin" />} />
        <Route path="roi" element={<AdminROIPage />} />
        <Route path="demand" element={<AdminDemandPage />} />
        <Route path="effectiveness" element={<AdminEffectivenessPage />} />
        <Route path="dropout-risk" element={<AdminDropoutPage />} />
        <Route path="mentors" element={<FindMentorPage mode="admin" />} />
        <Route path="marketplace" element={<MarketplacePage />} />
        <Route path="scheduling" element={<AdminSchedulingPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
        <Route path="users" element={<AdminUsersPage mode="all" />} />
        <Route path="trainees" element={<AdminProfilesPage type="trainees" />} />
        <Route path="trainers" element={<AdminProfilesPage type="trainers" />} />
        <Route path="roles" element={<AdminUsersPage mode="roles" />} />
        <Route path="courses" element={<AdminMonitoringPage section="courses" />} />
        <Route path="enrollments" element={<AdminMonitoringPage section="enrollments" />} />
        <Route path="certifications" element={<AdminMonitoringPage section="certificates" />} />
        <Route path="assessments" element={<AdminMonitoringPage section="assessments" />} />
        <Route path="competency" element={<AdminCompetencyPage />} />
        <Route path="analytics" element={<AdminOverview analyticsOnly />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="announcements" element={<AdminCommunicationsPage />} />
        <Route path="achievements" element={<AdminAchievementsPage />} />
        <Route path="content" element={<AdminMonitoringPage section="content" />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </DashboardLayout>
  );
}

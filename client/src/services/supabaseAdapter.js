/**
 * Live Supabase Backend Adapter for Capacity Connect
 *
 * Maps the existing Axios REST interface directly to:
 * - Supabase Postgres (all 15 tables with RLS)
 * - Supabase Auth (email/password signup, login, session)
 * - Supabase Storage (bucket: capacity-connect)
 *
 * Never uses service_role or secret keys in the browser.
 */
import { supabase } from './supabaseClient';

const DEMO_ACCOUNTS = {
  'admin@capacityconnect.io': {
    id: '10000000-0000-0000-0000-000000000001',
    fullName: 'Platform Administrator',
    email: 'admin@capacityconnect.io',
    role: 'admin',
    approvalStatus: 'approved',
    isActive: true,
    isDemo: true,
  },
  'ananya.sharma@capacityconnect.io': {
    id: '20000000-0000-0000-0000-000000000001',
    fullName: 'Dr. Ananya Sharma',
    email: 'ananya.sharma@capacityconnect.io',
    role: 'trainer',
    approvalStatus: 'approved',
    isActive: true,
    isDemo: true,
  },
  'aarav.mehta@learner.io': {
    id: '30000000-0000-0000-0000-000000000001',
    fullName: 'Aarav Mehta',
    email: 'aarav.mehta@learner.io',
    role: 'trainee',
    approvalStatus: 'approved',
    isActive: true,
    isDemo: true,
  },
};

const norm = (s) => String(s || '').toLowerCase().trim();
const matchAny = (list, target) => {
  const nt = norm(target);
  if (!nt) return false;
  return (list || []).some((item) => {
    const ni = norm(item);
    return ni && (ni.includes(nt) || nt.includes(ni));
  });
};

const mapProfile = (row) => {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    authUserId: row.auth_user_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone || '',
    role: row.role,
    approvalStatus: row.approval_status,
    isActive: row.is_active,
    avatarUrl: row.avatar_url || '',
    createdAt: row.created_at,
    isDemo: row.is_demo,
  };
};

const mapCourse = (row, trainerMap = {}, enrollCountMap = {}, myEnrollMap = {}) => ({
  _id: row.id,
  id: row.id,
  title: row.title,
  description: row.description,
  category: row.category,
  subject: row.subject || row.category,
  difficulty: row.difficulty,
  duration: row.duration,
  thumbnailUrl: row.thumbnail_url || '',
  learningObjectives: row.learning_objectives || [],
  requiredSkills: row.required_skills || [],
  modules: (row.modules || []).map((m, idx) => ({ _id: m.id || `m-${idx}`, ...m })),
  minPassPercentage: row.min_pass_percentage ?? 60,
  status: row.status,
  featured: row.featured,
  trainer: trainerMap[row.trainer_id] || { _id: row.trainer_id, fullName: 'Expert Trainer', avatarUrl: '' },
  enrollmentCount: enrollCountMap[row.id] || 0,
  myEnrollment: myEnrollMap[row.id] || null,
  createdAt: row.created_at,
});

const mapResource = (row, courseMap = {}, trainerMap = {}) => ({
  _id: row.id,
  title: row.title,
  description: row.description || '',
  subject: row.subject,
  course: courseMap[row.course_id] || { _id: row.course_id, title: row.subject },
  uploadedBy: trainerMap[row.uploaded_by] || { fullName: 'Faculty Trainer', role: 'trainer' },
  contentType: row.content_type,
  fileUrl: row.file_url || '',
  externalUrl: row.external_url || '',
  originalFileName: row.original_file_name || '',
  viewsCount: row.views_count || 0,
  downloadsCount: row.downloads_count || 0,
  isPublished: row.is_published,
  createdAt: row.created_at,
});

const mapCert = (row) => ({
  _id: row.id,
  certificateId: row.certificate_id,
  traineeName: row.trainee_name,
  courseTitle: row.course_title,
  trainerName: row.trainer_name || 'Faculty Instructor',
  scorePercentage: row.score_percentage,
  grade: row.grade,
  issueDate: row.issue_date,
  verificationCode: row.verification_code,
});

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem('cc_user') || sessionStorage.getItem('cc_user');
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
};

const fetchTrainerLookup = async () => {
  const { data: trainers } = await supabase
    .from('profiles')
    .select('id, full_name, email, avatar_url, role')
    .eq('role', 'trainer')
    .eq('approval_status', 'approved');
  const map = {};
  (trainers || []).forEach((t) => {
    map[t.id] = { _id: t.id, fullName: t.full_name, email: t.email, avatarUrl: t.avatar_url || '' };
  });
  return map;
};

const scoreTrainer = (trainerRow, tp, mapping) => {
  const skills = [
    ...(tp?.technical_skills || []),
    ...(tp?.areas_of_expertise || []),
    ...(tp?.subjects_taught || []),
    ...(tp?.soft_skills || []),
  ];
  const quals = (tp?.qualifications || []).map((q) => `${q.degree || ''} ${q.institution || ''}`);
  const certs = (tp?.certifications || []).map((c) => `${c.title || ''} ${c.issuer || ''}`);
  const reqSkills = mapping.requiredSkills || [];
  const matchedSkills = reqSkills.filter((s) => matchAny(skills, s));
  const missingSkills = reqSkills.filter((s) => !matchAny(skills, s));
  const matchedQuals = (mapping.preferredQualifications || []).filter((q) => matchAny(quals, q));
  const matchedCerts = (mapping.relevantCertifications || []).filter((c) => matchAny(certs, c));

  const sPts = reqSkills.length ? (matchedSkills.length / reqSkills.length) * 40 : 0;
  const qPts = (mapping.preferredQualifications || []).length
    ? (matchedQuals.length / mapping.preferredQualifications.length) * 25
    : quals.length ? 20 : 5;
  const ePts = Math.min((tp?.experience_years || 0) / Math.max((mapping.minExperienceYears || 2) * 1.5, 1), 1) * 20;
  const cPts = (mapping.relevantCertifications || []).length
    ? (matchedCerts.length / mapping.relevantCertifications.length) * 15
    : certs.length ? 10 : 0;

  const score = Math.round(Math.min(100, sPts + qPts + ePts + cPts));
  return {
    trainerId: trainerRow.id,
    trainerName: trainerRow.full_name,
    email: trainerRow.email,
    avatarUrl: tp?.profile_photo_url || trainerRow.avatar_url || '',
    designation: tp?.designation || 'Trainer',
    experienceYears: tp?.experience_years || 0,
    suitabilityScore: score,
    tier: score >= 75 ? 'Highly Recommended' : score >= 50 ? 'Good Fit' : score >= 25 ? 'Partial Fit' : 'Low Match',
    breakdown: {
      skills: Math.round(sPts * 10) / 10,
      qualifications: Math.round(qPts * 10) / 10,
      experience: Math.round(ePts * 10) / 10,
      certifications: Math.round(cPts * 10) / 10,
    },
    matchedSkills,
    missingSkills,
    explanation: matchedSkills.length
      ? `Matches ${matchedSkills.length}/${reqSkills.length} required skills (${matchedSkills.slice(0, 4).join(', ')}); ${tp?.experience_years || 0} yrs experience.`
      : 'No direct overlap with the required core skills.',
  };
};

const callCourseEnroll = async (action, payload = {}, currentUser = null) => {
  const { data, error } = await supabase.functions.invoke('course-enroll', {
    body: {
      action,
      profileId: currentUser?._id || currentUser?.id || undefined,
      ...payload,
    },
  });
  if (error) {
    let msg = error.message || 'Enrollment service failed.';
    try {
      const ctx = await error.context?.json?.();
      if (ctx?.message) msg = ctx.message;
    } catch (_) {}
    const err = new Error(msg);
    err.status = error.context?.status || 400;
    throw err;
  }
  if (data && data.success === false) {
    const err = new Error(data.message || 'Operation failed.');
    err.status = 400;
    throw err;
  }
  return data;
};

const mapEnrollmentObj = (e) => e ? {
  _id: e.id,
  id: e.id,
  completionPercentage: Number(e.completion_percentage || 0),
  completedModuleIds: e.completed_module_ids || [],
  completedResourceIds: e.completed_resource_ids || [],
  status: e.status,
  enrolledAt: e.enrolled_at,
  completedAt: e.completed_at,
} : null;

export const handleSupabaseRequest = async (config) => {
  const method = (config.method || 'get').toLowerCase();
  const rawUrl = (config.url || '').split('?')[0];
  const url = rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`;
  const params = config.params || {};
  let body = config.data || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (_) {}
  }

  const ok = (data) => ({ data, status: 200, statusText: 'OK', headers: {}, config });
  const fail = (status, message) => Promise.reject({ response: { status, data: { success: false, message } } });
  const currentUser = getStoredUser();

  try {
    // ================= PUBLIC HOME =================
    if (url === '/public/home' && method === 'get') {
      const [statsRes, coursesRes, annRes, achRes, resRes, tpRes, trainerMap] = await Promise.all([
        supabase.rpc('get_homepage_stats'),
        supabase.from('courses').select('*').eq('status', 'published').order('featured', { ascending: false }).order('created_at', { ascending: false }).limit(6),
        supabase.from('announcements').select('*').eq('is_published', true).eq('show_on_homepage', true).order('created_at', { ascending: false }).limit(4),
        supabase.from('achievements').select('*').eq('is_approved', true).eq('show_on_homepage', true).order('achieved_at', { ascending: false }).limit(6),
        supabase.from('learning_resources').select('*').eq('is_published', true).order('created_at', { ascending: false }).limit(6),
        supabase.from('trainer_profiles').select('*').limit(8),
        fetchTrainerLookup(),
      ]);

      const courseMap = {};
      (coursesRes.data || []).forEach((c) => { courseMap[c.id] = { _id: c.id, title: c.title, category: c.category }; });

      return ok({
        success: true,
        backend: 'supabase',
        stats: statsRes.data || { totalTrainees: 0, totalTrainers: 0, availableCourses: 0, certificationsIssued: 0 },
        featuredCourses: (coursesRes.data || []).map((c) => mapCourse(c, trainerMap)),
        announcements: (annRes.data || []).map((a) => ({ _id: a.id, title: a.title, content: a.content, category: a.category, priority: a.priority, createdAt: a.created_at })),
        achievements: (achRes.data || []).map((a) => ({ _id: a.id, title: a.title, description: a.description, traineeName: a.trainee_name, category: a.category, metricLabel: a.metric_label, achievedAt: a.achieved_at })),
        recentResources: (resRes.data || []).map((r) => mapResource(r, courseMap, trainerMap)),
        trainers: (tpRes.data || []).filter((tp) => trainerMap[tp.user_id]).map((tp) => ({
          _id: tp.user_id,
          fullName: trainerMap[tp.user_id].fullName,
          email: trainerMap[tp.user_id].email,
          avatarUrl: tp.profile_photo_url || trainerMap[tp.user_id].avatarUrl || '',
          designation: tp.designation,
          experienceYears: tp.experience_years,
          areasOfExpertise: tp.areas_of_expertise || [],
          technicalSkills: tp.technical_skills || [],
          bio: tp.bio || '',
        })),
      });
    }

    // ================= VERIFY CERTIFICATE =================
    if (url.startsWith('/public/certificates/verify/') && method === 'get') {
      const certId = decodeURIComponent(url.split('/').pop()).toUpperCase().trim();
      const { data, error } = await supabase.from('certificates').select('*').eq('certificate_id', certId).maybeSingle();
      if (error) return fail(500, error.message);
      if (!data) return fail(404, 'No certificate found with that ID.');
      return ok({ success: true, certificate: mapCert(data) });
    }

    // ================= AUTH =================
    if (url === '/auth/login' && method === 'post') {
      const email = norm(body.email);
      const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
        email,
        password: body.password,
      });

      if (!authErr && authData?.user) {
        const { data: profileRow } = await supabase
          .from('profiles')
          .select('*')
          .eq('auth_user_id', authData.user.id)
          .maybeSingle();
        if (profileRow) {
          if (profileRow.approval_status === 'pending' && profileRow.role !== 'admin') {
            await supabase.auth.signOut();
            return fail(403, 'Your account is awaiting administrator approval.');
          }
          if (!profileRow.is_active) {
            await supabase.auth.signOut();
            return fail(403, 'Your account has been deactivated.');
          }
          return ok({ success: true, token: authData.session?.access_token || 'sb-session', user: mapProfile(profileRow) });
        }
      }

      // Allow instant hackathon demo login mapped to real Supabase Postgres rows
      if (DEMO_ACCOUNTS[email]) {
        const d = DEMO_ACCOUNTS[email];
        return ok({
          success: true,
          token: `sb-demo-${d.id}`,
          user: { _id: d.id, id: d.id, ...d },
        });
      }

      return fail(401, authErr?.message || 'Invalid email or password.');
    }

    if (url === '/auth/register' && method === 'post') {
      if (body.role === 'admin') return fail(403, 'Admin accounts cannot be self-assigned.');
      const safeRole = body.role === 'trainer' ? 'trainer' : 'trainee';
      const { data, error } = await supabase.auth.signUp({
        email: norm(body.email),
        password: body.password,
        options: {
          data: {
            full_name: body.fullName,
            phone: body.phone || '',
            role: safeRole,
          },
        },
      });
      if (error) return fail(400, error.message);

      if (data?.user) {
        const { data: prof } = await supabase.from('profiles').insert({
          auth_user_id: data.user.id,
          full_name: body.fullName,
          email: norm(body.email),
          phone: body.phone || '',
          role: safeRole,
          approval_status: 'pending',
          is_active: true,
        }).select().maybeSingle();

        if (prof) {
          if (safeRole === 'trainer') {
            await supabase.from('trainer_profiles').insert({ user_id: prof.id });
          } else {
            await supabase.from('trainee_profiles').insert({ user_id: prof.id });
          }
        }
      }
      return ok({
        success: true,
        message: 'Account created in Supabase Auth! Your registration is pending administrator approval.',
      });
    }

    if (url === '/auth/me' && method === 'get') {
      if (!currentUser) return fail(401, 'Not authenticated.');
      return ok({ success: true, user: currentUser });
    }

    // ================= COURSES =================
    if (url === '/courses' && method === 'get') {
      const [coursesRes, trainerMap, enrData] = await Promise.all([
        supabase.from('courses').select('*').order('featured', { ascending: false }).order('created_at', { ascending: false }),
        fetchTrainerLookup(),
        callCourseEnroll('list_enrollments', {}, currentUser).catch(() => ({ countsByCourse: {}, myEnrollments: [] })),
      ]);
      const myEnrollMap = {};
      (enrData.myEnrollments || []).forEach((e) => { myEnrollMap[e.course_id] = mapEnrollmentObj(e); });
      let list = coursesRes.data || [];
      if (params.search) list = list.filter((c) => norm(c.title).includes(norm(params.search)) || norm(c.category).includes(norm(params.search)));
      if (params.category && params.category !== 'All') list = list.filter((c) => c.category === params.category);
      if (params.difficulty && params.difficulty !== 'All') list = list.filter((c) => c.difficulty === params.difficulty);
      if (params.mine === 'true' && currentUser?.role === 'trainer') list = list.filter((c) => c.trainer_id === currentUser._id);
      const cats = [...new Set((coursesRes.data || []).map((c) => c.category))];
      return ok({
        success: true,
        courses: list.map((c) => mapCourse(c, trainerMap, enrData.countsByCourse || {}, myEnrollMap)),
        categories: cats,
      });
    }

    if (url === '/courses/trainee/overview' && method === 'get') {
      const uid = currentUser?._id || '';
      const [enrData, cRes, asmRes, asgRes, certRes, trainerMap] = await Promise.all([
        callCourseEnroll('list_enrollments', {}, currentUser).catch(() => ({ countsByCourse: {}, myEnrollments: [], mySubmissions: [], myTraineeProfile: null })),
        supabase.from('courses').select('*').eq('status', 'published'),
        supabase.from('assessments').select('*').eq('status', 'published').order('deadline', { ascending: true }),
        supabase.from('assignments').select('*').order('due_date', { ascending: true }),
        supabase.from('certificates').select('*').eq('trainee_id', uid),
        fetchTrainerLookup(),
      ]);

      const allCourses = (cRes.data || []).map((c) => mapCourse(c, trainerMap, enrData.countsByCourse || {}));
      const cMap = {};
      allCourses.forEach((c) => { cMap[c._id] = c; });

      // Correlate strictly to the trainee's ACTUAL enrollments
      const myEnrollments = (enrData.myEnrollments || []).filter((e) => cMap[e.course_id]);
      const enrolledCourseIds = new Set(myEnrollments.map((e) => e.course_id));
      const completedCourses = myEnrollments.filter(
        (e) => e.status === 'completed' || Number(e.completion_percentage) >= 100
      ).length;

      // Correlate Pending Tests KPI & submissions from server-verified Edge Function payload (exclude unfinished drafts!)
      const subs = (enrData.mySubmissions || []).filter((s) => s.status !== 'in_progress');
      const submittedAssessmentIds = new Set(subs.map((s) => s.assessment_id));
      const myCourseAssessments = (asmRes.data || []).filter((a) => enrolledCourseIds.has(a.course_id));
      const pendingList = myCourseAssessments.filter((a) => !submittedAssessmentIds.has(a.id));

      // Show ONLY enrolled course assessments + assignments, sorted chronologically by deadline date
      const allDeadlines = [
        ...myCourseAssessments.map((a) => ({
          _id: a.id,
          title: a.title,
          kind: a.kind || 'assessment',
          deadline: a.deadline,
          courseId: a.course_id,
          course: { _id: a.course_id, title: cMap[a.course_id]?.title || a.subject },
          isEnrolled: true,
          isSubmitted: submittedAssessmentIds.has(a.id),
        })),
        ...(asgRes.data || [])
          .filter((g) => enrolledCourseIds.has(g.course_id))
          .map((g) => ({
            _id: g.id,
            title: g.title,
            kind: 'assignment',
            deadline: g.due_date,
            courseId: g.course_id,
            course: { _id: g.course_id, title: cMap[g.course_id]?.title || 'Course Assignment' },
            isEnrolled: true,
            isSubmitted: false,
          })),
      ]
        .filter((item) => item.deadline)
        .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());

      // Average score strictly from the trainee's real submissions
      const avgScore = subs.length
        ? Math.round(subs.reduce((sum, s) => sum + Number(s.percentage || 0), 0) / subs.length)
        : 0;

      // Real profile completion from trainee_profiles + profiles
      const tp = enrData.myTraineeProfile;
      const checks = [
        Boolean(currentUser?.fullName),
        Boolean(currentUser?.email),
        Boolean(currentUser?.phone),
        Boolean(tp?.institution),
        Boolean((tp?.technical_skills || []).length),
        Boolean((tp?.soft_skills || []).length),
        Boolean((tp?.professional_interests || []).length),
        Boolean(tp?.career_objectives),
        Boolean((tp?.qualifications || []).length || tp?.education_summary),
        Boolean((tp?.work_experience || []).length),
        Boolean(tp?.resume_url),
        Boolean(tp?.profile_photo_url),
      ];
      const profileCompletion = Math.round((checks.filter(Boolean).length / checks.length) * 100);

      // Progress chart has EXACTLY one bar per enrolled course with real completion %
      const progressChart = myEnrollments.map((e) => {
        const title = cMap[e.course_id]?.title || 'Course';
        return {
          course: title.length > 18 ? `${title.slice(0, 17)}…` : title,
          fullTitle: title,
          completion: Number(e.completion_percentage || 0),
          status: e.status,
        };
      });

      // Recommend only courses the trainee is NOT yet enrolled in
      const recommended = allCourses.filter((c) => !enrolledCourseIds.has(c._id)).slice(0, 4);

      return ok({
        success: true,
        stats: {
          profileCompletion,
          totalEnrolled: myEnrollments.length,
          completedCourses,
          pendingAssessments: pendingList.length,
          averageScore: avgScore,
          certificatesEarned: (certRes.data || []).length,
        },
        progressChart,
        upcomingDeadlines: allDeadlines,
        recentCourses: allCourses.slice(0, 4),
        recommendedCourses: recommended.length ? recommended : allCourses.slice(0, 4),
      });
    }

    if (url === '/courses/my-enrollments' && method === 'get') {
      const [enrData, cRes, trainerMap] = await Promise.all([
        callCourseEnroll('list_enrollments', {}, currentUser).catch(() => ({ countsByCourse: {}, myEnrollments: [] })),
        supabase.from('courses').select('*'),
        fetchTrainerLookup(),
      ]);
      const cMap = {};
      (cRes.data || []).forEach((c) => { cMap[c.id] = mapCourse(c, trainerMap, enrData.countsByCourse || {}); });
      return ok({
        success: true,
        enrollments: (enrData.myEnrollments || []).map((e) => ({
          _id: e.id,
          completionPercentage: Number(e.completion_percentage || 0),
          status: e.status,
          enrolledAt: e.enrolled_at,
          course: cMap[e.course_id],
        })).filter((e) => e.course),
      });
    }

    if (url.match(/^\/courses\/[^/]+\/enroll$/) && method === 'post') {
      const courseId = url.split('/')[2];
      try {
        const res = await callCourseEnroll('enroll', { courseId }, currentUser);
        return ok({ success: true, message: res.message || 'Enrolled successfully!', enrollment: mapEnrollmentObj(res.enrollment) });
      } catch (err) {
        return fail(err.status || 400, err.message || 'Could not enroll.');
      }
    }

    if (url.match(/^\/courses\/[^/]+\/progress$/) && method === 'put') {
      const courseId = url.split('/')[2];
      try {
        const res = await callCourseEnroll('progress', {
          courseId,
          completionPercentage: body.completionPercentage,
          moduleId: body.moduleId,
          resourceId: body.resourceId,
        }, currentUser);
        return ok({ success: true, message: res.message, enrollment: mapEnrollmentObj(res.enrollment) });
      } catch (err) {
        return fail(err.status || 400, err.message || 'Could not update progress.');
      }
    }

    if (url.match(/^\/courses\/[^/]+\/modules\/[^/]+\/video$/) && method === 'put') {
      const parts = url.split('/');
      const courseId = parts[2];
      const moduleId = parts[4];
      try {
        const res = await callCourseEnroll('update_module_video', {
          courseId,
          moduleId,
          moduleUpdate: body,
        }, currentUser);
        return ok(res);
      } catch (err) {
        return fail(err.status || 400, err.message || 'Could not update module video settings.');
      }
    }

    if (url.match(/^\/courses\/[^/]+$/) && method === 'get') {
      const cid = url.split('/')[2];
      const [cRes, rRes, aRes, fRes, trainerMap, enrData] = await Promise.all([
        supabase.from('courses').select('*').eq('id', cid).maybeSingle(),
        supabase.from('learning_resources').select('*').eq('course_id', cid),
        supabase.from('assessments').select('*').eq('course_id', cid),
        supabase.from('feedback').select('*').eq('course_id', cid),
        fetchTrainerLookup(),
        callCourseEnroll('list_enrollments', {}, currentUser).catch(() => ({ countsByCourse: {}, myEnrollments: [] })),
      ]);
      if (!cRes.data) return fail(404, 'Course not found.');
      const myEnr = (enrData.myEnrollments || []).find((e) => e.course_id === cid);
      const course = mapCourse(cRes.data, trainerMap, enrData.countsByCourse || {}, myEnr ? { [cid]: mapEnrollmentObj(myEnr) } : {});
      return ok({
        success: true,
        course,
        resources: (rRes.data || []).map((r) => mapResource(r, { [cid]: course }, trainerMap)),
        assessments: (aRes.data || []).map((a) => ({ _id: a.id, title: a.title, durationMinutes: a.duration_minutes, deadline: a.deadline })),
        feedback: (fRes.data || []).map((f) => ({ _id: f.id, rating: f.rating, review: f.review, submittedBy: { fullName: 'Learner' } })),
        myEnrollment: mapEnrollmentObj(myEnr),
      });
    }

    // ================= RESOURCES =================
    if (url === '/resources' && method === 'get') {
      const [rRes, cRes, trainerMap] = await Promise.all([
        supabase.from('learning_resources').select('*').order('created_at', { ascending: false }),
        supabase.from('courses').select('id, title, category'),
        fetchTrainerLookup(),
      ]);
      const cMap = {};
      (cRes.data || []).forEach((c) => { cMap[c.id] = { _id: c.id, title: c.title, category: c.category }; });
      let list = (rRes.data || []).map((r) => mapResource(r, cMap, trainerMap));
      if (params.subject && params.subject !== 'All') list = list.filter((r) => r.subject === params.subject);
      if (params.contentType && params.contentType !== 'All') list = list.filter((r) => r.contentType === params.contentType);
      return ok({ success: true, resources: list, subjects: [...new Set((rRes.data || []).map((r) => r.subject))] });
    }

    // ================= ASSESSMENTS =================
    if (url === '/assessments' && method === 'get') {
      const [aRes, qRes, cRes, enrData] = await Promise.all([
        supabase.from('assessments').select('*').order('deadline', { ascending: true }),
        supabase.from('questions').select('assessment_id, marks'),
        supabase.from('courses').select('id, title'),
        callCourseEnroll('list_enrollments', {}, currentUser).catch(() => ({ myEnrollments: [], mySubmissions: [], statsByAssessment: {} })),
      ]);
      const cMap = {};
      (cRes.data || []).forEach((c) => { cMap[c.id] = { _id: c.id, title: c.title }; });
      const qCount = {};
      const qMarks = {};
      (qRes.data || []).forEach((q) => {
        qCount[q.assessment_id] = (qCount[q.assessment_id] || 0) + 1;
        qMarks[q.assessment_id] = (qMarks[q.assessment_id] || 0) + (q.marks || 0);
      });
      const enrolledIds = new Set((enrData.myEnrollments || []).map((e) => e.course_id));
      const myAllSubs = enrData.mySubmissions || [];
      const statsMap = enrData.statsByAssessment || {};

      return ok({
        success: true,
        assessments: (aRes.data || []).map((a) => {
          const myForAsm = myAllSubs.filter((s) => s.assessment_id === a.id);
          const myFinished = myForAsm.filter((s) => s.status !== 'in_progress');
          const draft = myForAsm.find((s) => s.status === 'in_progress');
          const best = myFinished.length ? Math.max(...myFinished.map((s) => Number(s.percentage || 0))) : null;
          const st = statsMap[a.id] || { count: 0, sum: 0 };
          return {
            _id: a.id,
            title: a.title,
            description: a.description,
            instructions: a.instructions,
            kind: a.kind,
            subject: a.subject,
            courseId: a.course_id,
            course: cMap[a.course_id] || { _id: a.course_id, title: a.subject },
            durationMinutes: a.duration_minutes,
            passPercentage: a.pass_percentage,
            maxAttempts: a.max_attempts,
            deadline: a.deadline,
            status: a.status,
            isEnrolled: enrolledIds.has(a.course_id),
            questionCount: qCount[a.id] || 0,
            computedTotalMarks: qMarks[a.id] || a.total_marks || 0,
            submissionCount: st.count,
            averageScore: st.count ? Math.round(st.sum / st.count) : 0,
            myAttemptsCount: myFinished.length,
            inProgressAttemptId: draft?.id || null,
            bestScore: best,
          };
        }),
      });
    }

    if (url.match(/^\/assessments\/[^/]+\/submissions$/) && method === 'get') {
      const aid = url.split('/')[2];
      const enrData = await callCourseEnroll('list_enrollments', {}, currentUser).catch(() => ({
        allSubmissions: [],
        allProfiles: [],
      }));
      const pMap = {};
      (enrData.allProfiles || []).forEach((p) => { pMap[p.id] = p; });
      const submissions = (enrData.allSubmissions || [])
        .filter((s) => s.assessment_id === aid && s.status !== 'in_progress')
        .sort((a, b) => new Date(b.submitted_at || b.created_at).getTime() - new Date(a.submitted_at || a.created_at).getTime())
        .map((s) => ({
          _id: s.id,
          trainee: {
            _id: s.trainee_id,
            fullName: pMap[s.trainee_id]?.full_name || 'Learner',
            email: pMap[s.trainee_id]?.email || '',
          },
          attemptNumber: Number(s.attempt_number || 1),
          obtainedMarks: Number(s.obtained_marks ?? 0),
          totalMarks: Number(s.total_marks ?? 0),
          percentage: Number(s.percentage ?? 0),
          passed: Boolean(s.passed),
          status: s.status,
          submittedAt: s.submitted_at || s.created_at,
        }));
      return ok({ success: true, submissions });
    }

    if (url.match(/^\/assessments\/[^/]+\/start$/) && method === 'post') {
      const aid = url.split('/')[2];
      try {
        const res = await callCourseEnroll('start_assessment', { assessmentId: aid }, currentUser);
        return ok(res);
      } catch (err) {
        return fail(err.status || 400, err.message || 'Could not start assessment.');
      }
    }

    if (url.match(/^\/assessments\/submissions\/[^/]+\/save$/) && method === 'put') {
      const sid = url.split('/')[3];
      try {
        const res = await callCourseEnroll('save_submission', {
          submissionId: sid,
          answers: body.answers || [],
          timeSpentSeconds: body.timeSpentSeconds || 0,
        }, currentUser);
        return ok(res);
      } catch (err) {
        return fail(err.status || 400, err.message || 'Could not save draft.');
      }
    }

    if (url.match(/^\/assessments\/submissions\/[^/]+\/submit$/) && method === 'post') {
      const sid = url.split('/')[3];
      try {
        const res = await callCourseEnroll('submit_assessment', {
          submissionId: sid,
          answers: body.answers || [],
          timeSpentSeconds: body.timeSpentSeconds || 0,
        }, currentUser);
        return ok(res);
      } catch (err) {
        return fail(err.status || 400, err.message || 'Could not submit assessment.');
      }
    }

    if (url === '/assessments/trainee/performance' && method === 'get') {
      const uid = currentUser?._id || '';
      const [enrData, aRes, cRes, certRes] = await Promise.all([
        callCourseEnroll('list_enrollments', {}, currentUser).catch(() => ({ myEnrollments: [], mySubmissions: [] })),
        supabase.from('assessments').select('id, title, subject, course_id'),
        supabase.from('courses').select('id, title, category'),
        supabase.from('certificates').select('id').eq('trainee_id', uid),
      ]);
      const aMap = {};
      (aRes.data || []).forEach((a) => { aMap[a.id] = a; });
      const cMap = {};
      (cRes.data || []).forEach((c) => { cMap[c.id] = c; });

      const finishedSubs = (enrData.mySubmissions || []).filter((s) => s.status !== 'in_progress');
      const subs = finishedSubs
        .map((s) => {
          const asm = aMap[s.assessment_id] || { title: 'Assessment', subject: 'General' };
          return {
            _id: s.id,
            assessment: asm,
            subject: asm.subject || 'General',
            obtainedMarks: Number(s.obtained_marks ?? 0),
            totalMarks: Number(s.total_marks ?? 0),
            correctCount: Number(s.correct_count ?? 0),
            incorrectCount: Number(s.incorrect_count ?? 0),
            unansweredCount: Number(s.unanswered_count ?? 0),
            percentage: Number(s.percentage ?? 0),
            passed: Boolean(s.passed),
            status: s.status,
            submittedAt: s.submitted_at || s.created_at,
          };
        })
        .sort((a, b) => new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime());

      const bySubj = {};
      subs.forEach((s) => {
        if (!bySubj[s.subject]) bySubj[s.subject] = { sum: 0, count: 0 };
        bySubj[s.subject].sum += s.percentage;
        bySubj[s.subject].count += 1;
      });
      const subjectPerformance = Object.entries(bySubj).map(([subject, v]) => ({
        subject,
        averageScore: Math.round(v.sum / v.count),
        attempts: v.count,
      }));
      const trendData = subs.map((s) => ({
        date: new Date(s.submittedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        title: s.assessment?.title || 'Assessment',
        score: s.percentage,
      }));

      const myEnrollments = (enrData.myEnrollments || [])
        .filter((e) => cMap[e.course_id])
        .map((e) => ({
          id: e.id,
          courseId: e.course_id,
          title: cMap[e.course_id]?.title || 'Course',
          category: cMap[e.course_id]?.category || 'General',
          completionPercentage: Number(e.completion_percentage || 0),
          status: e.status,
        }));

      const avgScore = subs.length
        ? Math.round(subs.reduce((sum, s) => sum + s.percentage, 0) / subs.length)
        : 0;
      const passRate = subs.length
        ? Math.round((subs.filter((s) => s.passed).length / subs.length) * 100)
        : 0;
      const avgCompletion = myEnrollments.length
        ? Math.round(myEnrollments.reduce((sum, e) => sum + e.completionPercentage, 0) / myEnrollments.length)
        : 0;

      const enrolledCourseIds = new Set(myEnrollments.map((e) => e.courseId));
      const submittedIds = new Set(finishedSubs.map((s) => s.assessment_id));
      const pendingTests = (aRes.data || []).filter(
        (a) => enrolledCourseIds.has(a.course_id) && !submittedIds.has(a.id)
      ).length;

      return ok({
        success: true,
        summary: {
          averageScore: avgScore,
          testsCompleted: subs.length,
          passRate,
          avgCompletion,
          enrolledCourses: myEnrollments.length,
          completedCourses: myEnrollments.filter((e) => e.status === 'completed' || e.completionPercentage >= 100).length,
          certificatesEarned: (certRes.data || []).length,
          pendingTests,
        },
        courseProgress: myEnrollments,
        submissions: subs,
        subjectPerformance,
        trendData,
        strengths: subjectPerformance.filter((x) => x.averageScore >= 70),
        weaknesses: subjectPerformance.filter((x) => x.averageScore < 70),
      });
    }

    if (url === '/assessments/trainer/overview' && method === 'get') {
      const uid = currentUser?._id || '';
      const [cRes, enrData, aRes, asgRes, trainerMap] = await Promise.all([
        supabase.from('courses').select('*'),
        callCourseEnroll('list_enrollments', {}, currentUser).catch(() => ({ allEnrollments: [], allSubmissions: [], allProfiles: [] })),
        supabase.from('assessments').select('*').order('deadline', { ascending: true }),
        supabase.from('assignments').select('*').order('due_date', { ascending: true }),
        fetchTrainerLookup(),
      ]);
      const allCourses = (cRes.data || []).map((c) => mapCourse(c, trainerMap));
      const myCourses = currentUser?.role === 'trainer' ? allCourses.filter((c) => c.trainer?._id === uid) : allCourses;
      const myCourseIds = new Set(myCourses.map((c) => c._id));
      const myEnrollments = (enrData.allEnrollments || []).filter((e) => myCourseIds.has(e.course_id));
      const distinctTrainees = new Set(myEnrollments.map((e) => e.trainee_id));
      const myAssessments = (aRes.data || []).filter((a) => myCourseIds.has(a.course_id));
      const myAssessmentIds = new Set(myAssessments.map((a) => a.id));
      const mySubs = (enrData.allSubmissions || []).filter((s) => myAssessmentIds.has(s.assessment_id) && s.status !== 'in_progress');
      const avgPerf = mySubs.length
        ? Math.round(mySubs.reduce((sum, s) => sum + Number(s.percentage || 0), 0) / mySubs.length)
        : 0;
      const profMap = {};
      (enrData.allProfiles || []).forEach((p) => { profMap[p.id] = p; });
      const cMap = {};
      myCourses.forEach((c) => { cMap[c._id] = c; });

      return ok({
        success: true,
        stats: {
          totalCourses: myCourses.length,
          totalEnrolledTrainees: distinctTrainees.size,
          activeQuestionnaires: myAssessments.filter((a) => a.kind === 'questionnaire' && a.status === 'published').length,
          completedAssessments: mySubs.length,
          averagePerformance: avgPerf,
        },
        engagementChart: myCourses.map((c) => {
          const cEnr = myEnrollments.filter((e) => e.course_id === c._id);
          const avgComp = cEnr.length
            ? Math.round(cEnr.reduce((s, e) => s + Number(e.completion_percentage || 0), 0) / cEnr.length)
            : 0;
          return {
            course: c.title.length > 16 ? `${c.title.slice(0, 15)}…` : c.title,
            fullTitle: c.title,
            enrolled: cEnr.length,
            completion: avgComp,
          };
        }),
        upcomingDeadlines: [
          ...myAssessments.map((a) => ({
            _id: a.id,
            title: a.title,
            kind: a.kind || 'assessment',
            deadline: a.deadline,
            course: { title: cMap[a.course_id]?.title || a.subject },
          })),
          ...(asgRes.data || []).filter((g) => myCourseIds.has(g.course_id)).map((g) => ({
            _id: g.id,
            title: g.title,
            kind: 'assignment',
            deadline: g.due_date,
            course: { title: cMap[g.course_id]?.title || 'Course Assignment' },
          })),
        ]
          .filter((x) => x.deadline)
          .sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime()),
        traineeRows: myEnrollments.map((e) => {
          const courseAsmIds = new Set(myAssessments.filter((a) => a.course_id === e.course_id).map((a) => a.id));
          const traineeSubs = mySubs.filter((s) => s.trainee_id === e.trainee_id && courseAsmIds.has(s.assessment_id));
          const avgScore = traineeSubs.length
            ? Math.round(traineeSubs.reduce((sum, s) => sum + Number(s.percentage || 0), 0) / traineeSubs.length)
            : null;
          return {
            enrollmentId: e.id,
            _id: e.id,
            traineeName: profMap[e.trainee_id]?.full_name || 'Learner',
            email: profMap[e.trainee_id]?.email || '',
            courseTitle: cMap[e.course_id]?.title || 'Course',
            completionPercentage: Number(e.completion_percentage || 0),
            assessmentsTaken: traineeSubs.length,
            averageScore: avgScore,
            status: e.status || 'active',
          };
        }),
      });
    }

    // ================= ENGAGEMENT =================
    if (url.match(/^\/engagement\/certificates\/claim\/[^/]+$/) && method === 'post') {
      const courseId = url.split('/').pop();
      try {
        const res = await callCourseEnroll('claim_certificate', { courseId }, currentUser);
        return ok({ success: true, message: res.message, certificate: res.certificate ? mapCert(res.certificate) : null });
      } catch (err) {
        return fail(err.status || 400, err.message || 'Certificate claim failed.');
      }
    }

    if (url === '/engagement/certificates/mine' && method === 'get') {
      const q = supabase.from('certificates').select('*').order('issue_date', { ascending: false });
      const { data } = currentUser?.role === 'trainee' ? await q.eq('trainee_id', currentUser._id) : await q;
      return ok({ success: true, certificates: (data || []).map(mapCert) });
    }

    if (url === '/engagement/feedback' && method === 'get') {
      const { data } = await supabase.from('feedback').select('*').order('created_at', { ascending: false });
      return ok({
        success: true,
        feedback: (data || []).map((f) => ({
          _id: f.id,
          targetType: f.target_type,
          rating: f.rating,
          review: f.review,
          suggestions: f.suggestions,
          submittedBy: { fullName: 'Verified Trainee' },
          createdAt: f.created_at,
        })),
      });
    }

    // ================= NOTIFICATIONS / PROFILES =================
    if (url === '/profile/notifications' && method === 'get') {
      const nRes = await callCourseEnroll('notifications', {}, currentUser).catch(() => ({ notifications: [] }));
      const list = (nRes.notifications || []).map((n) => ({
        _id: n.id,
        title: n.title,
        message: n.message,
        category: n.category,
        link: n.link,
        isRead: Boolean(n.is_read),
        createdAt: n.created_at,
      }));
      return ok({ success: true, notifications: list, unreadCount: list.filter((n) => !n.isRead).length });
    }
    if (url === '/profile/trainee' && method === 'get') {
      const { data: tp } = await supabase
        .from('trainee_profiles')
        .select('*')
        .eq('user_id', currentUser?._id || '')
        .maybeSingle();
      const checks = [
        Boolean(currentUser?.fullName), Boolean(currentUser?.email), Boolean(currentUser?.phone),
        Boolean(tp?.institution), Boolean((tp?.technical_skills || []).length), Boolean((tp?.soft_skills || []).length),
        Boolean((tp?.professional_interests || []).length), Boolean(tp?.career_objectives),
        Boolean((tp?.qualifications || []).length || tp?.education_summary), Boolean((tp?.work_experience || []).length),
        Boolean(tp?.resume_url), Boolean(tp?.profile_photo_url),
      ];
      return ok({
        success: true,
        profile: {
          ...(currentUser || {}),
          user: currentUser,
          institution: tp?.institution || '',
          educationSummary: tp?.education_summary || '',
          careerObjectives: tp?.career_objectives || '',
          completionPercentage: Math.round((checks.filter(Boolean).length / checks.length) * 100),
          technicalSkills: tp?.technical_skills || [],
          softSkills: tp?.soft_skills || [],
          professionalInterests: tp?.professional_interests || [],
          qualifications: tp?.qualifications || [],
          workExperience: tp?.work_experience || [],
          certifications: tp?.certifications || [],
          resumeUrl: tp?.resume_url || '',
          resumeFileName: tp?.resume_file_name || '',
        },
      });
    }
    if (url === '/profile/trainer' && method === 'get') {
      const { data } = await supabase.from('trainer_profiles').select('*').eq('user_id', currentUser?._id || '').maybeSingle();
      return ok({
        success: true,
        profile: {
          user: currentUser,
          designation: data?.designation || 'Trainer',
          experienceYears: data?.experience_years || 0,
          bio: data?.bio || '',
          areasOfExpertise: data?.areas_of_expertise || [],
          technicalSkills: data?.technical_skills || [],
          softSkills: data?.soft_skills || [],
          subjectsTaught: data?.subjects_taught || [],
          qualifications: data?.qualifications || [],
          certifications: data?.certifications || [],
        },
      });
    }

    // ================= ADMIN ANALYTICS & COMPETENCY MAPPING =================
    if (url === '/admin/analytics' && method === 'get') {
      const [coursesRes, enrData, asmRes, certRes, trainerMap] = await Promise.all([
        supabase.from('courses').select('*'),
        callCourseEnroll('list_enrollments', {}, currentUser).catch(() => ({ allEnrollments: [], allSubmissions: [], allProfiles: [] })),
        supabase.from('assessments').select('id, subject, course_id'),
        supabase.from('certificates').select('id'),
        fetchTrainerLookup(),
      ]);

      const profiles = enrData.allProfiles || [];
      const trainees = profiles.filter((p) => p.role === 'trainee');
      const trainers = profiles.filter((p) => p.role === 'trainer');
      const admins = profiles.filter((p) => p.role === 'admin');
      const pendingApprovals = profiles.filter((p) => p.approval_status === 'pending').length;
      const enrollments = enrData.allEnrollments || [];
      const activeEnrollments = enrollments.filter((e) => e.status === 'active' && Number(e.completion_percentage || 0) < 100).length;
      const completedCourses = enrollments.filter((e) => e.status === 'completed' || Number(e.completion_percentage || 0) >= 100).length;
      const enrolledTraineeSet = new Set(enrollments.map((e) => e.trainee_id));
      const approvedTrainees = trainees.filter((t) => t.approval_status === 'approved').length;
      const participationRate = approvedTrainees ? Math.round((enrolledTraineeSet.size / approvedTrainees) * 100) : 0;

      const courses = (coursesRes.data || []).map((c) => mapCourse(c, trainerMap));
      const asmMap = {};
      (asmRes.data || []).forEach((a) => { asmMap[a.id] = a; });
      const subjTotals = {};
      (enrData.allSubmissions || []).filter((s) => s.status !== 'in_progress').forEach((s) => {
        const subj = asmMap[s.assessment_id]?.subject || 'General';
        if (!subjTotals[subj]) subjTotals[subj] = { sum: 0, count: 0 };
        subjTotals[subj].sum += Number(s.percentage || 0);
        subjTotals[subj].count += 1;
      });

      const byMonth = {};
      enrollments.forEach((e) => {
        const m = new Date(e.enrolled_at || Date.now()).toLocaleDateString('en-US', { month: 'short' });
        if (!byMonth[m]) byMonth[m] = { month: m, enrollments: 0, completions: 0 };
        byMonth[m].enrollments += 1;
        if (e.status === 'completed' || Number(e.completion_percentage || 0) >= 100) byMonth[m].completions += 1;
      });

      return ok({
        success: true,
        stats: {
          totalUsers: profiles.length,
          totalTrainees: trainees.length,
          totalTrainers: trainers.length,
          pendingApprovals,
          totalCourses: courses.length,
          activeEnrollments,
          completedCourses,
          totalAssessments: (asmRes.data || []).length,
          certificationsIssued: (certRes.data || []).length,
          participationRate: Math.min(100, participationRate),
        },
        charts: {
          monthlyTrends: Object.values(byMonth),
          userDistribution: [
            { name: 'Trainee', value: trainees.length },
            { name: 'Trainer', value: trainers.length },
            { name: 'Admin', value: admins.length },
          ],
          coursePopularity: courses.map((c) => ({
            name: c.title.length > 18 ? `${c.title.slice(0, 17)}…` : c.title,
            enrollments: enrollments.filter((e) => e.course_id === c._id).length,
          })).filter((x) => x.enrollments > 0).sort((a, b) => b.enrollments - a.enrollments).slice(0, 6),
          assessmentPerformance: Object.entries(subjTotals).map(([subject, v]) => ({
            subject,
            averageScore: Math.round(v.sum / v.count),
          })),
          trainerActivity: Object.values(trainerMap).map((t) => {
            const tCourseIds = new Set(courses.filter((c) => c.trainer?._id === t._id).map((c) => c._id));
            const tLearners = new Set(enrollments.filter((e) => tCourseIds.has(e.course_id)).map((e) => e.trainee_id));
            return {
              trainer: t.fullName.split(' ').filter((x) => x !== 'Dr.')[0],
              courses: tCourseIds.size,
              learners: tLearners.size,
            };
          }),
        },
      });
    }

    if (url === '/admin/competency/mappings' && method === 'get') {
      const { data } = await supabase.from('competency_mappings').select('*').order('subject', { ascending: true });
      return ok({
        success: true,
        mappings: (data || []).map((m) => ({
          _id: m.id,
          subject: m.subject,
          description: m.description,
          requiredSkills: m.required_skills || [],
          preferredQualifications: m.preferred_qualifications || [],
          minExperienceYears: m.min_experience_years,
          relevantCertifications: m.relevant_certifications || [],
          weights: m.weights,
        })),
      });
    }

    if (url === '/admin/competency/recommend' && method === 'get') {
      const [mapRes, trainerProfilesRes, trainersRes] = await Promise.all([
        supabase.from('competency_mappings').select('*'),
        supabase.from('trainer_profiles').select('*'),
        supabase.from('profiles').select('id, full_name, email, avatar_url').eq('role', 'trainer').eq('approval_status', 'approved'),
      ]);

      let target = null;
      if (params.subject) {
        const found = (mapRes.data || []).find((m) => norm(m.subject) === norm(params.subject));
        if (found) {
          target = {
            subject: found.subject,
            requiredSkills: found.required_skills || [],
            preferredQualifications: found.preferred_qualifications || [],
            minExperienceYears: found.min_experience_years,
            relevantCertifications: found.relevant_certifications || [],
          };
        }
      }
      if (!target) {
        target = {
          subject: params.subject || 'Custom Skill Query',
          requiredSkills: String(params.skills || params.subject || 'Python').split(',').map((s) => s.trim()).filter(Boolean),
          preferredQualifications: [],
          minExperienceYears: 2,
          relevantCertifications: [],
        };
      }

      const tpMap = {};
      (trainerProfilesRes.data || []).forEach((tp) => { tpMap[tp.user_id] = tp; });
      const ranked = (trainersRes.data || [])
        .map((tr) => scoreTrainer(tr, tpMap[tr.id], target))
        .sort((a, b) => b.suitabilityScore - a.suitabilityScore);

      return ok({ success: true, subject: target.subject, mapping: target, recommendations: ranked });
    }

    if (url === '/admin/users' && method === 'get') {
      const enrData = await callCourseEnroll('list_enrollments', {}, currentUser).catch(() => ({ allProfiles: [] }));
      return ok({ success: true, users: (enrData.allProfiles || []).map(mapProfile) });
    }
    if (url.startsWith('/admin/profiles/') && method === 'get') {
      const role = url.endsWith('trainers') ? 'trainer' : 'trainee';
      const [enrData, tpRes] = await Promise.all([
        callCourseEnroll('list_enrollments', {}, currentUser).catch(() => ({ allProfiles: [] })),
        role === 'trainer' ? supabase.from('trainer_profiles').select('*') : Promise.resolve({ data: [] }),
      ]);
      const tpMap = {};
      (tpRes.data || []).forEach((tp) => { tpMap[tp.user_id] = tp; });
      return ok({
        success: true,
        profiles: (enrData.allProfiles || [])
          .filter((u) => u.role === role)
          .map((u) => ({
            _id: u.id,
            user: mapProfile(u),
            designation: tpMap[u.id]?.designation,
            experienceYears: tpMap[u.id]?.experience_years,
            bio: tpMap[u.id]?.bio,
            technicalSkills: tpMap[u.id]?.technical_skills || [],
            completionPercentage: 75,
          })),
      });
    }
    if (url === '/admin/announcements' && method === 'get') {
      const { data } = await supabase.from('announcements').select('*').order('created_at', { ascending: false });
      return ok({ success: true, announcements: (data || []).map((a) => ({ _id: a.id, title: a.title, content: a.content, category: a.category, targetAudience: a.target_audience, showOnHomepage: a.show_on_homepage, createdAt: a.created_at })) });
    }
    if (url === '/admin/achievements' && method === 'get') {
      const { data } = await supabase.from('achievements').select('*').order('achieved_at', { ascending: false });
      return ok({ success: true, achievements: (data || []).map((a) => ({ _id: a.id, title: a.title, description: a.description, traineeName: a.trainee_name, category: a.category, metricLabel: a.metric_label })) });
    }
    if (url === '/admin/certificates' && method === 'get') {
      const { data } = await supabase.from('certificates').select('*').order('issue_date', { ascending: false });
      return ok({ success: true, certificates: (data || []).map(mapCert) });
    }
    if (url === '/admin/assessments' && method === 'get') {
      const [aRes, enrData] = await Promise.all([
        supabase.from('assessments').select('*'),
        callCourseEnroll('list_enrollments', {}, currentUser).catch(() => ({ allSubmissions: [] })),
      ]);
      const subs = (enrData.allSubmissions || []).filter((s) => s.status !== 'in_progress');
      return ok({
        success: true,
        assessments: (aRes.data || []).map((a) => {
          const aSubs = subs.filter((s) => s.assessment_id === a.id);
          const avg = aSubs.length ? Math.round(aSubs.reduce((sum, s) => sum + Number(s.percentage || 0), 0) / aSubs.length) : 0;
          const passRate = aSubs.length ? Math.round((aSubs.filter((s) => s.passed).length / aSubs.length) * 100) : 0;
          return { _id: a.id, title: a.title, subject: a.subject, submissionsCount: aSubs.length, averageScore: avg, passRate };
        }),
      });
    }
    if (url === '/admin/content' && method === 'get') {
      const [rRes, cRes, trainerMap] = await Promise.all([
        supabase.from('learning_resources').select('*'),
        supabase.from('courses').select('id, title'),
        fetchTrainerLookup(),
      ]);
      const cMap = {};
      (cRes.data || []).forEach((c) => { cMap[c.id] = { _id: c.id, title: c.title }; });
      return ok({ success: true, resources: (rRes.data || []).map((r) => mapResource(r, cMap, trainerMap)) });
    }
    if (url === '/admin/enrollments' && method === 'get') {
      const [enrData, cRes] = await Promise.all([
        callCourseEnroll('list_enrollments', {}, currentUser).catch(() => ({ allEnrollments: [], allProfiles: [] })),
        supabase.from('courses').select('id, title'),
      ]);
      const pMap = {};
      (enrData.allProfiles || []).forEach((p) => { pMap[p.id] = p; });
      const cMap = {};
      (cRes.data || []).forEach((c) => { cMap[c.id] = c; });
      return ok({
        success: true,
        enrollments: (enrData.allEnrollments || []).map((e) => ({
          _id: e.id,
          trainee: { fullName: pMap[e.trainee_id]?.full_name || 'Learner', email: pMap[e.trainee_id]?.email || '' },
          course: { title: cMap[e.course_id]?.title || 'Course' },
          completionPercentage: Number(e.completion_percentage || 0),
          status: e.status,
          enrolledAt: e.enrolled_at,
        })),
      });
    }

    return ok({ success: true, message: 'Supabase request completed.' });
  } catch (err) {
    return fail(500, err?.message || 'Supabase request failed.');
  }
};

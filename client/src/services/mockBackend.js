/**
 * Standalone Frontend-Only Mock Backend Adapter
 *
 * Activated when VITE_USE_MOCK=true (defaulting to standalone mode whenever
 * the user runs `client/` without the Express/MongoDB backend).
 * Persists demo state cleanly in localStorage.
 */

const STORAGE_KEY = 'cc_mock_db_v1';

const INITIAL_TRAINERS = [
  {
    _id: 'tr-1',
    fullName: 'Dr. Ananya Sharma',
    email: 'ananya.sharma@capacityconnect.io',
    role: 'trainer',
    approvalStatus: 'approved',
    isActive: true,
    designation: 'Principal AI & ML Trainer',
    experienceYears: 9,
    qualifications: [{ degree: 'Ph.D. in Artificial Intelligence', institution: 'IIT Delhi', year: '2018' }],
    areasOfExpertise: ['Artificial Intelligence', 'Machine Learning', 'Deep Learning', 'Data Science'],
    technicalSkills: ['Python', 'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'NLP', 'SQL'],
    softSkills: ['Mentoring', 'Curriculum Design'],
    subjectsTaught: ['Artificial Intelligence', 'Machine Learning'],
    certifications: [
      { title: 'AWS Certified Machine Learning Specialty', issuer: 'AWS', year: '2023' },
      { title: 'Deep Learning Specialization', issuer: 'DeepLearning.AI', year: '2021' },
    ],
    bio: 'Researcher and educator with 9 years building applied AI pipelines and training enterprise engineering cohorts.',
  },
  {
    _id: 'tr-2',
    fullName: 'Rohan Verma',
    email: 'rohan.verma@capacityconnect.io',
    role: 'trainer',
    approvalStatus: 'approved',
    isActive: true,
    designation: 'Lead Full-Stack Instructor',
    experienceYears: 7,
    qualifications: [{ degree: 'B.Tech Software Engineering', institution: 'NIT Trichy', year: '2017' }],
    areasOfExpertise: ['Full-Stack Web Development', 'Frontend Architecture', 'REST APIs'],
    technicalSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'Express', 'MongoDB', 'TypeScript'],
    softSkills: ['Code Review', 'Agile Coaching'],
    subjectsTaught: ['Web Development', 'MERN Stack'],
    certifications: [
      { title: 'Meta Front-End Developer Certificate', issuer: 'Meta', year: '2022' },
      { title: 'MongoDB Certified Developer', issuer: 'MongoDB', year: '2023' },
    ],
    bio: 'Full-stack architect specializing in scalable React and Node.js applications for high-growth teams.',
  },
  {
    _id: 'tr-3',
    fullName: 'Priya Nair',
    email: 'priya.nair@capacityconnect.io',
    role: 'trainer',
    approvalStatus: 'approved',
    isActive: true,
    designation: 'Cloud & DevOps Specialist',
    experienceYears: 8,
    qualifications: [{ degree: 'M.S. Cloud Computing', institution: 'BITS Pilani', year: '2017' }],
    areasOfExpertise: ['Cloud Computing', 'DevOps', 'SRE'],
    technicalSkills: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'Linux', 'CI/CD', 'Python'],
    softSkills: ['Incident Leadership', 'Systems Thinking'],
    subjectsTaught: ['Cloud Computing', 'DevOps'],
    certifications: [
      { title: 'AWS Solutions Architect Professional', issuer: 'AWS', year: '2023' },
      { title: 'Certified Kubernetes Administrator (CKA)', issuer: 'CNCF', year: '2022' },
    ],
    bio: 'Cloud practitioner enabling organizations to adopt resilient infrastructure and automated delivery.',
  },
  {
    _id: 'tr-4',
    fullName: 'Vikram Kulkarni',
    email: 'vikram.kulkarni@capacityconnect.io',
    role: 'trainer',
    approvalStatus: 'approved',
    isActive: true,
    designation: 'Cybersecurity Lead Mentor',
    experienceYears: 10,
    qualifications: [{ degree: 'M.Tech Information Security', institution: 'IISc Bengaluru', year: '2016' }],
    areasOfExpertise: ['Cybersecurity', 'Ethical Hacking', 'Network Defense'],
    technicalSkills: ['Network Security', 'SIEM', 'OWASP', 'Penetration Testing', 'Linux', 'Cryptography'],
    softSkills: ['Risk Communication', 'Workshop Facilitation'],
    subjectsTaught: ['Cybersecurity', 'Network Defense'],
    certifications: [
      { title: 'CISSP', issuer: 'ISC2', year: '2021' },
      { title: 'Certified Ethical Hacker (CEH)', issuer: 'EC-Council', year: '2020' },
    ],
    bio: 'Defensive security specialist helping teams harden mission-critical applications.',
  },
  {
    _id: 'tr-5',
    fullName: 'Meera Iyer',
    email: 'meera.iyer@capacityconnect.io',
    role: 'trainer',
    approvalStatus: 'approved',
    isActive: true,
    designation: 'Data Analytics & Leadership Coach',
    experienceYears: 6,
    qualifications: [{ degree: 'MBA Business Analytics', institution: 'IIM Indore', year: '2019' }],
    areasOfExpertise: ['Data Analytics', 'Product Strategy', 'Leadership'],
    technicalSkills: ['SQL', 'Power BI', 'Excel', 'Python', 'Data Visualization', 'Tableau', 'Statistics'],
    softSkills: ['Executive Presence', 'Storytelling'],
    subjectsTaught: ['Data Analytics', 'Leadership'],
    certifications: [
      { title: 'Google Data Analytics Professional', issuer: 'Google', year: '2022' },
      { title: 'PMP Certification', issuer: 'PMI', year: '2023' },
    ],
    bio: 'Bridges technical analytics with executive decision-making and leadership communication.',
  },
];

const createSeedDb = () => ({
  users: [
    { _id: 'adm-1', fullName: 'Platform Administrator', email: 'admin@capacityconnect.io', phone: '+91 90000 00001', role: 'admin', approvalStatus: 'approved', isActive: true, createdAt: '2026-01-02T09:00:00Z' },
    ...INITIAL_TRAINERS.map((t) => ({ ...t, phone: '+91 98100 11000', createdAt: '2026-01-05T09:00:00Z' })),
    { _id: 'stu-1', fullName: 'Aarav Mehta', email: 'aarav.mehta@learner.io', phone: '+91 98200 22001', role: 'trainee', approvalStatus: 'approved', isActive: true, institution: 'National Institute of Technology', technicalSkills: ['Python', 'SQL', 'Machine Learning'], softSkills: ['Teamwork', 'Problem Solving'], createdAt: '2026-01-12T09:00:00Z' },
    { _id: 'stu-2', fullName: 'Diya Patel', email: 'diya.patel@learner.io', phone: '+91 98200 22002', role: 'trainee', approvalStatus: 'approved', isActive: true, institution: 'State University', technicalSkills: ['React', 'JavaScript', 'CSS'], softSkills: ['Communication'], createdAt: '2026-01-14T09:00:00Z' },
    { _id: 'stu-3', fullName: 'Kabir Rao', email: 'kabir.rao@learner.io', phone: '+91 98200 22003', role: 'trainee', approvalStatus: 'approved', isActive: true, institution: 'NIT Surathkal', technicalSkills: ['Docker', 'Linux', 'AWS'], softSkills: ['Teamwork'], createdAt: '2026-01-16T09:00:00Z' },
    { _id: 'stu-4', fullName: 'Sneha Reddy', email: 'sneha.reddy@learner.io', phone: '+91 98200 22004', role: 'trainee', approvalStatus: 'approved', isActive: true, institution: 'IIIT Hyderabad', technicalSkills: ['Power BI', 'Excel', 'SQL'], softSkills: ['Storytelling'], createdAt: '2026-01-18T09:00:00Z' },
    { _id: 'stu-5', fullName: 'Karan Malhotra', email: 'karan.malhotra@learner.io', phone: '+91 98200 22005', role: 'trainee', approvalStatus: 'pending', isActive: true, institution: 'Delhi University', technicalSkills: ['JavaScript', 'Node.js'], softSkills: ['Adaptability'], createdAt: '2026-02-01T09:00:00Z' },
    { _id: 'stu-6', fullName: 'Tanvi Desai', email: 'tanvi.desai@learner.io', phone: '+91 98200 22006', role: 'trainee', approvalStatus: 'pending', isActive: true, institution: 'Mumbai University', technicalSkills: ['Python', 'Statistics'], softSkills: ['Analytical'], createdAt: '2026-02-02T09:00:00Z' },
  ],
  courses: [
    { _id: 'c-1', title: 'Applied Artificial Intelligence Foundations', description: 'Master supervised learning, neural networks, prompt engineering, and responsible AI deployment.', trainer: { _id: 'tr-1', fullName: 'Dr. Ananya Sharma' }, category: 'Artificial Intelligence', subject: 'Artificial Intelligence', difficulty: 'Intermediate', duration: '6 Weeks', status: 'published', featured: true, enrollmentCount: 4, learningObjectives: ['Build ML models in Python', 'Evaluate classification metrics', 'Deploy responsible AI solutions'], requiredSkills: ['Python', 'Machine Learning'], modules: [{ _id: 'm-1', title: 'AI Landscape & Ethics', durationMinutes: 45 }, { _id: 'm-2', title: 'Supervised Learning Essentials', durationMinutes: 60 }, { _id: 'm-3', title: 'Neural Networks & NLP', durationMinutes: 75 }] },
    { _id: 'c-2', title: 'Modern Full-Stack Web Engineering (MERN)', description: 'Design, build, and secure RESTful web applications using MongoDB, Express, React, Vite, and Tailwind.', trainer: { _id: 'tr-2', fullName: 'Rohan Verma' }, category: 'Web Development', subject: 'Web Development', difficulty: 'Beginner', duration: '8 Weeks', status: 'published', featured: true, enrollmentCount: 3, learningObjectives: ['Create responsive React UIs', 'Build Express APIs'], requiredSkills: ['HTML', 'CSS', 'JavaScript'], modules: [{ _id: 'm-4', title: 'React Components & Routing', durationMinutes: 50 }, { _id: 'm-5', title: 'Node & Express APIs', durationMinutes: 65 }] },
    { _id: 'c-3', title: 'Cloud Infrastructure & Kubernetes Operations', description: 'Hands-on containerization, CI/CD automation, Infrastructure as Code, and cloud resilience.', trainer: { _id: 'tr-3', fullName: 'Priya Nair' }, category: 'Cloud & DevOps', subject: 'Cloud Computing', difficulty: 'Intermediate', duration: '6 Weeks', status: 'published', featured: true, enrollmentCount: 2, learningObjectives: ['Containerize with Docker', 'Manage Kubernetes'], requiredSkills: ['Linux', 'Docker', 'AWS'], modules: [{ _id: 'm-6', title: 'Containers & Dockerfiles', durationMinutes: 45 }] },
    { _id: 'c-4', title: 'Enterprise Cybersecurity & OWASP Defense', description: 'Practical threat modeling, OWASP Top 10 mitigation, SIEM monitoring, and incident response.', trainer: { _id: 'tr-4', fullName: 'Vikram Kulkarni' }, category: 'Cybersecurity', subject: 'Cybersecurity', difficulty: 'Advanced', duration: '5 Weeks', status: 'published', featured: true, enrollmentCount: 2, learningObjectives: ['Mitigate OWASP risks', 'Incident playbooks'], requiredSkills: ['Network Security', 'Linux'], modules: [{ _id: 'm-7', title: 'Threat Modeling', durationMinutes: 55 }] },
    { _id: 'c-5', title: 'Data Analytics & Executive Dashboards', description: 'Transform raw operational data into persuasive insights with SQL and interactive KPI dashboards.', trainer: { _id: 'tr-5', fullName: 'Meera Iyer' }, category: 'Data Analytics', subject: 'Data Analytics', difficulty: 'Beginner', duration: '4 Weeks', status: 'published', featured: true, enrollmentCount: 3, learningObjectives: ['Write analytical SQL', 'Design KPI dashboards'], requiredSkills: ['Excel', 'SQL'], modules: [{ _id: 'm-8', title: 'SQL Aggregations', durationMinutes: 45 }] },
    { _id: 'c-6', title: 'Digital Leadership & Capacity Building', description: 'Lead remote cohorts, coach high-performing teams, and measure organizational training impact.', trainer: { _id: 'tr-5', fullName: 'Meera Iyer' }, category: 'Leadership', subject: 'Leadership', difficulty: 'Beginner', duration: '3 Weeks', status: 'published', featured: true, enrollmentCount: 2, learningObjectives: ['Run engaging workshops', 'Align training KPIs'], requiredSkills: ['Communication'], modules: [{ _id: 'm-9', title: 'Outcome-Driven Training', durationMinutes: 35 }] },
  ],
  enrollments: [
    { _id: 'en-1', trainee: 'stu-1', course: 'c-1', completionPercentage: 100, completedModuleIds: ['m-1', 'm-2', 'm-3'], completedResourceIds: [], status: 'completed', enrolledAt: '2026-09-10T10:00:00Z' },
    { _id: 'en-2', trainee: 'stu-1', course: 'c-5', completionPercentage: 65, completedModuleIds: ['m-8'], completedResourceIds: [], status: 'active', enrolledAt: '2026-11-05T10:00:00Z' },
  ],
  resources: [
    { _id: 'r-1', title: 'Intro to Machine Learning Pipelines', description: 'End-to-end overview of data prep, training, and evaluation.', subject: 'Artificial Intelligence', course: { _id: 'c-1', title: 'Applied Artificial Intelligence Foundations' }, uploadedBy: { _id: 'tr-1', fullName: 'Dr. Ananya Sharma' }, contentType: 'video', externalUrl: 'https://www.youtube.com/watch?v=aircAruvnKk', viewsCount: 42, downloadsCount: 18, createdAt: '2026-11-20T09:00:00Z' },
    { _id: 'r-2', title: 'AI Ethics & Governance Handbook (PDF)', description: 'Checklist for fair, transparent organizational AI.', subject: 'Artificial Intelligence', course: { _id: 'c-1', title: 'Applied Artificial Intelligence Foundations' }, uploadedBy: { _id: 'tr-1', fullName: 'Dr. Ananya Sharma' }, contentType: 'pdf', externalUrl: 'https://www.nist.gov/itl/ai-risk-management-framework', viewsCount: 31, downloadsCount: 24, createdAt: '2026-11-22T09:00:00Z' },
    { _id: 'r-3', title: 'React 18 Hooks & Patterns Deck', description: 'Slides covering hooks, context, and state architecture.', subject: 'Web Development', course: { _id: 'c-2', title: 'Modern Full-Stack Web Engineering (MERN)' }, uploadedBy: { _id: 'tr-2', fullName: 'Rohan Verma' }, contentType: 'ppt', externalUrl: 'https://react.dev/learn', viewsCount: 55, downloadsCount: 29, createdAt: '2026-11-24T09:00:00Z' },
    { _id: 'r-4', title: 'Kubernetes Architecture Cheat Sheet', description: 'Quick reference for Pods, Deployments, and Ingress.', subject: 'Cloud Computing', course: { _id: 'c-3', title: 'Cloud Infrastructure & Kubernetes Operations' }, uploadedBy: { _id: 'tr-3', fullName: 'Priya Nair' }, contentType: 'pdf', externalUrl: 'https://kubernetes.io/docs/concepts/', viewsCount: 38, downloadsCount: 21, createdAt: '2026-11-28T09:00:00Z' },
    { _id: 'r-5', title: 'OWASP Top 10 Remediation Workbook', description: 'Hands-on mitigation guide for common web vulnerabilities.', subject: 'Cybersecurity', course: { _id: 'c-4', title: 'Enterprise Cybersecurity & OWASP Defense' }, uploadedBy: { _id: 'tr-4', fullName: 'Vikram Kulkarni' }, contentType: 'doc', externalUrl: 'https://owasp.org/www-project-top-ten/', viewsCount: 27, downloadsCount: 15, createdAt: '2026-12-01T09:00:00Z' },
    { _id: 'r-6', title: 'Executive KPI Storytelling Slides', description: 'Visual layout patterns for high-clarity leadership dashboards.', subject: 'Data Analytics', course: { _id: 'c-5', title: 'Data Analytics & Executive Dashboards' }, uploadedBy: { _id: 'tr-5', fullName: 'Meera Iyer' }, contentType: 'ppt', externalUrl: 'https://www.tableau.com/learn/articles/data-visualization', viewsCount: 44, downloadsCount: 22, createdAt: '2026-12-04T09:00:00Z' },
  ],
  assessments: [
    {
      _id: 'a-1',
      title: 'AI Fundamentals MCQ Assessment',
      instructions: 'Select the best answer for each question. Timer runs automatically.',
      kind: 'assessment',
      course: { _id: 'c-1', title: 'Applied Artificial Intelligence Foundations' },
      subject: 'Artificial Intelligence',
      createdBy: { _id: 'tr-1', fullName: 'Dr. Ananya Sharma' },
      durationMinutes: 15,
      passPercentage: 60,
      maxAttempts: 3,
      deadline: '2027-03-01T23:59:59Z',
      status: 'published',
      questions: [
        { _id: 'q-1', questionText: 'Which metric is most informative for an imbalanced classification dataset?', questionType: 'mcq', options: ['Accuracy', 'F1-Score', 'MAE', 'R-Squared'], correctOptionIndex: 1, marks: 5 },
        { _id: 'q-2', questionText: 'Overfitting occurs when a model performs well on training data but poorly on unseen data.', questionType: 'true_false', options: ['True', 'False'], correctOptionIndex: 0, marks: 5 },
        { _id: 'q-3', questionText: 'Which technique reduces feature dimensionality?', questionType: 'mcq', options: ['PCA', 'KNN', 'Naive Bayes', 'Gradient Boost'], correctOptionIndex: 0, marks: 5 },
        { _id: 'q-4', questionText: 'What is the main role of an activation function in neural networks?', questionType: 'mcq', options: ['Encrypt weights', 'Introduce non-linearity', 'Sort rows', 'Compress disk'], correctOptionIndex: 1, marks: 5 },
      ],
    },
    {
      _id: 'a-2',
      title: 'MERN Stack Core Quiz',
      instructions: 'Test React hooks, Express REST APIs, and JWT security basics.',
      kind: 'assessment',
      course: { _id: 'c-2', title: 'Modern Full-Stack Web Engineering (MERN)' },
      subject: 'Web Development',
      createdBy: { _id: 'tr-2', fullName: 'Rohan Verma' },
      durationMinutes: 15,
      passPercentage: 60,
      maxAttempts: 3,
      deadline: '2027-03-10T23:59:59Z',
      status: 'published',
      questions: [
        { _id: 'q-5', questionText: 'Which React hook handles side effects?', questionType: 'mcq', options: ['useMemo', 'useEffect', 'useRef', 'useId'], correctOptionIndex: 1, marks: 5 },
        { _id: 'q-6', questionText: 'Which HTTP status code indicates resource creation?', questionType: 'mcq', options: ['200', '201', '304', '409'], correctOptionIndex: 1, marks: 5 },
        { _id: 'q-7', questionText: 'JWT payloads should store raw user passwords.', questionType: 'true_false', options: ['True', 'False'], correctOptionIndex: 1, marks: 5 },
      ],
    },
  ],
  submissions: [
    { _id: 'sub-1', assessment: 'a-1', trainee: 'stu-1', course: 'c-1', attemptNumber: 1, status: 'submitted', totalMarks: 20, obtainedMarks: 19, percentage: 95, passed: true, submittedAt: '2026-11-28T11:00:00Z' },
  ],
  certificates: [
    { _id: 'cert-1', certificateId: 'CC-2026-DEMO01', trainee: 'stu-1', traineeName: 'Aarav Mehta', course: 'c-1', courseTitle: 'Applied Artificial Intelligence Foundations', trainerName: 'Dr. Ananya Sharma', scorePercentage: 95, grade: 'Distinction (A+)', issueDate: '2026-12-02T10:00:00Z', verificationCode: 'A9F4C2E1' },
    { _id: 'cert-2', certificateId: 'CC-2026-DEMO02', trainee: 'stu-2', traineeName: 'Diya Patel', course: 'c-2', courseTitle: 'Modern Full-Stack Web Engineering (MERN)', trainerName: 'Rohan Verma', scorePercentage: 90, grade: 'Distinction (A+)', issueDate: '2026-12-05T10:00:00Z', verificationCode: 'B8D1E3F0' },
  ],
  announcements: [
    { _id: 'ann-1', title: 'Q1 Capacity Building Cohort Registrations Open', content: 'Enrollments are open across AI Foundations, Full-Stack MERN, Cloud Operations, and Data Analytics tracks.', category: 'new_course', targetAudience: 'all', showOnHomepage: true, priority: 'high', createdAt: '2026-12-10T09:00:00Z' },
    { _id: 'ann-2', title: 'Upcoming Live Assessment Window Notice', content: 'Review the AI Fundamentals and MERN Quiz deadlines inside your dashboard.', category: 'examination', targetAudience: 'trainee', showOnHomepage: true, priority: 'urgent', createdAt: '2026-12-12T09:00:00Z' },
    { _id: 'ann-3', title: 'Weighted Trainer Competency Engine Live', content: 'Admins can match subjects to trainers using transparent weighted scoring.', category: 'important', targetAudience: 'all', showOnHomepage: true, priority: 'normal', createdAt: '2026-12-14T09:00:00Z' },
  ],
  achievements: [
    { _id: 'ach-1', title: 'Top Scorer — Applied AI Cohort', description: 'Scored 95% on Applied AI Foundations and completed every module early.', traineeName: 'Aarav Mehta', category: 'top_performer', metricLabel: '95% Score', achievedAt: '2026-12-08T09:00:00Z' },
    { _id: 'ach-2', title: 'Full-Stack Certification Milestone', description: 'Built a production-style MERN portal and earned Distinction certification.', traineeName: 'Diya Patel', category: 'certification_milestone', metricLabel: 'Distinction A+', achievedAt: '2026-12-06T09:00:00Z' },
    { _id: 'ach-3', title: 'Analytics Excellence Award', description: 'Redesigned departmental KPI reporting with executive clarity.', traineeName: 'Sneha Reddy', category: 'training_excellence', metricLabel: '92% Score', achievedAt: '2026-12-04T09:00:00Z' },
  ],
  notifications: [
    { _id: 'n-1', recipient: 'adm-1', title: '2 New Users Pending Approval', message: 'Karan Malhotra and Tanvi Desai are awaiting admin review.', category: 'approval', isRead: false, createdAt: '2026-12-20T09:00:00Z' },
    { _id: 'n-2', recipient: 'stu-1', title: 'Certificate Issued!', message: 'Certificate CC-2026-DEMO01 is ready to view.', category: 'certificate', isRead: false, createdAt: '2026-12-18T09:00:00Z' },
    { _id: 'n-3', recipient: 'tr-1', title: 'New Enrollment Activity', message: 'Learners progressed through Applied AI Foundations.', category: 'enrollment', isRead: false, createdAt: '2026-12-17T09:00:00Z' },
  ],
  feedback: [
    { _id: 'fb-1', submittedBy: { fullName: 'Aarav Mehta' }, targetType: 'course', course: { _id: 'c-1', title: 'Applied Artificial Intelligence Foundations' }, rating: 5, review: 'Crystal-clear explanations with practical case studies.', suggestions: 'Add one more live Q&A session.', createdAt: '2026-12-15T09:00:00Z' },
  ],
  competencyMappings: [
    { _id: 'cm-1', subject: 'Artificial Intelligence', requiredSkills: ['Python', 'Machine Learning', 'Deep Learning', 'TensorFlow', 'NLP'], preferredQualifications: ['Ph.D', 'M.Tech', 'Artificial Intelligence'], minExperienceYears: 4, relevantCertifications: ['Machine Learning', 'Deep Learning', 'AWS'], weights: { skills: 40, qualifications: 25, experience: 20, certifications: 15 } },
    { _id: 'cm-2', subject: 'Full-Stack Web Development', requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'MongoDB'], preferredQualifications: ['B.Tech', 'Software Engineering'], minExperienceYears: 3, relevantCertifications: ['Meta', 'MongoDB'], weights: { skills: 40, qualifications: 25, experience: 20, certifications: 15 } },
    { _id: 'cm-3', subject: 'Cloud Computing & DevOps', requiredSkills: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Linux'], preferredQualifications: ['M.S.', 'Cloud Computing'], minExperienceYears: 4, relevantCertifications: ['AWS', 'Kubernetes', 'CKA'], weights: { skills: 40, qualifications: 25, experience: 20, certifications: 15 } },
    { _id: 'cm-4', subject: 'Cybersecurity', requiredSkills: ['Network Security', 'SIEM', 'OWASP', 'Penetration Testing', 'Cryptography'], preferredQualifications: ['M.Tech', 'Information Security'], minExperienceYears: 5, relevantCertifications: ['CISSP', 'CEH'], weights: { skills: 40, qualifications: 25, experience: 20, certifications: 15 } },
    { _id: 'cm-5', subject: 'Data Analytics & Visualization', requiredSkills: ['SQL', 'Power BI', 'Excel', 'Data Visualization', 'Tableau', 'Statistics'], preferredQualifications: ['MBA', 'Business Analytics'], minExperienceYears: 3, relevantCertifications: ['Google Data Analytics', 'PMP'], weights: { skills: 40, qualifications: 25, experience: 20, certifications: 15 } },
  ],
});

const getDb = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  const seeded = createSeedDb();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
  return seeded;
};

const saveDb = (db) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (_) {}
};

const norm = (s) => String(s || '').toLowerCase().trim();
const matchAny = (list, target) => {
  const nt = norm(target);
  return list.some((item) => norm(item).includes(nt) || nt.includes(norm(item)));
};

const computeTrainerRankings = (db, mapping) => {
  const trainers = db.users.filter((u) => u.role === 'trainer');
  return trainers
    .map((t) => {
      const skills = [...(t.technicalSkills || []), ...(t.areasOfExpertise || []), ...(t.subjectsTaught || [])];
      const quals = (t.qualifications || []).map((q) => `${q.degree} ${q.institution}`);
      const certs = (t.certifications || []).map((c) => `${c.title} ${c.issuer}`);
      const reqSkills = mapping.requiredSkills || [];
      const matchedSkills = reqSkills.filter((s) => matchAny(skills, s));
      const missingSkills = reqSkills.filter((s) => !matchAny(skills, s));
      const matchedQuals = (mapping.preferredQualifications || []).filter((q) => matchAny(quals, q));
      const matchedCerts = (mapping.relevantCertifications || []).filter((c) => matchAny(certs, c));

      const sPts = reqSkills.length ? (matchedSkills.length / reqSkills.length) * 40 : 0;
      const qPts = (mapping.preferredQualifications || []).length
        ? (matchedQuals.length / mapping.preferredQualifications.length) * 25
        : quals.length ? 20 : 5;
      const ePts = Math.min((t.experienceYears || 0) / Math.max((mapping.minExperienceYears || 2) * 1.5, 1), 1) * 20;
      const cPts = (mapping.relevantCertifications || []).length
        ? (matchedCerts.length / mapping.relevantCertifications.length) * 15
        : certs.length ? 10 : 0;

      const score = Math.round(Math.min(100, sPts + qPts + ePts + cPts));
      return {
        trainerId: t._id,
        trainerName: t.fullName,
        email: t.email,
        designation: t.designation || 'Trainer',
        experienceYears: t.experienceYears || 0,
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
          ? `Matches ${matchedSkills.length}/${reqSkills.length} required skills (${matchedSkills.join(', ')}); ${t.experienceYears || 0} yrs experience.`
          : 'No direct overlap with the core required skills.',
      };
    })
    .sort((a, b) => b.suitabilityScore - a.suitabilityScore);
};

export const handleMockRequest = async (config) => {
  const method = (config.method || 'get').toLowerCase();
  const rawUrl = (config.url || '').split('?')[0];
  const url = rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`;
  const params = config.params || {};
  let body = config.data || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (_) {}
  }

  const db = getDb();
  const ok = (data) => ({ data, status: 200, statusText: 'OK', headers: {}, config });
  const fail = (status, message) => Promise.reject({ response: { status, data: { success: false, message } } });

  const currentUser = (() => {
    try {
      const raw = localStorage.getItem('cc_user') || sessionStorage.getItem('cc_user');
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  })();

  // PUBLIC HOME
  if (url === '/public/home' && method === 'get') {
    return ok({
      success: true,
      stats: {
        totalTrainees: db.users.filter((u) => u.role === 'trainee' && u.approvalStatus === 'approved').length,
        totalTrainers: db.users.filter((u) => u.role === 'trainer' && u.approvalStatus === 'approved').length,
        availableCourses: db.courses.filter((c) => c.status === 'published').length,
        certificationsIssued: db.certificates.length,
      },
      featuredCourses: db.courses.slice(0, 6),
      announcements: db.announcements.filter((a) => a.showOnHomepage),
      achievements: db.achievements,
      recentResources: db.resources.slice(0, 6),
      trainers: db.users.filter((u) => u.role === 'trainer'),
    });
  }

  // VERIFY CERT
  if (url.startsWith('/public/certificates/verify/') && method === 'get') {
    const id = url.split('/').pop().toUpperCase();
    const cert = db.certificates.find((c) => c.certificateId.toUpperCase() === id);
    if (!cert) return fail(404, 'No certificate found with that ID.');
    return ok({ success: true, certificate: cert });
  }

  // AUTH
  if (url === '/auth/login' && method === 'post') {
    const found = db.users.find((u) => norm(u.email) === norm(body.email));
    if (!found) return fail(401, 'Invalid email or password.');
    if (found.approvalStatus === 'pending') return fail(403, 'Your account is awaiting administrator approval.');
    return ok({ success: true, token: `mock-jwt-${found._id}`, user: found });
  }

  if (url === '/auth/register' && method === 'post') {
    if (db.users.some((u) => norm(u.email) === norm(body.email))) {
      return fail(409, 'An account with this email already exists.');
    }
    const newUser = {
      _id: `u-${Date.now()}`,
      fullName: body.fullName,
      email: body.email,
      phone: body.phone || '',
      role: body.role === 'trainer' ? 'trainer' : 'trainee',
      approvalStatus: 'pending',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveDb(db);
    return ok({ success: true, message: 'Registration submitted for admin approval! (Demo: sign in as Admin to approve.)', user: newUser });
  }

  if (url === '/auth/me' && method === 'get') {
    if (!currentUser) return fail(401, 'Not authenticated');
    return ok({ success: true, user: currentUser });
  }

  // NOTIFICATIONS
  if (url === '/profile/notifications' && method === 'get') {
    const list = db.notifications.filter((n) => !currentUser || n.recipient === currentUser._id || currentUser.role === 'admin');
    return ok({ success: true, notifications: list, unreadCount: list.filter((n) => !n.isRead).length });
  }
  if (url === '/profile/notifications/read-all' && method === 'put') {
    db.notifications.forEach((n) => { n.isRead = true; });
    saveDb(db);
    return ok({ success: true });
  }

  // PROFILES
  if (url === '/profile/trainee' && method === 'get') {
    return ok({ success: true, profile: { ...(currentUser || {}), user: currentUser, completionPercentage: 78 } });
  }
  if (url === '/profile/trainer' && method === 'get') {
    return ok({ success: true, profile: { ...(currentUser || {}), user: currentUser } });
  }

  // COURSES
  if (url === '/courses/trainee/overview' && method === 'get') {
    const myEn = db.enrollments.filter((e) => e.trainee === currentUser?._id);
    return ok({
      success: true,
      stats: {
        profileCompletion: 78,
        totalEnrolled: myEn.length,
        completedCourses: myEn.filter((e) => e.status === 'completed').length,
        pendingAssessments: db.assessments.length,
        averageScore: 95,
        certificatesEarned: db.certificates.filter((c) => c.trainee === currentUser?._id).length,
      },
      progressChart: myEn.map((e) => ({
        course: (db.courses.find((c) => c._id === e.course)?.title || 'Course').slice(0, 18),
        completion: e.completionPercentage,
      })),
      upcomingDeadlines: db.assessments,
      recentCourses: db.courses.slice(0, 4),
      recommendedCourses: db.courses.slice(2, 6),
    });
  }

  if (url === '/courses/my-enrollments' && method === 'get') {
    const list = db.enrollments
      .filter((e) => e.trainee === currentUser?._id)
      .map((e) => ({ ...e, course: db.courses.find((c) => c._id === e.course) }));
    return ok({ success: true, enrollments: list });
  }

  if (url === '/courses' && method === 'get') {
    let list = [...db.courses];
    if (params.search) list = list.filter((c) => norm(c.title).includes(norm(params.search)));
    if (params.category && params.category !== 'All') list = list.filter((c) => c.category === params.category);
    if (params.difficulty && params.difficulty !== 'All') list = list.filter((c) => c.difficulty === params.difficulty);
    list = list.map((c) => ({
      ...c,
      myEnrollment: db.enrollments.find((e) => e.trainee === currentUser?._id && e.course === c._id) || null,
    }));
    return ok({ success: true, courses: list, categories: [...new Set(db.courses.map((c) => c.category))] });
  }

  if (url.match(/^\/courses\/[^/]+\/enroll$/) && method === 'post') {
    const cid = url.split('/')[2];
    const existing = db.enrollments.find((e) => e.trainee === currentUser?._id && e.course === cid);
    if (existing) return fail(409, 'Already enrolled in this course.');
    db.enrollments.push({ _id: `en-${Date.now()}`, trainee: currentUser?._id, course: cid, completionPercentage: 0, completedModuleIds: [], completedResourceIds: [], status: 'active', enrolledAt: new Date().toISOString() });
    saveDb(db);
    return ok({ success: true, message: 'Enrolled successfully!' });
  }

  if (url.match(/^\/courses\/[^/]+$/) && method === 'get') {
    const cid = url.split('/')[2];
    const course = db.courses.find((c) => c._id === cid);
    if (!course) return fail(404, 'Course not found');
    return ok({
      success: true,
      course,
      resources: db.resources.filter((r) => r.course?._id === cid),
      assessments: db.assessments.filter((a) => a.course?._id === cid),
      feedback: db.feedback.filter((f) => f.course?._id === cid),
      myEnrollment: db.enrollments.find((e) => e.trainee === currentUser?._id && e.course === cid) || null,
    });
  }

  // RESOURCES
  if (url === '/resources' && method === 'get') {
    return ok({ success: true, resources: db.resources, subjects: [...new Set(db.resources.map((r) => r.subject))] });
  }

  // ASSESSMENTS
  if (url === '/assessments/trainer/overview' && method === 'get') {
    return ok({
      success: true,
      stats: { totalCourses: db.courses.length, totalEnrolledTrainees: 4, activeQuestionnaires: 1, completedAssessments: db.submissions.length, averagePerformance: 88 },
      engagementChart: db.courses.slice(0, 4).map((c) => ({ course: c.title.slice(0, 14), enrolled: c.enrollmentCount, completion: 76 })),
      upcomingDeadlines: db.assessments,
      traineeRows: db.users.filter((u) => u.role === 'trainee').map((u, i) => ({
        enrollmentId: `row-${i}`, traineeName: u.fullName, email: u.email, courseTitle: db.courses[i % db.courses.length].title, completionPercentage: 65 + (i * 7) % 35, status: i % 2 === 0 ? 'completed' : 'active', assessmentsTaken: 1, averageScore: 82 + i * 2,
      })),
    });
  }

  if (url === '/assessments/trainee/performance' && method === 'get') {
    return ok({
      success: true,
      submissions: db.submissions.map((s) => ({ ...s, assessment: db.assessments.find((a) => a._id === s.assessment) })),
      subjectPerformance: [
        { subject: 'AI', averageScore: 95, attempts: 1 },
        { subject: 'Web Dev', averageScore: 88, attempts: 1 },
        { subject: 'Analytics', averageScore: 92, attempts: 1 },
      ],
      trendData: [
        { date: 'Nov 10', score: 78 },
        { date: 'Nov 22', score: 86 },
        { date: 'Dec 05', score: 95 },
      ],
      strengths: [{ subject: 'Artificial Intelligence', averageScore: 95 }],
      weaknesses: [],
    });
  }

  if (url === '/assessments' && method === 'get') {
    return ok({
      success: true,
      assessments: db.assessments.map((a) => ({
        ...a,
        questionCount: a.questions.length,
        computedTotalMarks: a.questions.reduce((s, q) => s + q.marks, 0),
        submissionCount: 3,
        averageScore: 86,
        myAttemptsCount: 0,
        bestScore: 95,
      })),
    });
  }

  if (url.match(/^\/assessments\/[^/]+\/start$/) && method === 'post') {
    const aid = url.split('/')[2];
    const asm = db.assessments.find((a) => a._id === aid);
    return ok({
      success: true,
      assessment: asm,
      questions: asm.questions,
      submission: { _id: `sub-live-${Date.now()}`, answers: [], timeSpentSeconds: 0 },
    });
  }

  if (url.match(/^\/assessments\/submissions\/[^/]+\/submit$/) && method === 'post') {
    const answers = body.answers || [];
    let correct = 0; let incorrect = 0; let unanswered = 0; let totalMarks = 0; let obtained = 0;
    const allQs = db.assessments.flatMap((a) => a.questions);
    answers.forEach((a) => {
      const q = allQs.find((x) => x._id === a.question);
      if (!q) return;
      totalMarks += q.marks;
      if (a.selectedOptionIndex === null || a.selectedOptionIndex === undefined) unanswered += 1;
      else if (a.selectedOptionIndex === q.correctOptionIndex) { correct += 1; obtained += q.marks; }
      else incorrect += 1;
    });
    const pct = totalMarks ? Math.round((obtained / totalMarks) * 100) : 0;
    return ok({
      success: true,
      message: `Assessment submitted! Score: ${pct}%`,
      result: { totalQuestions: answers.length, correctCount: correct, incorrectCount: incorrect, unansweredCount: unanswered, obtainedMarks: obtained, totalMarks, percentage: pct, passed: pct >= 60, needsManualReview: false },
    });
  }

  // ENGAGEMENT
  if (url === '/engagement/certificates/mine' && method === 'get') {
    return ok({ success: true, certificates: db.certificates });
  }
  if (url === '/engagement/feedback' && method === 'get') {
    return ok({ success: true, feedback: db.feedback });
  }
  if (url === '/engagement/feedback' && method === 'post') {
    db.feedback.unshift({ _id: `fb-${Date.now()}`, submittedBy: { fullName: currentUser?.fullName || 'Learner' }, ...body, createdAt: new Date().toISOString() });
    saveDb(db);
    return ok({ success: true, message: 'Feedback submitted!' });
  }

  // ADMIN
  if (url === '/admin/analytics' && method === 'get') {
    return ok({
      success: true,
      stats: {
        totalUsers: db.users.length,
        totalTrainees: db.users.filter((u) => u.role === 'trainee').length,
        totalTrainers: db.users.filter((u) => u.role === 'trainer').length,
        pendingApprovals: db.users.filter((u) => u.approvalStatus === 'pending').length,
        totalCourses: db.courses.length,
        activeEnrollments: 11,
        completedCourses: 5,
        totalAssessments: db.assessments.length,
        certificationsIssued: db.certificates.length,
        participationRate: 84,
      },
      charts: {
        monthlyTrends: [
          { month: 'Jul', enrollments: 2, completions: 1 },
          { month: 'Aug', enrollments: 4, completions: 2 },
          { month: 'Sep', enrollments: 6, completions: 3 },
          { month: 'Oct', enrollments: 8, completions: 4 },
          { month: 'Nov', enrollments: 11, completions: 5 },
          { month: 'Dec', enrollments: 14, completions: 7 },
        ],
        userDistribution: [
          { name: 'Trainee', value: db.users.filter((u) => u.role === 'trainee').length },
          { name: 'Trainer', value: db.users.filter((u) => u.role === 'trainer').length },
          { name: 'Admin', value: 1 },
        ],
        coursePopularity: db.courses.map((c) => ({ name: c.title.slice(0, 18), enrollments: c.enrollmentCount })),
        assessmentPerformance: [
          { subject: 'AI', averageScore: 91 },
          { subject: 'Web Dev', averageScore: 84 },
          { subject: 'Cloud', averageScore: 80 },
          { subject: 'Analytics', averageScore: 92 },
        ],
        trainerActivity: INITIAL_TRAINERS.map((t, i) => ({ trainer: t.fullName.split(' ')[0], courses: 2 - (i % 2), learners: 4 - (i % 3) })),
      },
    });
  }

  if (url === '/admin/users' && method === 'get') {
    let users = [...db.users];
    if (params.approvalStatus && params.approvalStatus !== 'All') users = users.filter((u) => u.approvalStatus === params.approvalStatus);
    if (params.search) users = users.filter((u) => norm(u.fullName).includes(norm(params.search)) || norm(u.email).includes(norm(params.search)));
    return ok({ success: true, users });
  }
  if (url.match(/^\/admin\/users\/[^/]+$/) && method === 'put') {
    const id = url.split('/').pop();
    const u = db.users.find((x) => x._id === id);
    if (u) Object.assign(u, body);
    saveDb(db);
    return ok({ success: true, user: u });
  }
  if (url.startsWith('/admin/profiles/') && method === 'get') {
    const role = url.endsWith('trainers') ? 'trainer' : 'trainee';
    return ok({ success: true, profiles: db.users.filter((u) => u.role === role).map((u) => ({ ...u, _id: u._id, user: u, completionPercentage: 78 })) });
  }
  if (url === '/admin/competency/mappings' && method === 'get') {
    return ok({ success: true, mappings: db.competencyMappings });
  }
  if (url === '/admin/competency/recommend' && method === 'get') {
    let mapping = params.subject ? db.competencyMappings.find((m) => norm(m.subject) === norm(params.subject)) : null;
    if (!mapping) {
      mapping = {
        subject: params.subject || 'Custom Query',
        requiredSkills: String(params.skills || params.subject || 'Python').split(',').map((s) => s.trim()).filter(Boolean),
        preferredQualifications: [],
        minExperienceYears: 2,
        relevantCertifications: [],
      };
    }
    return ok({ success: true, mapping, recommendations: computeTrainerRankings(db, mapping) });
  }
  if (url === '/admin/announcements' && method === 'get') {
    return ok({ success: true, announcements: db.announcements });
  }
  if (url === '/admin/achievements' && method === 'get') {
    return ok({ success: true, achievements: db.achievements });
  }
  if (url === '/admin/certificates' && method === 'get') {
    return ok({ success: true, certificates: db.certificates });
  }
  if (url === '/admin/enrollments' && method === 'get') {
    return ok({ success: true, enrollments: db.enrollments.map((e) => ({ ...e, trainee: db.users.find((u) => u._id === e.trainee), course: db.courses.find((c) => c._id === e.course) })) });
  }
  if (url === '/admin/assessments' && method === 'get') {
    return ok({ success: true, assessments: db.assessments.map((a) => ({ ...a, submissionsCount: 3, averageScore: 86, passRate: 88 })) });
  }
  if (url === '/admin/content' && method === 'get') {
    return ok({ success: true, resources: db.resources });
  }

  return ok({ success: true, message: 'Mock response OK' });
};

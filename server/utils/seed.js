require('dotenv').config();
const mongoose = require('mongoose');
const crypto = require('crypto');
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');
const TraineeProfile = require('../models/TraineeProfile');
const TrainerProfile = require('../models/TrainerProfile');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const LearningResource = require('../models/LearningResource');
const Assessment = require('../models/Assessment');
const Question = require('../models/Question');
const AssessmentSubmission = require('../models/AssessmentSubmission');
const Certificate = require('../models/Certificate');
const Feedback = require('../models/Feedback');
const Notification = require('../models/Notification');
const Announcement = require('../models/Announcement');
const Achievement = require('../models/Achievement');
const CompetencyMapping = require('../models/CompetencyMapping');

const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

const seedDatabase = async ({ reset = false } = {}) => {
  if (reset) {
    console.log('[Seed] Clearing existing collections...');
    await Promise.all([
      User.deleteMany({}),
      TraineeProfile.deleteMany({}),
      TrainerProfile.deleteMany({}),
      Course.deleteMany({}),
      Enrollment.deleteMany({}),
      LearningResource.deleteMany({}),
      Assessment.deleteMany({}),
      Question.deleteMany({}),
      AssessmentSubmission.deleteMany({}),
      Certificate.deleteMany({}),
      Feedback.deleteMany({}),
      Notification.deleteMany({}),
      Announcement.deleteMany({}),
      Achievement.deleteMany({}),
      CompetencyMapping.deleteMany({}),
    ]);
  }

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !reset) {
    console.log('[Seed] Database already contains data. Skipping automatic seed.');
    return false;
  }

  console.log('[Seed] Populating demo dataset (1 admin, 5 trainers, 10 trainees, 8 courses, 5 assessments, 10 resources)...');

  // 1) Admin account (configured via env or default dev credentials)
  const admin = await User.create({
    fullName: process.env.ADMIN_NAME || 'Platform Administrator',
    email: process.env.ADMIN_EMAIL || 'admin@capacityconnect.io',
    phone: process.env.ADMIN_PHONE || '+91 90000 00001',
    password: process.env.ADMIN_PASSWORD || 'Admin@123456',
    role: 'admin',
    approvalStatus: 'approved',
    isActive: true,
    isDemo: true,
  });

  // 2) 5 Trainers with distinct skill profiles (demonstrates Competency Mapping clearly!)
  const trainerSpecs = [
    {
      fullName: 'Dr. Ananya Sharma',
      email: 'ananya.sharma@capacityconnect.io',
      phone: '+91 98100 11001',
      designation: 'Principal AI & ML Trainer',
      experienceYears: 9,
      qualifications: [
        { degree: 'Ph.D. in Artificial Intelligence', institution: 'IIT Delhi', year: '2018' },
        { degree: 'M.Tech Computer Science', institution: 'IIT Kanpur', year: '2014' },
      ],
      areasOfExpertise: ['Artificial Intelligence', 'Machine Learning', 'Deep Learning', 'Data Science'],
      technicalSkills: ['Python', 'Machine Learning', 'Deep Learning', 'TensorFlow', 'PyTorch', 'NLP', 'SQL'],
      softSkills: ['Mentoring', 'Curriculum Design', 'Public Speaking'],
      subjectsTaught: ['Artificial Intelligence', 'Machine Learning', 'Data Science'],
      certifications: [
        { title: 'AWS Certified Machine Learning Specialty', issuer: 'Amazon Web Services', year: '2023' },
        { title: 'Deep Learning Specialization', issuer: 'DeepLearning.AI', year: '2021' },
      ],
      bio: 'Researcher and educator with 9 years building applied AI pipelines and training enterprise engineering cohorts.',
    },
    {
      fullName: 'Rohan Verma',
      email: 'rohan.verma@capacityconnect.io',
      phone: '+91 98100 11002',
      designation: 'Lead Full-Stack Instructor',
      experienceYears: 7,
      qualifications: [
        { degree: 'B.Tech Software Engineering', institution: 'NIT Trichy', year: '2017' },
      ],
      areasOfExpertise: ['Full-Stack Web Development', 'Frontend Architecture', 'REST APIs'],
      technicalSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'Express', 'MongoDB', 'TypeScript'],
      softSkills: ['Code Review', 'Agile Coaching', 'Technical Writing'],
      subjectsTaught: ['Web Development', 'JavaScript', 'MERN Stack'],
      certifications: [
        { title: 'Meta Front-End Developer Certificate', issuer: 'Meta', year: '2022' },
        { title: 'MongoDB Certified Developer', issuer: 'MongoDB University', year: '2023' },
      ],
      bio: 'Full-stack architect specializing in scalable React and Node.js applications for high-growth teams.',
    },
    {
      fullName: 'Priya Nair',
      email: 'priya.nair@capacityconnect.io',
      phone: '+91 98100 11003',
      designation: 'Cloud & DevOps Specialist',
      experienceYears: 8,
      qualifications: [
        { degree: 'M.S. Cloud Computing', institution: 'BITS Pilani', year: '2017' },
      ],
      areasOfExpertise: ['Cloud Computing', 'DevOps', 'Site Reliability Engineering'],
      technicalSkills: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'Linux', 'CI/CD', 'Python', 'Monitoring'],
      softSkills: ['Incident Leadership', 'Systems Thinking', 'Collaboration'],
      subjectsTaught: ['Cloud Computing', 'DevOps', 'Cybersecurity Basics'],
      certifications: [
        { title: 'AWS Solutions Architect Professional', issuer: 'Amazon Web Services', year: '2023' },
        { title: 'Certified Kubernetes Administrator (CKA)', issuer: 'CNCF', year: '2022' },
      ],
      bio: 'Cloud practitioner enabling organizations to adopt zero-downtime infrastructure and automated delivery.',
    },
    {
      fullName: 'Vikram Kulkarni',
      email: 'vikram.kulkarni@capacityconnect.io',
      phone: '+91 98100 11004',
      designation: 'Cybersecurity Lead Mentor',
      experienceYears: 10,
      qualifications: [
        { degree: 'M.Tech Information Security', institution: 'IISc Bengaluru', year: '2016' },
      ],
      areasOfExpertise: ['Cybersecurity', 'Ethical Hacking', 'Network Defense', 'GRC'],
      technicalSkills: ['Network Security', 'SIEM', 'OWASP', 'Penetration Testing', 'Linux', 'Cryptography', 'Python'],
      softSkills: ['Risk Communication', 'Workshop Facilitation', 'Analytical Thinking'],
      subjectsTaught: ['Cybersecurity', 'Network Defense'],
      certifications: [
        { title: 'CISSP', issuer: 'ISC2', year: '2021' },
        { title: 'Certified Ethical Hacker (CEH)', issuer: 'EC-Council', year: '2020' },
      ],
      bio: 'Defensive security specialist helping public and private sector teams harden mission-critical systems.',
    },
    {
      fullName: 'Meera Iyer',
      email: 'meera.iyer@capacityconnect.io',
      phone: '+91 98100 11005',
      designation: 'Data Analytics & Leadership Coach',
      experienceYears: 6,
      qualifications: [
        { degree: 'MBA Business Analytics', institution: 'IIM Indore', year: '2019' },
      ],
      areasOfExpertise: ['Data Analytics', 'Product Strategy', 'Leadership & Communication'],
      technicalSkills: ['SQL', 'Power BI', 'Excel', 'Python', 'Data Visualization', 'Tableau', 'Statistics'],
      softSkills: ['Executive Presence', 'Storytelling with Data', 'Stakeholder Management'],
      subjectsTaught: ['Data Analytics', 'Leadership', 'Communication Skills'],
      certifications: [
        { title: 'Google Data Analytics Professional', issuer: 'Google', year: '2022' },
        { title: 'PMP Certification', issuer: 'PMI', year: '2023' },
      ],
      bio: 'Bridges technical analytics with crisp decision-making and leadership communication across cross-functional teams.',
    },
  ];

  const trainers = [];
  for (const spec of trainerSpecs) {
    const user = await User.create({
      fullName: spec.fullName,
      email: spec.email,
      phone: spec.phone,
      password: 'Password@123',
      role: 'trainer',
      approvalStatus: 'approved',
      isActive: true,
      isDemo: true,
    });
    await TrainerProfile.create({
      user: user._id,
      designation: spec.designation,
      experienceYears: spec.experienceYears,
      professionalExperience: `${spec.experienceYears} years delivering enterprise training and technical programs.`,
      qualifications: spec.qualifications,
      areasOfExpertise: spec.areasOfExpertise,
      technicalSkills: spec.technicalSkills,
      softSkills: spec.softSkills,
      subjectsTaught: spec.subjectsTaught,
      certifications: spec.certifications,
      bio: spec.bio,
    });
    trainers.push(user);
  }

  // 3) 10 Trainees (8 approved, 2 pending approval so Admin Approval workflow is live right away!)
  const traineeNames = [
    ['Aarav Mehta', 'aarav.mehta@learner.io', 'approved', ['Python', 'SQL', 'Machine Learning']],
    ['Diya Patel', 'diya.patel@learner.io', 'approved', ['React', 'JavaScript', 'CSS']],
    ['Kabir Rao', 'kabir.rao@learner.io', 'approved', ['Docker', 'Linux', 'AWS']],
    ['Sneha Reddy', 'sneha.reddy@learner.io', 'approved', ['Power BI', 'Excel', 'SQL']],
    ['Arjun Das', 'arjun.das@learner.io', 'approved', ['Network Security', 'Linux', 'Python']],
    ['Neha Gupta', 'neha.gupta@learner.io', 'approved', ['HTML', 'CSS', 'JavaScript', 'Figma']],
    ['Siddharth Joshi', 'siddharth.joshi@learner.io', 'approved', ['Python', 'TensorFlow', 'NLP']],
    ['Ishita Bose', 'ishita.bose@learner.io', 'approved', ['Data Visualization', 'Tableau', 'Communication']],
    ['Karan Malhotra', 'karan.malhotra@learner.io', 'pending', ['JavaScript', 'Node.js']],
    ['Tanvi Desai', 'tanvi.desai@learner.io', 'pending', ['Python', 'Statistics']],
  ];

  const trainees = [];
  for (let i = 0; i < traineeNames.length; i++) {
    const [fullName, email, approvalStatus, skills] = traineeNames[i];
    const user = await User.create({
      fullName,
      email,
      phone: `+91 98200 2200${i}`,
      password: 'Password@123',
      role: 'trainee',
      approvalStatus,
      isActive: true,
      isDemo: true,
    });
    await TraineeProfile.create({
      user: user._id,
      institution: i % 2 === 0 ? 'National Institute of Technology' : 'State University of Engineering',
      qualifications: [
        { degree: 'B.Tech / B.Sc', institution: 'Engineering College', year: '2024', field: 'Computer Science' },
      ],
      workExperience:
        i < 5
          ? [{ role: 'Junior Analyst', organization: 'TechCorp India', duration: '1 Year', description: 'Supported digital transformation projects.' }]
          : [],
      professionalInterests: ['Upskilling', 'Cloud & AI', 'Digital Governance'],
      technicalSkills: skills,
      softSkills: ['Teamwork', 'Problem Solving', 'Communication'],
      careerObjectives: 'Build certified digital capabilities to lead modern technology initiatives.',
    });
    trainees.push(user);
  }

  // 4) 8 Courses
  const courseSpecs = [
    {
      title: 'Applied Artificial Intelligence Foundations',
      description: 'Master supervised learning, neural networks, prompt engineering, and responsible AI deployment through real organizational datasets.',
      trainer: trainers[0]._id,
      category: 'Artificial Intelligence',
      subject: 'Artificial Intelligence',
      difficulty: 'Intermediate',
      duration: '6 Weeks',
      featured: true,
      requiredSkills: ['Python', 'Statistics', 'Machine Learning'],
      learningObjectives: ['Build ML models in Python', 'Evaluate classification metrics', 'Deploy responsible AI solutions'],
      modules: [
        { title: 'AI Landscape & Ethics', durationMinutes: 45, order: 1 },
        { title: 'Supervised Learning Essentials', durationMinutes: 60, order: 2 },
        { title: 'Neural Networks & NLP', durationMinutes: 75, order: 3 },
      ],
    },
    {
      title: 'Modern Full-Stack Web Engineering (MERN)',
      description: 'Design, build, and secure RESTful web applications using MongoDB, Express, React, Vite, and Tailwind CSS.',
      trainer: trainers[1]._id,
      category: 'Web Development',
      subject: 'Web Development',
      difficulty: 'Beginner',
      duration: '8 Weeks',
      featured: true,
      requiredSkills: ['HTML', 'CSS', 'JavaScript'],
      learningObjectives: ['Create responsive React UIs', 'Build authenticated Express APIs', 'Model MongoDB collections'],
      modules: [
        { title: 'React Components & Routing', durationMinutes: 50, order: 1 },
        { title: 'Node & Express REST APIs', durationMinutes: 65, order: 2 },
        { title: 'MongoDB & JWT Security', durationMinutes: 60, order: 3 },
      ],
    },
    {
      title: 'Cloud Infrastructure & Kubernetes Operations',
      description: 'Hands-on training in containerization, CI/CD automation, Infrastructure as Code, and resilient cloud architectures.',
      trainer: trainers[2]._id,
      category: 'Cloud & DevOps',
      subject: 'Cloud Computing',
      difficulty: 'Intermediate',
      duration: '6 Weeks',
      featured: true,
      requiredSkills: ['Linux', 'Docker', 'AWS'],
      learningObjectives: ['Containerize apps with Docker', 'Manage Kubernetes deployments', 'Automate CI/CD workflows'],
      modules: [
        { title: 'Containers & Dockerfiles', durationMinutes: 45, order: 1 },
        { title: 'Kubernetes Core Objects', durationMinutes: 70, order: 2 },
      ],
    },
    {
      title: 'Enterprise Cybersecurity & OWASP Defense',
      description: 'Practical defensive cybersecurity covering threat modeling, OWASP Top 10 mitigation, SIEM monitoring, and incident response.',
      trainer: trainers[3]._id,
      category: 'Cybersecurity',
      subject: 'Cybersecurity',
      difficulty: 'Advanced',
      duration: '5 Weeks',
      featured: true,
      requiredSkills: ['Network Security', 'Linux'],
      learningObjectives: ['Mitigate web vulnerabilities', 'Respond to security incidents', 'Apply zero-trust controls'],
      modules: [
        { title: 'Threat Modeling & OWASP', durationMinutes: 55, order: 1 },
        { title: 'SIEM & Incident Playbooks', durationMinutes: 65, order: 2 },
      ],
    },
    {
      title: 'Data Analytics & Executive Dashboards',
      description: 'Transform raw operational data into persuasive insights with SQL, statistical reasoning, and interactive BI dashboards.',
      trainer: trainers[4]._id,
      category: 'Data Analytics',
      subject: 'Data Analytics',
      difficulty: 'Beginner',
      duration: '4 Weeks',
      featured: true,
      requiredSkills: ['Excel', 'SQL'],
      learningObjectives: ['Write analytical SQL queries', 'Design clear KPI dashboards', 'Present data stories'],
      modules: [
        { title: 'SQL Aggregations & Joins', durationMinutes: 45, order: 1 },
        { title: 'Visual Storytelling & KPIs', durationMinutes: 50, order: 2 },
      ],
    },
    {
      title: 'Deep Learning & NLP Systems',
      description: 'Explore transformers, embeddings, vector retrieval, and fine-tuning strategies for intelligent document platforms.',
      trainer: trainers[0]._id,
      category: 'Artificial Intelligence',
      subject: 'Deep Learning',
      difficulty: 'Advanced',
      duration: '6 Weeks',
      featured: false,
      requiredSkills: ['Python', 'Machine Learning', 'Deep Learning'],
      learningObjectives: ['Understand attention mechanisms', 'Build semantic search systems', 'Monitor model drift'],
      modules: [
        { title: 'Transformers Architecture', durationMinutes: 70, order: 1 },
        { title: 'RAG & Evaluation', durationMinutes: 60, order: 2 },
      ],
    },
    {
      title: 'Frontend Accessibility & Design Systems',
      description: 'Craft inclusive, mobile-first design systems with strong typography, keyboard navigation, and component tokens.',
      trainer: trainers[1]._id,
      category: 'Web Development',
      subject: 'Frontend Engineering',
      difficulty: 'Intermediate',
      duration: '4 Weeks',
      featured: false,
      requiredSkills: ['HTML', 'CSS', 'JavaScript'],
      learningObjectives: ['Build accessible forms', 'Standardize Tailwind tokens', 'Audit WCAG contrast'],
      modules: [
        { title: 'Design Tokens & Layout', durationMinutes: 40, order: 1 },
        { title: 'ARIA & Keyboard UX', durationMinutes: 45, order: 2 },
      ],
    },
    {
      title: 'Digital Leadership & Capacity Building',
      description: 'Equip managers and trainers to lead remote cohorts, coach high-performing teams, and measure training impact.',
      trainer: trainers[4]._id,
      category: 'Leadership',
      subject: 'Leadership',
      difficulty: 'Beginner',
      duration: '3 Weeks',
      featured: true,
      requiredSkills: ['Communication'],
      learningObjectives: ['Align training goals with KPIs', 'Run engaging workshops', 'Coach diverse cohorts'],
      modules: [
        { title: 'Outcome-Driven Training', durationMinutes: 35, order: 1 },
        { title: 'Coaching & Feedback Loops', durationMinutes: 40, order: 2 },
      ],
    },
  ];

  const courses = [];
  for (const spec of courseSpecs) {
    courses.push(await Course.create({ ...spec, status: 'published', isDemo: true }));
  }

  // 5) 10 Learning Resources
  const resourceSpecs = [
    ['Introduction to Machine Learning Pipelines', 'End-to-end overview of data prep, training, and evaluation.', 'Artificial Intelligence', courses[0]._id, trainers[0]._id, 'video', 'https://www.youtube.com/watch?v=aircAruvnKk', 28],
    ['AI Ethics & Governance Handbook (PDF)', 'Structured checklist for fair, transparent organizational AI.', 'Artificial Intelligence', courses[0]._id, trainers[0]._id, 'pdf', 'https://www.nist.gov/itl/ai-risk-management-framework', 0],
    ['React 18 Hooks & Patterns Deck', 'Presentation deck covering hooks, context, and state architecture.', 'Web Development', courses[1]._id, trainers[1]._id, 'ppt', 'https://react.dev/learn', 0],
    ['Building Secure Express APIs Tutorial', 'Walkthrough covering JWT verification, validation, and rate limits.', 'Web Development', courses[1]._id, trainers[1]._id, 'video', 'https://expressjs.com/en/guide/routing.html', 35],
    ['Kubernetes Architecture Cheat Sheet', 'Quick reference covering Pods, Deployments, Services, and Ingress.', 'Cloud Computing', courses[2]._id, trainers[2]._id, 'pdf', 'https://kubernetes.io/docs/concepts/', 0],
    ['Docker Multi-Stage Builds Guide', 'Best practices for slim, secure production container images.', 'Cloud Computing', courses[2]._id, trainers[2]._id, 'study_material', 'https://docs.docker.com/build/building/multi-stage/', 0],
    ['OWASP Top 10 Remediation Workbook', 'Hands-on mitigation guide for common web application risks.', 'Cybersecurity', courses[3]._id, trainers[3]._id, 'doc', 'https://owasp.org/www-project-top-ten/', 0],
    ['SQL Analytics Practice Dataset Notes', 'Sample queries for window functions, CTEs, and retention cohorts.', 'Data Analytics', courses[4]._id, trainers[4]._id, 'study_material', 'https://www.sqltutorial.org/', 0],
    ['Executive KPI Storytelling Slides', 'Visual layout patterns for high-clarity leadership dashboards.', 'Data Analytics', courses[4]._id, trainers[4]._id, 'ppt', 'https://www.tableau.com/learn/articles/data-visualization', 0],
    ['Facilitation Playbook for Modern Trainers', 'Guide to interactive cohorts, live polls, and feedback rituals.', 'Leadership', courses[7]._id, trainers[4]._id, 'reference', 'https://www.td.org/', 0],
  ];

  const resources = [];
  for (const [title, description, subject, course, uploadedBy, contentType, externalUrl, durationMinutes] of resourceSpecs) {
    resources.push(
      await LearningResource.create({
        title,
        description,
        subject,
        course,
        uploadedBy,
        contentType,
        externalUrl,
        storageProvider: 'external',
        durationMinutes,
        isPublished: true,
        viewsCount: Math.floor(Math.random() * 45) + 12,
        downloadsCount: Math.floor(Math.random() * 20) + 4,
        isDemo: true,
      })
    );
  }

  // 6) Enrollments across approved trainees (historical dates so monthly trend chart pops!)
  const enrollmentPairs = [
    [0, 0, 100, 'completed', 120],
    [0, 4, 65, 'active', 40],
    [1, 1, 100, 'completed', 95],
    [1, 6, 45, 'active', 25],
    [2, 2, 80, 'active', 60],
    [2, 3, 40, 'active', 18],
    [3, 4, 100, 'completed', 85],
    [3, 7, 75, 'active', 30],
    [4, 3, 60, 'active', 50],
    [4, 0, 35, 'active', 10],
    [5, 1, 70, 'active', 45],
    [5, 6, 100, 'completed', 75],
    [6, 0, 90, 'active', 35],
    [6, 5, 50, 'active', 12],
    [7, 4, 85, 'active', 20],
    [7, 7, 100, 'completed', 65],
  ];

  const enrollments = [];
  for (const [tIdx, cIdx, pct, status, ago] of enrollmentPairs) {
    const enrolledAt = daysAgo(ago);
    enrollments.push(
      await Enrollment.create({
        trainee: trainees[tIdx]._id,
        course: courses[cIdx]._id,
        completionPercentage: pct,
        status,
        enrolledAt,
        completedAt: status === 'completed' ? daysAgo(Math.max(ago - 20, 2)) : undefined,
        lastAccessedAt: daysAgo(Math.floor(Math.random() * 10)),
        isDemo: true,
      })
    );
  }

  // 7) 5 Assessments (+ 1 Questionnaire) with real questions
  const asmData = [
    {
      title: 'AI Fundamentals MCQ Assessment',
      description: 'Test core concepts in supervised learning, metrics, and neural networks.',
      kind: 'assessment',
      course: courses[0]._id,
      subject: 'Artificial Intelligence',
      createdBy: trainers[0]._id,
      durationMinutes: 20,
      passPercentage: 60,
      maxAttempts: 3,
      deadline: daysFromNow(21),
      status: 'published',
      questions: [
        { questionText: 'Which metric is most informative for a heavily imbalanced binary classification dataset?', questionType: 'mcq', options: ['Accuracy', 'F1-Score', 'Mean Absolute Error', 'R-Squared'], correctOptionIndex: 1, marks: 5 },
        { questionText: 'Overfitting occurs when a model performs well on training data but poorly on unseen data.', questionType: 'true_false', options: ['True', 'False'], correctOptionIndex: 0, marks: 5 },
        { questionText: 'Which algorithm is commonly used for dimensionality reduction?', questionType: 'mcq', options: ['PCA', 'K-Nearest Neighbors', 'Naive Bayes', 'Gradient Boosting'], correctOptionIndex: 0, marks: 5 },
        { questionText: 'What is the role of an activation function in a neural network?', questionType: 'mcq', options: ['Normalize disk storage', 'Introduce non-linearity', 'Sort training rows', 'Encrypt weights'], correctOptionIndex: 1, marks: 5 },
      ],
    },
    {
      title: 'MERN Stack Core Quiz',
      description: 'Evaluate your mastery of React hooks, Express middleware, and MongoDB schemas.',
      kind: 'assessment',
      course: courses[1]._id,
      subject: 'Web Development',
      createdBy: trainers[1]._id,
      durationMinutes: 25,
      passPercentage: 60,
      maxAttempts: 3,
      deadline: daysFromNow(18),
      status: 'published',
      questions: [
        { questionText: 'Which React hook is primarily used for synchronizing side effects?', questionType: 'mcq', options: ['useMemo', 'useEffect', 'useRef', 'useId'], correctOptionIndex: 1, marks: 5 },
        { questionText: 'Which HTTP status code signifies a newly created resource?', questionType: 'mcq', options: ['200', '201', '304', '409'], correctOptionIndex: 1, marks: 5 },
        { questionText: 'JWT tokens should store raw user passwords in their payload.', questionType: 'true_false', options: ['True', 'False'], correctOptionIndex: 1, marks: 5 },
      ],
    },
    {
      title: 'Cloud & Kubernetes Readiness Check',
      description: 'Validate container orchestration and CI/CD fundamentals.',
      kind: 'assessment',
      course: courses[2]._id,
      subject: 'Cloud Computing',
      createdBy: trainers[2]._id,
      durationMinutes: 20,
      passPercentage: 55,
      maxAttempts: 2,
      deadline: daysFromNow(15),
      status: 'published',
      questions: [
        { questionText: 'What is the smallest deployable computing unit in Kubernetes?', questionType: 'mcq', options: ['Node', 'Cluster', 'Pod', 'Namespace'], correctOptionIndex: 2, marks: 5 },
        { questionText: 'Multi-stage Docker builds help reduce final production image size.', questionType: 'true_false', options: ['True', 'False'], correctOptionIndex: 0, marks: 5 },
        { questionText: 'Which object exposes a set of Pods as a stable network service?', questionType: 'mcq', options: ['ConfigMap', 'Service', 'Secret', 'Job'], correctOptionIndex: 1, marks: 5 },
      ],
    },
    {
      title: 'OWASP Security Awareness Exam',
      description: 'Assess defensive practices against injection, broken auth, and misconfigurations.',
      kind: 'assessment',
      course: courses[3]._id,
      subject: 'Cybersecurity',
      createdBy: trainers[3]._id,
      durationMinutes: 20,
      passPercentage: 65,
      maxAttempts: 2,
      deadline: daysFromNow(25),
      status: 'published',
      questions: [
        { questionText: 'Which technique best prevents SQL/NoSQL injection?', questionType: 'mcq', options: ['Parameterized queries & schema validation', 'Longer URLs', 'Disabling HTTPS', 'Client-side alerts'], correctOptionIndex: 0, marks: 5 },
        { questionText: 'Passwords should be hashed using a salted adaptive algorithm like bcrypt.', questionType: 'true_false', options: ['True', 'False'], correctOptionIndex: 0, marks: 5 },
      ],
    },
    {
      title: 'Data Analytics & SQL Checkpoint',
      description: 'Check SQL aggregation, dashboard KPI clarity, and analytical interpretation.',
      kind: 'assessment',
      course: courses[4]._id,
      subject: 'Data Analytics',
      createdBy: trainers[4]._id,
      durationMinutes: 15,
      passPercentage: 60,
      maxAttempts: 3,
      deadline: daysFromNow(30),
      status: 'published',
      questions: [
        { questionText: 'Which SQL clause filters aggregated groups after GROUP BY?', questionType: 'mcq', options: ['WHERE', 'HAVING', 'LIMIT', 'ORDER BY'], correctOptionIndex: 1, marks: 5 },
        { questionText: 'Bar charts are generally easier to compare accurately than pie charts with many slices.', questionType: 'true_false', options: ['True', 'False'], correctOptionIndex: 0, marks: 5 },
      ],
    },
    {
      title: 'Pre-Training Skill Baseline Questionnaire',
      description: 'Mixed questionnaire helping trainers tailor upcoming AI workshop modules.',
      kind: 'questionnaire',
      course: courses[0]._id,
      subject: 'Artificial Intelligence',
      createdBy: trainers[0]._id,
      durationMinutes: 15,
      passPercentage: 0,
      maxAttempts: 1,
      deadline: daysFromNow(28),
      status: 'published',
      questions: [
        { questionText: 'Are you comfortable writing basic Python functions?', questionType: 'true_false', options: ['True', 'False'], correctOptionIndex: 0, marks: 5 },
        { questionText: 'Briefly describe one workflow you hope to improve using AI tools.', questionType: 'short_answer', options: [], marks: 5 },
      ],
    },
  ];

  const assessments = [];
  for (const spec of asmData) {
    const { questions, ...rest } = spec;
    const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);
    const asm = await Assessment.create({ ...rest, totalMarks, isDemo: true });
    await Question.insertMany(questions.map((q, idx) => ({ ...q, assessment: asm._id, order: idx })));
    assessments.push(asm);
  }

  // 8) Sample Submissions so analytics charts and performance pages have real data
  const subRecords = [
    [assessments[0], trainees[0], courses[0], 95, true],
    [assessments[0], trainees[4], courses[0], 70, true],
    [assessments[0], trainees[6], courses[0], 85, true],
    [assessments[1], trainees[1], courses[1], 90, true],
    [assessments[1], trainees[5], courses[1], 75, true],
    [assessments[2], trainees[2], courses[2], 80, true],
    [assessments[3], trainees[4], courses[3], 60, false],
    [assessments[4], trainees[3], courses[4], 92, true],
    [assessments[4], trainees[7], courses[4], 88, true],
  ];

  for (const [asm, trainee, course, pct, passed] of subRecords) {
    const obtained = Math.round((asm.totalMarks * pct) / 100);
    await AssessmentSubmission.create({
      assessment: asm._id,
      trainee: trainee._id,
      course: course._id,
      attemptNumber: 1,
      status: 'submitted',
      answers: [],
      startedAt: daysAgo(15),
      submittedAt: daysAgo(14),
      timeSpentSeconds: 620,
      totalQuestions: 3,
      correctCount: passed ? 3 : 1,
      incorrectCount: passed ? 0 : 2,
      unansweredCount: 0,
      totalMarks: asm.totalMarks,
      obtainedMarks: obtained,
      percentage: pct,
      passed,
      isDemo: true,
    });
  }

  // 9) Certificates for completed learners
  const certRecords = [
    [trainees[0], courses[0], trainers[0].fullName, 95, 'Distinction (A+)'],
    [trainees[1], courses[1], trainers[1].fullName, 90, 'Distinction (A+)'],
    [trainees[3], courses[4], trainers[4].fullName, 92, 'Distinction (A+)'],
    [trainees[7], courses[7], trainers[4].fullName, 88, 'Excellence (A)'],
  ];

  for (let i = 0; i < certRecords.length; i++) {
    const [trainee, course, trainerName, score, grade] = certRecords[i];
    await Certificate.create({
      certificateId: `CC-2026-DEMO0${i + 1}`,
      trainee: trainee._id,
      course: course._id,
      traineeName: trainee.fullName,
      courseTitle: course.title,
      trainerName,
      scorePercentage: score,
      grade,
      issueDate: daysAgo(10 - i * 2),
      verificationCode: crypto.randomBytes(6).toString('hex').toUpperCase(),
      isDemo: true,
    });
  }

  // 10) Sample Feedback
  await Feedback.insertMany([
    { submittedBy: trainees[0]._id, targetType: 'course', course: courses[0]._id, trainer: trainers[0]._id, rating: 5, review: 'Crystal-clear explanations with practical case studies that connected immediately to our projects.', suggestions: 'Add one more live Q&A session on evaluation metrics.', isDemo: true },
    { submittedBy: trainees[1]._id, targetType: 'trainer', course: courses[1]._id, trainer: trainers[1]._id, rating: 5, review: 'Rohan breaks down React and Express concepts cleanly without skipping security fundamentals.', suggestions: 'Include deployment notes for Render/Railway.', isDemo: true },
    { submittedBy: trainees[2]._id, targetType: 'resource', course: courses[2]._id, trainer: trainers[2]._id, resource: resources[4]._id, rating: 4, review: 'The Kubernetes cheat sheet saved hours during our lab sprint.', suggestions: 'Add YAML templates for Ingress.', isDemo: true },
    { submittedBy: trainees[3]._id, targetType: 'course', course: courses[4]._id, trainer: trainers[4]._id, rating: 5, review: 'Executive dashboard examples completely changed how our team reports monthly KPIs.', suggestions: '', isDemo: true },
  ]);

  // 11) Announcements
  await Announcement.insertMany([
    {
      title: 'Q1 Capacity Building Cohort Registrations Open',
      content: 'Enrollments are now open across AI Foundations, Full-Stack MERN, Cloud Operations, and Data Analytics tracks. Complete assessments early to unlock verified certificates.',
      category: 'new_course',
      targetAudience: 'all',
      showOnHomepage: true,
      priority: 'high',
      publishedBy: admin._id,
      isDemo: true,
    },
    {
      title: 'Upcoming Live Assessment Window Notice',
      content: 'All enrolled trainees should review the AI Fundamentals and Cloud Readiness MCQ deadlines inside their dashboard before the close of this month.',
      category: 'examination',
      targetAudience: 'trainee',
      showOnHomepage: true,
      priority: 'urgent',
      publishedBy: admin._id,
      isDemo: true,
    },
    {
      title: 'New Trainer Competency Mapping Engine Live',
      content: 'Administrators can now match subjects to qualified faculty using transparent weighted skill, qualification, experience, and certification scoring.',
      category: 'important',
      targetAudience: 'all',
      showOnHomepage: true,
      priority: 'normal',
      publishedBy: admin._id,
      isDemo: true,
    },
  ]);

  // 12) Achievements
  await Achievement.insertMany([
    {
      title: 'Top Scorer — Applied AI Cohort',
      description: 'Scored 95% on the Applied AI Foundations MCQ assessment and completed all modules ahead of schedule.',
      trainee: trainees[0]._id,
      traineeName: trainees[0].fullName,
      category: 'top_performer',
      metricLabel: '95% Score',
      courseTitle: courses[0].title,
      publishedBy: admin._id,
      achievedAt: daysAgo(5),
      isDemo: true,
    },
    {
      title: 'Full-Stack Certification Milestone',
      description: 'Delivered a production-style MERN portal and earned Distinction certification with a 90% final score.',
      trainee: trainees[1]._id,
      traineeName: trainees[1].fullName,
      category: 'certification_milestone',
      metricLabel: 'Distinction A+',
      courseTitle: courses[1].title,
      publishedBy: admin._id,
      achievedAt: daysAgo(8),
      isDemo: true,
    },
    {
      title: 'Analytics Excellence Award',
      description: 'Transformed departmental reporting metrics into executive dashboards earning a 92% evaluation score.',
      trainee: trainees[3]._id,
      traineeName: trainees[3].fullName,
      category: 'training_excellence',
      metricLabel: '92% Score',
      courseTitle: courses[4].title,
      publishedBy: admin._id,
      achievedAt: daysAgo(12),
      isDemo: true,
    },
  ]);

  // 13) Notifications
  await Notification.insertMany([
    { recipient: admin._id, title: '2 New Users Pending Approval', message: 'Karan Malhotra and Tanvi Desai registered as trainees and are waiting for your review.', category: 'approval', link: '/admin/users', isDemo: true },
    { recipient: trainees[0]._id, title: 'Certificate Issued!', message: 'Your certificate CC-2026-DEMO01 for Applied Artificial Intelligence Foundations is ready to download.', category: 'certificate', link: '/trainee/certificates', isDemo: true },
    { recipient: trainees[0]._id, title: 'New Assessment Available', message: 'Data Analytics & SQL Checkpoint is open. Check your upcoming deadlines.', category: 'assessment', link: '/trainee/assessments', isDemo: true },
    { recipient: trainers[0]._id, title: 'New Enrollment Activity', message: '3 trainees actively progressing through Applied AI Foundations this week.', category: 'enrollment', link: '/trainer/performance', isDemo: true },
  ]);

  // 14) Competency Mappings (Powers the core transparent trainer matching algorithm!)
  await CompetencyMapping.insertMany([
    {
      subject: 'Artificial Intelligence',
      description: 'Faculty readiness criteria for teaching ML, Deep Learning, NLP, and applied AI.',
      requiredSkills: ['Python', 'Machine Learning', 'Deep Learning', 'TensorFlow', 'NLP'],
      preferredQualifications: ['Ph.D', 'M.Tech', 'Artificial Intelligence', 'Computer Science'],
      minExperienceYears: 4,
      relevantCertifications: ['Machine Learning', 'Deep Learning', 'AWS'],
      weights: { skills: 40, qualifications: 25, experience: 20, certifications: 15 },
      createdBy: admin._id,
      isDemo: true,
    },
    {
      subject: 'Full-Stack Web Development',
      description: 'Faculty competency profile for modern React, Node.js, Express, and MongoDB cohorts.',
      requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'MongoDB'],
      preferredQualifications: ['B.Tech', 'Software Engineering', 'Computer Science'],
      minExperienceYears: 3,
      relevantCertifications: ['Meta', 'MongoDB', 'Web'],
      weights: { skills: 40, qualifications: 25, experience: 20, certifications: 15 },
      createdBy: admin._id,
      isDemo: true,
    },
    {
      subject: 'Cloud Computing & DevOps',
      description: 'Competency targets for Kubernetes, Docker, Terraform, AWS, and SRE practices.',
      requiredSkills: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Linux'],
      preferredQualifications: ['M.S.', 'Cloud Computing', 'Computer Science'],
      minExperienceYears: 4,
      relevantCertifications: ['AWS Solutions Architect', 'Kubernetes', 'CKA'],
      weights: { skills: 40, qualifications: 25, experience: 20, certifications: 15 },
      createdBy: admin._id,
      isDemo: true,
    },
    {
      subject: 'Cybersecurity',
      description: 'Suitability benchmarks for defensive security, OWASP mitigation, and incident response.',
      requiredSkills: ['Network Security', 'SIEM', 'OWASP', 'Penetration Testing', 'Cryptography'],
      preferredQualifications: ['M.Tech', 'Information Security'],
      minExperienceYears: 5,
      relevantCertifications: ['CISSP', 'CEH', 'Ethical Hacker'],
      weights: { skills: 40, qualifications: 25, experience: 20, certifications: 15 },
      createdBy: admin._id,
      isDemo: true,
    },
    {
      subject: 'Data Analytics & Visualization',
      description: 'Competency targets for SQL analytics, BI dashboards, and executive storytelling.',
      requiredSkills: ['SQL', 'Power BI', 'Excel', 'Data Visualization', 'Tableau', 'Statistics'],
      preferredQualifications: ['MBA', 'Business Analytics', 'Statistics'],
      minExperienceYears: 3,
      relevantCertifications: ['Google Data Analytics', 'PMP'],
      weights: { skills: 40, qualifications: 25, experience: 20, certifications: 15 },
      createdBy: admin._id,
      isDemo: true,
    },
  ]);

  console.log('[Seed] Completed successfully!');
  console.log('--- DEMO CREDENTIALS (also documented in README.md) ---');
  console.log(`  Admin:   ${admin.email} / ${process.env.ADMIN_PASSWORD || 'Admin@123456'}`);
  console.log('  Trainer: ananya.sharma@capacityconnect.io / Password@123');
  console.log('  Trainee: aarav.mehta@learner.io / Password@123');
  return true;
};

// Allow standalone execution: node utils/seed.js [--reset]
if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      const reset = process.argv.includes('--reset');
      await seedDatabase({ reset });
    } catch (err) {
      console.error('[Seed] Error:', err);
      process.exitCode = 1;
    } finally {
      await disconnectDB();
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    }
  })();
}

module.exports = { seedDatabase };

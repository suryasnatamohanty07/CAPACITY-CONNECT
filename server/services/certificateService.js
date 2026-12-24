const crypto = require('crypto');
const PDFDocument = require('pdfkit');
const Certificate = require('../models/Certificate');
const Enrollment = require('../models/Enrollment');
const Course = require('../models/Course');
const Assessment = require('../models/Assessment');
const AssessmentSubmission = require('../models/AssessmentSubmission');
const { createNotification } = require('../utils/notify');

const computeGrade = (percentage) => {
  if (percentage >= 90) return 'Distinction (A+)';
  if (percentage >= 80) return 'Excellence (A)';
  if (percentage >= 70) return 'Merit (B+)';
  if (percentage >= 60) return 'First Class (B)';
  return 'Pass';
};

/**
 * Checks whether a trainee satisfies course completion and assessment requirements
 * and issues a Certificate document if eligible (idempotent).
 */
const tryIssueCertificate = async ({ traineeId, courseId, traineeName }) => {
  const existing = await Certificate.findOne({ trainee: traineeId, course: courseId });
  if (existing) return existing;

  const enrollment = await Enrollment.findOne({ trainee: traineeId, course: courseId });
  if (!enrollment) return null;

  const course = await Course.findById(courseId).populate('trainer', 'fullName');
  if (!course) return null;

  // Determine published assessments for this course
  const courseAssessments = await Assessment.find({
    course: courseId,
    kind: 'assessment',
    status: 'published',
  });

  let avgScore = 0;
  let allPassed = true;

  if (courseAssessments.length > 0) {
    let scoreSum = 0;
    for (const asm of courseAssessments) {
      const bestSub = await AssessmentSubmission.findOne({
        assessment: asm._id,
        trainee: traineeId,
        status: { $in: ['submitted', 'graded'] },
      }).sort({ percentage: -1 });

      if (!bestSub || !bestSub.passed) {
        allPassed = false;
        break;
      }
      scoreSum += bestSub.percentage;
    }
    avgScore = courseAssessments.length > 0 ? Math.round(scoreSum / courseAssessments.length) : 0;
  } else {
    avgScore = enrollment.completionPercentage >= 100 ? 100 : enrollment.completionPercentage;
  }

  const meetsCompletion = enrollment.completionPercentage >= 100 || enrollment.status === 'completed';
  const meetsPassThreshold = avgScore >= (course.minPassPercentage || 0);

  if (!meetsCompletion || !allPassed || !meetsPassThreshold) {
    return null;
  }

  const certId = `CC-${new Date().getFullYear()}-${crypto
    .randomBytes(3)
    .toString('hex')
    .toUpperCase()}`;
  const verificationCode = crypto.randomBytes(8).toString('hex').toUpperCase();

  const cert = await Certificate.create({
    certificateId: certId,
    trainee: traineeId,
    course: courseId,
    enrollment: enrollment._id,
    traineeName: traineeName || 'Learner',
    courseTitle: course.title,
    trainerName: course.trainer?.fullName || 'Faculty Instructor',
    scorePercentage: avgScore,
    grade: computeGrade(avgScore),
    issueDate: new Date(),
    verificationCode,
  });

  if (enrollment.status !== 'completed') {
    enrollment.status = 'completed';
    enrollment.completionPercentage = 100;
    enrollment.completedAt = new Date();
    await enrollment.save();
  }

  await createNotification({
    recipient: traineeId,
    title: 'Certificate Issued!',
    message: `Congratulations! You earned certificate ${certId} for "${course.title}".`,
    category: 'certificate',
    link: '/trainee/certificates',
  });

  return cert;
};

const streamCertificatePDF = (certificate, res) => {
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: 40,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="Certificate-${certificate.certificateId}.pdf"`
  );

  doc.pipe(res);

  const width = doc.page.width;
  const height = doc.page.height;

  // Warm cream background matching brand aesthetic
  doc.rect(0, 0, width, height).fill('#FFF8E7');

  // Outer charcoal border
  doc.lineWidth(14).strokeColor('#1D1E1B').rect(24, 24, width - 48, height - 48).stroke();
  // Inner emerald accent border
  doc.lineWidth(2.5).strokeColor('#3AA17E').rect(42, 42, width - 84, height - 84).stroke();

  // Corner accent bars
  doc.rect(42, 42, 85, 8).fill('#F58A1F');
  doc.rect(width - 127, 42, 85, 8).fill('#4F8FC9');
  doc.rect(42, height - 50, 85, 8).fill('#4F8FC9');
  doc.rect(width - 127, height - 50, 85, 8).fill('#F58A1F');

  // Header brand badge
  doc
    .fontSize(13)
    .fillColor('#3AA17E')
    .font('Helvetica-Bold')
    .text('CAPACITY CONNECT  •  DIGITAL LEARNING & CAPACITY BUILDING PLATFORM', 0, 84, {
      align: 'center',
    });

  // Main title
  doc
    .fontSize(38)
    .fillColor('#1D1E1B')
    .font('Helvetica-Bold')
    .text('CERTIFICATE OF COMPLETION', 0, 124, { align: 'center' });

  doc
    .fontSize(13)
    .fillColor('#57534E')
    .font('Helvetica')
    .text('THIS PROUDLY CERTIFIES THAT', 0, 184, { align: 'center', characterSpacing: 2 });

  // Recipient name
  doc
    .fontSize(34)
    .fillColor('#1D1E1B')
    .font('Helvetica-Bold')
    .text(certificate.traineeName.toUpperCase(), 60, 218, { align: 'center', width: width - 120 });

  // Decorative divider
  doc.moveTo(width / 2 - 170, 266).lineTo(width / 2 + 170, 266).lineWidth(2).strokeColor('#F58A1F').stroke();

  doc
    .fontSize(13)
    .fillColor('#44403C')
    .font('Helvetica')
    .text('has successfully completed the training program', 0, 286, { align: 'center' });

  // Course Title
  doc
    .fontSize(22)
    .fillColor('#232D5E')
    .font('Helvetica-Bold')
    .text(`"${certificate.courseTitle}"`, 80, 314, { align: 'center', width: width - 160 });

  // Score & Grade badge text
  doc
    .fontSize(13)
    .fillColor('#2F9E73')
    .font('Helvetica-Bold')
    .text(`Score: ${certificate.scorePercentage}%   |   Grade: ${certificate.grade}`, 0, 360, {
      align: 'center',
    });

  // Footer columns
  const footerY = 445;
  doc.moveTo(100, footerY).lineTo(270, footerY).lineWidth(1).strokeColor('#1D1E1B').stroke();
  doc
    .fontSize(11)
    .fillColor('#1D1E1B')
    .font('Helvetica-Bold')
    .text(certificate.trainerName || 'Faculty Instructor', 100, footerY + 8, {
      width: 170,
      align: 'center',
    });
  doc
    .fontSize(9)
    .fillColor('#57534E')
    .font('Helvetica')
    .text('Course Trainer', 100, footerY + 24, { width: 170, align: 'center' });

  // Center certificate seal box
  doc.circle(width / 2, footerY + 4, 34).fill('#1D1E1B');
  doc.circle(width / 2, footerY + 4, 28).strokeColor('#F9B932').lineWidth(2).stroke();
  doc
    .fontSize(9)
    .fillColor('#FFF1CE')
    .font('Helvetica-Bold')
    .text('VERIFIED', width / 2 - 28, footerY - 4, { width: 56, align: 'center' });
  doc
    .fontSize(7)
    .fillColor('#3AA17E')
    .text('CERTIFIED', width / 2 - 28, footerY + 8, { width: 56, align: 'center' });

  // Right date & signature
  doc.moveTo(width - 270, footerY).lineTo(width - 100, footerY).lineWidth(1).strokeColor('#1D1E1B').stroke();
  const formattedDate = new Date(certificate.issueDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  doc
    .fontSize(11)
    .fillColor('#1D1E1B')
    .font('Helvetica-Bold')
    .text(formattedDate, width - 270, footerY + 8, { width: 170, align: 'center' });
  doc
    .fontSize(9)
    .fillColor('#57534E')
    .font('Helvetica')
    .text('Date of Issue', width - 270, footerY + 24, { width: 170, align: 'center' });

  // Verification footer bar
  doc
    .fontSize(9)
    .fillColor('#57534E')
    .font('Helvetica')
    .text(
      `Certificate ID: ${certificate.certificateId}   •   Verification Code: ${certificate.verificationCode}`,
      0,
      height - 76,
      { align: 'center' }
    );

  doc.end();
};

module.exports = { tryIssueCertificate, streamCertificatePDF, computeGrade };

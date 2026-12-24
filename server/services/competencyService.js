/**
 * Transparent Weighted Trainer Competency Mapping Engine
 *
 * Weights (configurable per subject mapping; default total = 100%):
 * - Skills match:           40%
 * - Qualifications match:   25%
 * - Professional experience:20%
 * - Relevant certifications:15%
 *
 * All scores are deterministically computed from real trainer profile records.
 */

const normalizeToken = (str) =>
  String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const tokenMatches = (candidateList, target) => {
  const normTarget = normalizeToken(target);
  if (!normTarget) return false;
  return candidateList.some((cand) => {
    const normCand = normalizeToken(cand);
    if (!normCand) return false;
    return (
      normCand === normTarget ||
      normCand.includes(normTarget) ||
      normTarget.includes(normCand)
    );
  });
};

const scoreTrainerForMapping = (trainerUser, profile, mapping) => {
  const weights = {
    skills: Number(mapping.weights?.skills ?? 40),
    qualifications: Number(mapping.weights?.qualifications ?? 25),
    experience: Number(mapping.weights?.experience ?? 20),
    certifications: Number(mapping.weights?.certifications ?? 15),
  };

  const weightSum =
    weights.skills + weights.qualifications + weights.experience + weights.certifications || 100;

  // Gather trainer data cleanly
  const trainerSkills = [
    ...(profile?.technicalSkills || []),
    ...(profile?.areasOfExpertise || []),
    ...(profile?.subjectsTaught || []),
    ...(profile?.softSkills || []),
  ];

  const trainerQualificationStrings = (profile?.qualifications || []).map(
    (q) => `${q.degree || ''} ${q.institution || ''}`
  );
  const trainerBioText = [
    profile?.bio || '',
    profile?.professionalExperience || '',
    ...trainerQualificationStrings,
  ].join(' ');

  const trainerCertStrings = (profile?.certifications || []).map(
    (c) => `${c.title || ''} ${c.issuer || ''}`
  );

  // 1) Skills match (40%)
  const requiredSkills = (mapping.requiredSkills || []).filter(Boolean);
  const matchedSkills = [];
  const missingSkills = [];

  for (const skill of requiredSkills) {
    if (tokenMatches(trainerSkills, skill) || normalizeToken(trainerBioText).includes(normalizeToken(skill))) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }
  const skillRatio = requiredSkills.length > 0 ? matchedSkills.length / requiredSkills.length : 0;

  // 2) Qualifications match (25%)
  const preferredQuals = (mapping.preferredQualifications || []).filter(Boolean);
  const matchedQualifications = [];
  if (preferredQuals.length > 0) {
    for (const qual of preferredQuals) {
      if (
        tokenMatches(trainerQualificationStrings, qual) ||
        tokenMatches(trainerSkills, qual) ||
        normalizeToken(trainerBioText).includes(normalizeToken(qual))
      ) {
        matchedQualifications.push(qual);
      }
    }
  }
  let qualRatio = 0;
  if (preferredQuals.length > 0) {
    qualRatio = matchedQualifications.length / preferredQuals.length;
    // Partial credit for holding formal degrees when keywords differ
    if (qualRatio === 0 && trainerQualificationStrings.length > 0) qualRatio = 0.25;
  } else {
    qualRatio = trainerQualificationStrings.length > 0 ? 0.8 : 0.2;
  }

  // 3) Experience score (20%)
  const years = Number(profile?.experienceYears || 0);
  const minYears = Math.max(Number(mapping.minExperienceYears || 1), 1);
  // Scales smoothly up to 1.0 at minYears * 2 (or at least minYears)
  const expRatio = Math.min(years / (minYears * 1.5), 1);

  // 4) Relevant certifications (15%)
  const targetCerts = (mapping.relevantCertifications || []).filter(Boolean);
  const matchedCertifications = [];
  if (targetCerts.length > 0) {
    for (const cert of targetCerts) {
      if (tokenMatches(trainerCertStrings, cert)) {
        matchedCertifications.push(cert);
      }
    }
  }
  let certRatio = 0;
  if (targetCerts.length > 0) {
    certRatio = matchedCertifications.length / targetCerts.length;
    if (certRatio === 0 && trainerCertStrings.length > 0) certRatio = 0.2;
  } else {
    certRatio = Math.min(trainerCertStrings.length / 2, 1);
  }

  // Subject taught bonus awareness in explanation
  const teachesSubject = tokenMatches(profile?.subjectsTaught || [], mapping.subject);

  const skillPoints = (skillRatio * weights.skills * 100) / weightSum;
  const qualPoints = (qualRatio * weights.qualifications * 100) / weightSum;
  const expPoints = (expRatio * weights.experience * 100) / weightSum;
  const certPoints = (certRatio * weights.certifications * 100) / weightSum;

  const suitabilityScore = Math.round(
    Math.min(100, skillPoints + qualPoints + expPoints + certPoints)
  );

  // Human-readable recommendation explanation
  const reasons = [];
  if (matchedSkills.length > 0) {
    reasons.push(
      `Matches ${matchedSkills.length}/${requiredSkills.length || matchedSkills.length} required skills (${matchedSkills.slice(0, 4).join(', ')})`
    );
  } else if (requiredSkills.length > 0) {
    reasons.push('No direct overlap with the required core skills');
  }
  if (matchedQualifications.length > 0) {
    reasons.push(`holds relevant qualification keywords (${matchedQualifications.join(', ')})`);
  }
  if (years > 0) {
    reasons.push(`${years} year${years === 1 ? '' : 's'} of experience (target: ${minYears}+)`);
  }
  if (matchedCertifications.length > 0) {
    reasons.push(`certified in ${matchedCertifications.join(', ')}`);
  }
  if (teachesSubject) {
    reasons.push(`actively teaches ${mapping.subject}`);
  }

  const tier =
    suitabilityScore >= 75
      ? 'Highly Recommended'
      : suitabilityScore >= 50
        ? 'Good Fit'
        : suitabilityScore >= 25
          ? 'Partial Fit'
          : 'Low Match';

  return {
    trainerId: trainerUser._id,
    trainerName: trainerUser.fullName,
    email: trainerUser.email,
    avatarUrl: profile?.profilePhotoUrl || trainerUser.avatarUrl || '',
    designation: profile?.designation || 'Trainer',
    expertise: profile?.areasOfExpertise || [],
    subjectsTaught: profile?.subjectsTaught || [],
    experienceYears: years,
    suitabilityScore,
    tier,
    breakdown: {
      skills: Math.round(skillPoints * 10) / 10,
      qualifications: Math.round(qualPoints * 10) / 10,
      experience: Math.round(expPoints * 10) / 10,
      certifications: Math.round(certPoints * 10) / 10,
    },
    weights,
    matchedSkills,
    missingSkills,
    matchedQualifications,
    matchedCertifications,
    explanation: reasons.length > 0 ? reasons.join('; ') + '.' : 'Insufficient profile data for detailed match.',
  };
};

module.exports = { scoreTrainerForMapping };

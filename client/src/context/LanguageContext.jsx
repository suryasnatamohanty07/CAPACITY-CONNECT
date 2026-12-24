import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../services/supabaseClient';

const LanguageContext = createContext(null);

export const LANGUAGES = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'or', label: 'Odia', native: 'ଓଡ଼ିଆ' },
];

const DICT = {
  en: {
    overview: 'Overview',
    courses: 'Courses',
    exploreCourses: 'Explore Courses',
    myProfile: 'My Profile',
    notifications: 'Notifications',
    settings: 'Settings',
    welcomeBack: 'Welcome back',
    aiAssistant: 'AI Learning Assistant',
    skillGap: 'AI Skill Gap Analyzer',
    roadmap: 'AI Learning Roadmap',
    readiness: 'Career Readiness',
    interview: 'AI Mock Interview',
    portfolio: 'Skill Portfolio',
    gamification: 'XP & Badges',
    certificates: 'Certificates',
    courseGen: 'AI Course Generator',
    quizGen: 'AI Quiz Generator',
    sessions: 'Training Sessions',
    attendance: 'Attendance (QR)',
    discussions: 'Discussions',
    demandPrediction: 'AI Demand Prediction',
    effectiveness: 'Training Effectiveness',
    dropoutRisk: 'Dropout Risk Detection',
    smartScheduling: 'Smart Scheduling',
    resourcesMgr: 'Resource Manager',
    reports: 'Reports & Export',
    searchPlaceholder: 'Search courses, skills, sessions...',
    signOut: 'Sign Out',
    aiConfigNotice: 'AI API Key Not Configured',
  },
  hi: {
    overview: 'अवलोकन',
    courses: 'पाठ्यक्रम',
    exploreCourses: 'पाठ्यक्रम खोजें',
    myProfile: 'मेरी प्रोफ़ाइल',
    notifications: 'सूचनाएँ',
    settings: 'सेटिंग्स',
    welcomeBack: 'वापसी पर स्वागत है',
    aiAssistant: 'एआई लर्निंग सहायक',
    skillGap: 'कौशल अंतर विश्लेषण',
    roadmap: 'एआई लर्निंग रोडमैप',
    readiness: 'करियर तैयारी स्कोर',
    interview: 'एआई मॉक इंटरव्यू',
    portfolio: 'स्किल पोर्टफोलियो',
    gamification: 'एक्सपी और बैज',
    certificates: 'प्रमाण पत्र',
    courseGen: 'एआई कोर्स जनरेटर',
    quizGen: 'एआई क्विज़ जनरेटर',
    sessions: 'प्रशिक्षण सत्र',
    attendance: 'उपस्थिति (QR)',
    discussions: 'चर्चा मंच',
    demandPrediction: 'मांग पूर्वानुमान',
    effectiveness: 'प्रशिक्षण प्रभावशीलता',
    dropoutRisk: 'ड्रॉपआउट जोखिम पहचान',
    smartScheduling: 'स्मार्ट शेड्यूलिंग',
    resourcesMgr: 'संसाधन प्रबंधन',
    reports: 'रिपोर्ट और निर्यात',
    searchPlaceholder: 'पाठ्यक्रम, कौशल खोजें...',
    signOut: 'साइन आउट',
    aiConfigNotice: 'AI API कुंजी कॉन्फ़िगर नहीं है',
  },
  or: {
    overview: 'ସମୀକ୍ଷା',
    courses: 'ପାଠ୍ୟକ୍ରମ',
    exploreCourses: 'ପାଠ୍ୟକ୍ରମ ଖୋଜନ୍ତୁ',
    myProfile: 'ମୋ ପ୍ରୋଫାଇଲ୍',
    notifications: 'ବିଜ୍ଞପ୍ତି',
    settings: 'ସେଟିଂସ୍',
    welcomeBack: 'ପୁନଃ ସ୍ୱାଗତ',
    aiAssistant: 'ଏଆଇ ଶିକ୍ଷଣ ସହାୟକ',
    skillGap: 'ଦକ୍ଷତା ବ୍ୟବଧାନ ବିଶ୍ଳେଷଣ',
    roadmap: 'ଏଆଇ ଲର୍ଣ୍ଣିଂ ରୋଡମ୍ୟାପ୍',
    readiness: 'କ୍ୟାରିଅର୍ ପ୍ରସ୍ତୁତି',
    interview: 'ଏଆଇ ମକ୍ ଇଣ୍ଟରଭ୍ୟୁ',
    portfolio: 'ସ୍କିଲ୍ ପୋର୍ଟଫୋଲିଓ',
    gamification: 'ଏକ୍ସପି ଓ ବ୍ୟାଜ୍',
    certificates: 'ପ୍ରମାଣପତ୍ର',
    courseGen: 'ଏଆଇ କୋର୍ସ ଜେନେରେଟର୍',
    quizGen: 'ଏଆଇ କ୍ୱିଜ୍ ଜେନେରେଟର୍',
    sessions: 'ପ୍ରଶିକ୍ଷଣ ଅଧିବେଶନ',
    attendance: 'ଉପସ୍ଥାନ (QR)',
    discussions: 'ଆଲୋଚନା',
    demandPrediction: 'ଚାହିଦା ପୂର୍ବାନୁମାନ',
    effectiveness: 'ପ୍ରଶିକ୍ଷଣ ପ୍ରଭାବଶୀଳତା',
    dropoutRisk: 'ଡ୍ରପଆଉଟ୍ ବିପଦ ଚିହ୍ନଟ',
    smartScheduling: 'ସ୍ମାର୍ଟ ସେଡ୍ୟୁଲିଂ',
    resourcesMgr: 'ସମ୍ବଳ ପରିଚାଳନା',
    reports: 'ରିପୋର୍ଟ ଓ ଏକ୍ସପୋର୍ଟ',
    searchPlaceholder: 'ପାଠ୍ୟକ୍ରମ ଖୋଜନ୍ତୁ...',
    signOut: 'ସାଇନ୍ ଆଉଟ୍',
    aiConfigNotice: 'AI API କି ସେଟ୍ ହୋଇନାହିଁ',
  },
};

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => localStorage.getItem('cc_lang') || 'en');

  const setLanguage = async (code) => {
    const valid = ['en', 'hi', 'or'].includes(code) ? code : 'en';
    setLanguageState(valid);
    localStorage.setItem('cc_lang', valid);
    // Persist to Supabase profile if signed in
    try {
      if (supabase) {
        const { data } = await supabase.auth.getUser();
        if (data?.user?.id) {
          await supabase
            .from('profiles')
            .update({ preferred_language: valid })
            .eq('auth_user_id', data.user.id);
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = (key, fallback) => DICT[language]?.[key] || DICT.en[key] || fallback || key;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, languages: LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) return { language: 'en', setLanguage: () => {}, t: (k, f) => f || k, languages: LANGUAGES };
  return ctx;
}

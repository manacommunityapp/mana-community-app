import { useState } from 'react';

export type EducationLocale = 'en' | 'te' | 'hi' | 'ta' | 'kn' | 'mr';

export const EDUCATION_LOCALES: { code: EducationLocale; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'te', label: 'తెలుగు' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ta', label: 'தமிழ்' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
  { code: 'mr', label: 'मराठी' },
];

const MESSAGES: Record<EducationLocale, Record<string, string>> = {
  en: {
    title: 'Mana Education',
    subtitle: 'Schools, colleges, universities, attendance, fees, digital diary, and campus ecosystem.',
    overview: 'Overview',
    students: 'Students',
    attendance: 'Attendance',
    academics: 'Academics & LMS',
    fees: 'Fees & ledger',
    campus: 'Campus & payroll',
    family: 'Family & Diary',
    groups: 'Parent groups',
    career: 'Alumni & jobs',
    ecosystem: 'Sports, Events & Gallery',
    applyNow: 'Apply for Admission',
    publicMicrosite: 'Public Micro-site',
    registerTickets: 'Register / Book Tickets',
    digitalDiary: 'Digital Diary',
    eventGallery: 'Event Gallery',
    saasModules: 'SaaS Module Feature Gating',
    coursesOffered: 'Courses & Academic Programs',
    upcomingEvents: 'Annual Day, Cultural & Campus Events',
    sportsTournaments: 'Inter-School & College Sports',
    acknowledge: 'Parent Acknowledge',
  },
  te: {
    title: 'మన ఎడ్యుకేషన్',
    subtitle: 'పాఠశాలలు, కళాశాలలు, హాజరు, ఫీజులు, డిజిటల్ డైరీ మరియు క్యాంపస్ వేదిక.',
    overview: 'అవలోకనం',
    students: 'విద్యార్థులు',
    attendance: 'హాజరు',
    academics: 'విద్య & LMS',
    fees: 'ఫీజులు & లెడ్జర్',
    campus: 'క్యాంపస్ & వేతనాలు',
    family: 'కుటుంబం & డైరీ',
    groups: 'తల్లిదండ్రుల సమూహాలు',
    career: 'పూర్వ విద్యార్థులు & ఉద్యోగాలు',
    ecosystem: 'క్రీడలు, ఈవెంట్లు & గ్యాలరీ',
    applyNow: 'ప్రవేశానికి దరఖాస్తు చేయండి',
    publicMicrosite: 'పబ్లిక్ మైక్రో-సైట్',
    registerTickets: 'టికెట్లు బుక్ చేయండి',
    digitalDiary: 'డిజిటల్ డైరీ',
    eventGallery: 'ఈవెంట్ గ్యాలరీ',
    saasModules: 'SaaS మాడ్యూల్ ఫీచర్ గేటింగ్',
    coursesOffered: 'కోర్సులు & విద్యా కార్యక్రమాలు',
    upcomingEvents: 'వార్షికోత్సవం & సాంస్కృతిక కార్యక్రమాలు',
    sportsTournaments: 'ఇంటర్-స్కూల్ & కాలేజ్ క్రీడలు',
    acknowledge: 'తల్లిదండ్రుల సంతకం',
  },
  hi: {
    title: 'मना एजुकेशन',
    subtitle: 'स्कूल, कॉलेज, विश्वविद्यालय, उपस्थिति, शुल्क, डिजिटल डायरी और कैंपस इकोसिस्टम।',
    overview: 'अवलोकन',
    students: 'विद्यार्थी',
    attendance: 'उपस्थिति',
    academics: 'शिक्षा व LMS',
    fees: 'शुल्क व बहीखाता',
    campus: 'कैंपस व वेतन',
    family: 'परिवार व डायरी',
    groups: 'अभिभावक समूह',
    career: 'पूर्व छात्र व प्लेसमेंट',
    ecosystem: 'खेल, इवेंट्स व गैलरी',
    applyNow: 'प्रवेश के लिए आवेदन करें',
    publicMicrosite: 'पब्लिक माइक्रो-साइट',
    registerTickets: 'टिकट बुक करें',
    digitalDiary: 'डिजिटल डायरी',
    eventGallery: 'इवेंट गैलरी',
    saasModules: 'SaaS मॉड्यूल फीचर गेटिंग',
    coursesOffered: 'पाठ्यक्रम और शैक्षणिक कार्यक्रम',
    upcomingEvents: 'वार्षिकोत्सव एवं सांस्कृतिक कार्यक्रम',
    sportsTournaments: 'अंतर-विद्यालय एवं कॉलेज खेल',
    acknowledge: 'अभिभावक स्वीकृति',
  },
  ta: {
    title: 'மனா கல்வி',
    subtitle: 'பள்ளிகள், கல்லூரிகள், வருகைப்பதிவு, கட்டணங்கள், டிஜிட்டல் டைரி மற்றும் வளாகம்.',
    overview: 'கண்ணோட்டம்',
    students: 'மாணவர்கள்',
    attendance: 'வருகைப்பதிவு',
    academics: 'கல்வி & LMS',
    fees: 'கட்டணங்கள்',
    campus: 'வளாகம் & சம்பளம்',
    family: 'குடும்பம் & டைரி',
    groups: 'பெற்றோர் குழுக்கள்',
    career: 'முன்னாள் மாணவர்கள்',
    ecosystem: 'விளையாட்டு & நிகழ்வுகள்',
    applyNow: 'சேர்க்கைக்கு விண்ணப்பிக்கவும்',
    publicMicrosite: 'பொது மைக்ரோ-தளம்',
    registerTickets: 'டிக்கெட் முன்பதிவு',
    digitalDiary: 'டிஜிட்டல் டைரி',
    eventGallery: 'நிகழ்வு காட்சியகம்',
    saasModules: 'SaaS தொகுதி கட்டுப்பாடு',
    coursesOffered: 'பாடப்பிரிவுகள்',
    upcomingEvents: 'ஆண்டு விழா & கலாச்சார நிகழ்வுகள்',
    sportsTournaments: 'பள்ளி & கல்லூரி விளையாட்டுகள்',
    acknowledge: 'பெற்றோர் ஒப்புதல்',
  },
  kn: {
    title: 'ಮನ ಶಿಕ್ಷಣ',
    subtitle: 'ಶಾಲೆಗಳು, ಕಾಲೇಜುಗಳು, ಹಾಜರಾತಿ, ಶುಲ್ಕಗಳು, ಡಿಜಿಟಲ್ ಡೈರಿ ಮತ್ತು ಕ್ಯಾಂಪಸ್.',
    overview: 'ಅವಲೋಕನ',
    students: 'ವಿದ್ಯಾರ್ಥಿಗಳು',
    attendance: 'ಹಾಜರಾತಿ',
    academics: 'ಶಿಕ್ಷಣ & LMS',
    fees: 'ಶುಲ್ಕಗಳು',
    campus: 'ಕ್ಯಾಂಪಸ್ & ವೇತನ',
    family: 'ಕುಟುಂಬ & ಡೈರಿ',
    groups: 'ಪೋಷಕರ ಗುಂಪುಗಳು',
    career: 'ಹಳೆಯ ವಿದ್ಯಾರ್ಥಿಗಳು',
    ecosystem: 'ಕ್ರೀಡೆ & ಕಾರ್ಯಕ್ರಮಗಳು',
    applyNow: 'ಪ್ರವೇಶಕ್ಕಾಗಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ',
    publicMicrosite: 'ಸಾರ್ವಜನಿಕ ಮೈಕ್ರೋ-ಸೈಟ್',
    registerTickets: 'ಟಿಕೆಟ್ ಕಾಯ್ದಿರಿಸಿ',
    digitalDiary: 'ಡಿಜಿಟಲ್ ಡೈರಿ',
    eventGallery: 'ಕಾರ್ಯಕ್ರಮ ಗ್ಯಾಲರಿ',
    saasModules: 'SaaS ಮಾಡ್ಯೂಲ್ ನಿಯಂತ್ರಣ',
    coursesOffered: 'ಕೋರ್ಸ್‌ಗಳು',
    upcomingEvents: 'ವಾರ್ಷಿಕೋತ್ಸವ & ಸಾಂಸ್ಕೃತಿಕ ಕಾರ್ಯಕ್ರಮಗಳು',
    sportsTournaments: 'ಅಂತರ-ಶಾಲಾ ಕ್ರೀಡೆಗಳು',
    acknowledge: 'ಪೋಷಕರ ಸಹಿ',
  },
  mr: {
    title: 'मना एज्युकेशन',
    subtitle: 'शाळा, महाविद्यालये, हजेरी, शुल्क, डिजिटल डायरी आणि कॅम्पस.',
    overview: 'आढावा',
    students: 'विद्यार्थी',
    attendance: 'हजेरी',
    academics: 'शिक्षण व LMS',
    fees: 'शुल्क व खाते',
    campus: 'कॅम्पस व वेतन',
    family: 'कुटुंब व डायरी',
    groups: 'पालक गट',
    career: 'माजी विद्यार्थी',
    ecosystem: 'क्रीडा व कार्यक्रम',
    applyNow: 'प्रवेशासाठी अर्ज करा',
    publicMicrosite: 'पब्लिक मायक्रो-साइट',
    registerTickets: 'तिकिटे बुक करा',
    digitalDiary: 'डिजिटल डायरी',
    eventGallery: 'कार्यक्रम गॅलरी',
    saasModules: 'SaaS मॉड्यूल नियंत्रण',
    coursesOffered: 'अभ्यासक्रम',
    upcomingEvents: 'वार्षिक स्नेहसंमेलन व सांस्कृतिक कार्यक्रम',
    sportsTournaments: 'आंतरशालेय क्रीडा स्पर्धा',
    acknowledge: 'पालक स्वाक्षरी',
  },
};

const STORAGE_KEY = 'mana_education_locale';

export function useEducationI18n() {
  const [locale, setLocaleState] = useState<EducationLocale>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) as EducationLocale | null;
      if (saved && saved in MESSAGES) return saved;
    } catch {
      // ignore SSR/private-mode storage errors
    }
    return 'en';
  });

  const setLocale = (next: EducationLocale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  const t = (key: string) => MESSAGES[locale]?.[key] ?? MESSAGES.en[key] ?? key;

  return { locale, setLocale, t };
}

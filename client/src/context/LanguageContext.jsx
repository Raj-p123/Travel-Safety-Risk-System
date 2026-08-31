import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

const LanguageContext = createContext(null);

const STORAGE_KEY = 'safroute_lang';

export const DEFAULT_POPULAR_LANG_CODES = ['en', 'hi', 'ne'];

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', flag: '🇳🇵' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', flag: '🇵🇹' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', flag: '🇨🇳' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', flag: '🇸🇦' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', flag: '🇧🇩' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', flag: '🇰🇷' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', flag: '🇹🇷' },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', flag: '🇳🇱' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', flag: '🇹🇭' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', flag: '🇮🇩' }
];

const translations = {
  en: {
    // Navigation
    nav_dashboard: 'Dashboard',
    nav_search: 'Search Destination',
    nav_risk: 'Risk Dashboard',
    nav_trips: 'My Trips',
    nav_alerts: 'Alerts & Notifications',
    nav_saved: 'Saved Places',
    nav_emergency: 'Emergency Contacts',
    nav_report: 'Report an Issue',
    nav_profile: 'Profile',
    nav_settings: 'Settings',
    nav_admin: 'Admin Control',
    nav_logout: 'Logout',

    // Topbar & Header
    search_placeholder: 'Search destinations, alerts, trips...',
    search_language_placeholder: 'Search language...',
    no_language_found: 'No language found',
    popular_languages: 'Popular Languages',
    all_languages: 'Languages',
    tooltip_language: 'Change Language',
    tooltip_dark_mode: 'Switch to Dark Mode',
    tooltip_light_mode: 'Switch to Light Mode',
    notifications: 'Notifications',

    // Profile Page
    profile_badge: 'Identity & Account',
    profile_title: 'Traveler Profile Management',
    profile_subtitle:
      'View and manage your personal traveler identity, emergency contacts, and travel preferences.',
    edit_profile: 'Edit Profile',
    save_changes: 'Save Changes',
    cancel: 'Cancel',
    saving: 'Saving Changes...',
    upload_photo: 'Photo',
    remove_photo: 'Remove',
    verified_traveler: 'Verified Traveler',
    platform_admin: 'Platform Administrator',
    personal_info_title: 'Personal & Contact Information',
    emergency_contact_title: 'Designated Emergency Contact',
    travel_preferences_title: 'Travel Style & Preferences',
    traveler_bio_title: 'Traveler Bio & Notes',
    full_name: 'Full Name',
    registered_email: 'Registered Email Address',
    phone_number: 'Contact Phone Number',
    country: 'Country of Residence',
    date_of_birth: 'Date of Birth',
    gender: 'Gender',
    address: 'Residential / Mailing Address',
    emergency_name: 'Contact Name',
    emergency_relation: 'Relationship',
    emergency_phone: 'Emergency Phone Number',
    travel_preferences: 'Travel Preferences & Styles',
    bio: 'Traveler Bio & Medical / Dietary Notes',
    read_only_badge: 'Read Only',
    editing_mode_badge: 'Editing Mode',
    email_protected_note:
      'Registered email cannot be changed directly for account security.',
    emergency_help_text:
      'This contact is immediately referenced during active disaster warnings or safety escalations.',

    // Common
    loading: 'Loading...',
    success: 'Success',
    error: 'Error',
    active: 'Active',
    view: 'View',
    select_gender: 'Select Gender',
    gender_male: 'Male',
    gender_female: 'Female',
    gender_other: 'Other',
    gender_prefer_not_to_say: 'Prefer not to say',
    footer_text: 'Travel Safety Risk Prediction System'
  },

  hi: {
    // Navigation
    nav_dashboard: 'डैशबोर्ड',
    nav_search: 'गंतव्य खोजें',
    nav_risk: 'जोखिम डैशबोर्ड',
    nav_trips: 'मेरी यात्राएं',
    nav_alerts: 'अलर्ट और सूचनाएं',
    nav_saved: 'सहेजे गए स्थान',
    nav_emergency: 'आपातकालीन संपर्क',
    nav_report: 'समस्या दर्ज करें',
    nav_profile: 'प्रोफ़ाइल',
    nav_settings: 'सेटिंग्स',
    nav_admin: 'व्यवस्थापक नियंत्रण',
    nav_logout: 'लॉग आउट',

    // Topbar & Header
    search_placeholder: 'गंतव्य, अलर्ट या यात्राएं खोजें...',
    search_language_placeholder: 'भाषा खोजें...',
    no_language_found: 'कोई भाषा नहीं मिली',
    popular_languages: 'लोकप्रिय भाषाएं',
    all_languages: 'भाषाएं',
    tooltip_language: 'भाषा बदलें',
    tooltip_dark_mode: 'डार्क मोड चालू करें',
    tooltip_light_mode: 'लाइट मोड चालू करें',
    notifications: 'सूचनाएं',

    // Profile Page
    profile_badge: 'पहचान और खाता',
    profile_title: 'यात्री प्रोफ़ाइल प्रबंधन',
    profile_subtitle:
      'अपनी व्यक्तिगत यात्री पहचान, आपातकालीन संपर्क और यात्रा प्राथमिकताएं देखें और प्रबंधित करें।',
    edit_profile: 'प्रोफ़ाइल संपादित करें',
    save_changes: 'परिवर्तन सहेजें',
    cancel: 'रद्द करें',
    saving: 'सहेज रहा है...',
    upload_photo: 'फ़ोटो',
    remove_photo: 'हटाएं',
    verified_traveler: 'सत्यापित यात्री',
    platform_admin: 'प्लेटफ़ॉर्म व्यवस्थापक',
    personal_info_title: 'व्यक्तिगत और संपर्क जानकारी',
    emergency_contact_title: 'निर्दिष्ट आपातकालीन संपर्क',
    travel_preferences_title: 'यात्रा शैली और प्राथमिकताएं',
    traveler_bio_title: 'यात्री परिचय और नोट्स',
    full_name: 'पूरा नाम',
    registered_email: 'पंजीकृत ईमेल पता',
    phone_number: 'संपर्क फ़ोन नंबर',
    country: 'निवास का देश',
    date_of_birth: 'जन्म तिथि',
    gender: 'लिंग',
    address: 'आवासीय / डाक पता',
    emergency_name: 'संपर्क का नाम',
    emergency_relation: 'संबंध',
    emergency_phone: 'आपातकालीन फ़ोन नंबर',
    travel_preferences: 'यात्रा प्राथमिकताएं और शैलियां',
    bio: 'यात्री परिचय व मेडिकल/आहार नोट्स',
    read_only_badge: 'केवल पढ़ने के लिए',
    editing_mode_badge: 'संपादन मोड',
    email_protected_note:
      'खाता सुरक्षा के लिए पंजीकृत ईमेल को सीधे नहीं बदला जा सकता।',
    emergency_help_text:
      'सक्रिय आपदा चेतावनियों या सुरक्षा अलर्ट के दौरान इस संपर्क को तुरंत देखा जाता है।',

    // Common
    loading: 'लोड हो रहा है...',
    success: 'सफलता',
    error: 'त्रुटि',
    active: 'सक्रिय',
    view: 'देखें',
    select_gender: 'लिंग चुनें',
    gender_male: 'पुरुष',
    gender_female: 'महिला',
    gender_other: 'अन्य',
    gender_prefer_not_to_say: 'बताना नहीं चाहते',
    footer_text: 'यात्रा सुरक्षा जोखिम भविष्यवाणी प्रणाली'
  },

  ne: {
    // Navigation
    nav_dashboard: 'ड्यासबोर्ड',
    nav_search: 'गन्तव्य खोज्नुहोस्',
    nav_risk: 'जोखिम ड्यासबोर्ड',
    nav_trips: 'मेरा यात्राहरू',
    nav_alerts: 'सूचना तथा चेतावनी',
    nav_saved: 'सुरक्षित ठाउँहरू',
    nav_emergency: 'आपतकालीन सम्पर्क',
    nav_report: 'समस्या रिपोर्ट गर्नुहोस्',
    nav_profile: 'प्रोफाइल',
    nav_settings: 'सेटिङहरू',
    nav_admin: 'प्रशासक नियन्त्रण',
    nav_logout: 'लग आउट',

    // Topbar & Header
    search_placeholder: 'गन्तव्य, सूचना वा यात्रा खोज्नुहोस्...',
    search_language_placeholder: 'भाषा खोज्नुहोस्...',
    no_language_found: 'कुनै भाषा भेटिएन',
    popular_languages: 'लोकप्रिय भाषाहरू',
    all_languages: 'भाषाहरू',
    tooltip_language: 'भाषा परिवर्तन गर्नुहोस्',
    tooltip_dark_mode: 'डार्क मोड खोल्नुहोस्',
    tooltip_light_mode: 'लाइट मोड खोल्नुहोस्',
    notifications: 'सूचनाहरू',

    // Profile Page
    profile_badge: 'पहचान र खाता',
    profile_title: 'यात्री प्रोफाइल व्यवस्थापन',
    profile_subtitle:
      'तपाईंको व्यक्तिगत यात्री पहिचान, आपतकालीन सम्पर्क र यात्रा प्राथमिकताहरू प्रबन्ध गर्नुहोस्।',
    edit_profile: 'प्रोफाइल सम्पादन गर्नुहोस्',
    save_changes: 'परिवर्तनहरू सुरक्षित गर्नुहोस्',
    cancel: 'रद्द गर्नुहोस्',
    saving: 'सुरक्षित गर्दै...',
    upload_photo: 'फोटो',
    remove_photo: 'हटाउनुहोस्',
    verified_traveler: 'प्रमाणित यात्री',
    platform_admin: 'प्लेटफर्म प्रशासक',
    personal_info_title: 'व्यक्तिगत तथा सम्पर्क जानकारी',
    emergency_contact_title: 'निर्दिष्ट आपतकालीन सम्पर्क',
    travel_preferences_title: 'यात्रा शैली तथा प्राथमिकताहरू',
    traveler_bio_title: 'यात्री परिचय तथा टिपोट',
    full_name: 'पूरा नाम',
    registered_email: 'दर्ता गरिएको इमेल ठेगाना',
    phone_number: 'सम्पर्क फोन नम्बर',
    country: 'बसोबास गर्ने देश',
    date_of_birth: 'जन्म मिति',
    gender: 'लिङ्ग',
    address: 'बसोबास गर्ने ठेगाना',
    emergency_name: 'सम्पर्क व्यक्तिको नाम',
    emergency_relation: 'सम्बन्ध',
    emergency_phone: 'आपतकालीन फोन नम्बर',
    travel_preferences: 'यात्रा प्राथमिकताहरू',
    bio: 'यात्री परिचय तथा स्वास्थ्य टिपोट',
    read_only_badge: 'हेर्न मात्र मिल्ने',
    editing_mode_badge: 'सम्पादन मोड',
    email_protected_note: 'सुरक्षाका कारण दर्ता गरिएको इमेल परिवर्तन गर्न मिल्दैन।',
    emergency_help_text:
      'कुनै विपद् वा सुरक्षा जोखिमको समयमा यो सम्पर्क नम्बर प्रयोग गरिनेछ।',

    // Common
    loading: 'लोड हुँदैछ...',
    success: 'सफलता',
    error: 'त्रुटि',
    active: 'सक्रिय',
    view: 'हेर्नुहोस्',
    select_gender: 'लिङ्ग छान्नुहोस्',
    gender_male: 'पुरुष',
    gender_female: 'महिला',
    gender_other: 'अन्य',
    gender_prefer_not_to_say: 'उल्लेख गर्न नचाहने',
    footer_text: 'यात्रा सुरक्षा जोखिम पूर्वानुमान प्रणाली'
  },

  es: {
    nav_dashboard: 'Panel Principal',
    nav_search: 'Buscar Destino',
    nav_risk: 'Panel de Riesgo',
    nav_trips: 'Mis Viajes',
    nav_alerts: 'Alertas y Notificaciones',
    nav_saved: 'Lugares Guardados',
    nav_emergency: 'Contactos de Emergencia',
    nav_report: 'Informar Problema',
    nav_profile: 'Perfil',
    nav_settings: 'Configuración',
    nav_admin: 'Control de Administrador',
    nav_logout: 'Cerrar Sesión',
    search_placeholder: 'Buscar destinos, alertas, viajes...',
    search_language_placeholder: 'Buscar idioma...',
    no_language_found: 'No se encontró ningún idioma',
    popular_languages: 'Idiomas Populares',
    all_languages: 'Idiomas',
    tooltip_language: 'Cambiar Idioma',
    tooltip_dark_mode: 'Activar Modo Oscuro',
    tooltip_light_mode: 'Activar Modo Claro',
    notifications: 'Notificaciones',
    profile_badge: 'Identidad y Cuenta',
    profile_title: 'Gestión de Perfil de Viajero',
    profile_subtitle:
      'Vea y administre su identidad de viajero, contactos de emergencia y preferencias.',
    edit_profile: 'Editar Perfil',
    save_changes: 'Guardar Cambios',
    cancel: 'Cancelar',
    saving: 'Guardando Cambios...',
    upload_photo: 'Foto',
    remove_photo: 'Eliminar',
    verified_traveler: 'Viajero Verificado',
    platform_admin: 'Administrador de Plataforma',
    personal_info_title: 'Información Personal y de Contacto',
    emergency_contact_title: 'Contacto de Emergencia Designado',
    travel_preferences_title: 'Estilo y Preferencias de Viaje',
    traveler_bio_title: 'Biografía del Viajero y Notas',
    full_name: 'Nombre Completo',
    registered_email: 'Correo Registrado',
    phone_number: 'Número de Teléfono',
    country: 'País de Residencia',
    date_of_birth: 'Fecha de Nacimiento',
    gender: 'Género',
    address: 'Dirección Residencial / Postal',
    emergency_name: 'Nombre de Contacto',
    emergency_relation: 'Parentesco / Relación',
    emergency_phone: 'Teléfono de Emergencia',
    travel_preferences: 'Preferencias de Viaje',
    bio: 'Biografía y Notas Médicas',
    read_only_badge: 'Solo Lectura',
    editing_mode_badge: 'Modo de Edición',
    email_protected_note:
      'El correo registrado no se puede cambiar directamente por seguridad.',
    emergency_help_text:
      'Este contacto se consulta de inmediato durante advertencias de desastres o alertas de seguridad.',
    loading: 'Cargando...',
    success: 'Éxito',
    error: 'Error',
    active: 'Activo',
    view: 'Ver',
    select_gender: 'Seleccionar Género',
    gender_male: 'Masculino',
    gender_female: 'Femenino',
    gender_other: 'Otro',
    gender_prefer_not_to_say: 'Prefiero no decirlo',
    footer_text: 'Sistema de Predicción de Riesgos de Seguridad en Viajes'
  },

  fr: {
    nav_dashboard: 'Tableau de Bord',
    nav_search: 'Rechercher Destination',
    nav_risk: 'Tableau des Risques',
    nav_trips: 'Mes Voyages',
    nav_alerts: 'Alertes et Notifications',
    nav_saved: 'Lieux Enregistrés',
    nav_emergency: "Contacts d'Urgence",
    nav_report: 'Signaler un Problème',
    nav_profile: 'Profil',
    nav_settings: 'Paramètres',
    nav_admin: 'Administration',
    nav_logout: 'Déconnexion',
    search_placeholder: 'Rechercher des destinations, alertes, voyages...',
    search_language_placeholder: 'Rechercher une langue...',
    no_language_found: 'Aucune langue trouvée',
    popular_languages: 'Langues Populaires',
    all_languages: 'Langues',
    tooltip_language: 'Changer de Langue',
    tooltip_dark_mode: 'Passer en Mode Sombre',
    tooltip_light_mode: 'Passer en Mode Clair',
    notifications: 'Notifications',
    profile_badge: 'Identité et Compte',
    profile_title: 'Gestion du Profil Voyageur',
    profile_subtitle:
      'Consultez et gérez votre identité, vos contacts d’urgence et vos préférences.',
    edit_profile: 'Modifier le Profil',
    save_changes: 'Enregistrer les Modifications',
    cancel: 'Annuler',
    saving: 'Enregistrement en cours...',
    upload_photo: 'Photo',
    remove_photo: 'Supprimer',
    verified_traveler: 'Voyageur Vérifié',
    platform_admin: 'Administrateur de la Plateforme',
    personal_info_title: 'Informations Personnelles et Coordonnées',
    emergency_contact_title: "Contact d'Urgence Désigné",
    travel_preferences_title: 'Style et Préférences de Voyage',
    traveler_bio_title: 'Biographie et Notes Médicales',
    full_name: 'Nom Complet',
    registered_email: 'Adresse E-mail Enregistrée',
    phone_number: 'Numéro de Téléphone',
    country: 'Pays de Résidence',
    date_of_birth: 'Date de Naissance',
    gender: 'Genre',
    address: 'Adresse de Résidence / Postale',
    emergency_name: 'Nom du Contact',
    emergency_relation: 'Lien de Parenté',
    emergency_phone: "Téléphone d'Urgence",
    travel_preferences: 'Préférences de Voyage',
    bio: 'Biographie et Notes Médicales',
    read_only_badge: 'Lecture Seule',
    editing_mode_badge: 'Mode Édition',
    email_protected_note:
      "L'e-mail ne peut pas être modifié directement pour des raisons de sécurité.",
    emergency_help_text:
      "Ce contact est immédiatement consulté en cas d'alerte de sécurité critique.",
    loading: 'Chargement...',
    success: 'Succès',
    error: 'Erreur',
    active: 'Actif',
    view: 'Voir',
    select_gender: 'Sélectionner le Genre',
    gender_male: 'Homme',
    gender_female: 'Femme',
    gender_other: 'Autre',
    gender_prefer_not_to_say: 'Préfère ne pas répondre',
    footer_text: 'Système de Prédiction des Risques de Voyage'
  },

  ja: {
    nav_dashboard: 'ダッシュボード',
    nav_search: '目的地検索',
    nav_risk: 'リスク管理',
    nav_trips: 'マイ旅行',
    nav_alerts: '安全警報・通知',
    nav_saved: '保存した場所',
    nav_emergency: '緊急連絡先',
    nav_report: '問題を報告',
    nav_profile: 'プロフィール',
    nav_settings: '設定',
    nav_admin: '管理者コントロール',
    nav_logout: 'ログアウト',
    search_placeholder: '目的地、警報、旅行を検索...',
    search_language_placeholder: '言語を検索...',
    no_language_found: '該当する言語が見つかりません',
    popular_languages: '人気の言語',
    all_languages: '言語一覧',
    tooltip_language: '言語の変更',
    tooltip_dark_mode: 'ダークモードに切替',
    tooltip_light_mode: 'ライトモードに切替',
    notifications: '通知',
    profile_badge: '身元とアカウント',
    profile_title: '旅行者プロフィール管理',
    profile_subtitle: '旅行者情報、緊急連絡先、旅行の好みを管理します。',
    edit_profile: 'プロフィール編集',
    save_changes: '変更を保存',
    cancel: 'キャンセル',
    saving: '保存中...',
    upload_photo: '写真',
    remove_photo: '削除',
    verified_traveler: '認証済み旅行者',
    platform_admin: 'プラットフォーム管理者',
    personal_info_title: '個人情報・連絡先',
    emergency_contact_title: '指定緊急連絡先',
    travel_preferences_title: '旅行スタイルと好み',
    traveler_bio_title: '自己紹介とメモ',
    full_name: '氏名',
    registered_email: '登録メールアドレス',
    phone_number: '電話番号',
    country: '居住国',
    date_of_birth: '生年月日',
    gender: '性別',
    address: '住所',
    emergency_name: '緊急連絡先氏名',
    emergency_relation: '続柄・関係',
    emergency_phone: '緊急電話番号',
    travel_preferences: '旅行スタイル・好み',
    bio: '自己紹介・医療/食事メモ',
    read_only_badge: '閲覧専用',
    editing_mode_badge: '編集中',
    email_protected_note: 'セキュリティ保護のため、登録メールアドレスは直接変更できません。',
    emergency_help_text: '緊急事態または災害発生時に直ちに参照されます。',
    loading: '読み込み中...',
    success: '成功',
    error: 'エラー',
    active: '有効',
    view: '表示',
    select_gender: '性別を選択',
    gender_male: '男性',
    gender_female: '女性',
    gender_other: 'その他',
    gender_prefer_not_to_say: '回答しない',
    footer_text: 'SafeRoute 旅行安全リスク予測システム'
  }
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved && (translations[saved] || SUPPORTED_LANGUAGES.some((l) => l.code === saved))
      ? saved
      : 'en';
  });

  const setLanguage = useCallback((langCode) => {
    if (SUPPORTED_LANGUAGES.some((l) => l.code === langCode)) {
      setLanguageState(langCode);
      localStorage.setItem(STORAGE_KEY, langCode);
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('lang', langCode);
      }
    }
  }, []);

  const t = useCallback(
    (key, fallback = '') => {
      const currentDict = translations[language] || translations.en;
      if (currentDict && currentDict[key] !== undefined) {
        return currentDict[key];
      }
      if (translations.en && translations.en[key] !== undefined) {
        return translations.en[key];
      }
      return fallback || key;
    },
    [language]
  );

  const currentLanguageMeta = useMemo(() => {
    return (
      SUPPORTED_LANGUAGES.find((item) => item.code === language) ||
      SUPPORTED_LANGUAGES[0]
    );
  }, [language]);

  const value = useMemo(
    () => ({
      language,
      currentLanguageMeta,
      setLanguage,
      t,
      supportedLanguages: SUPPORTED_LANGUAGES,
      defaultPopularLangCodes: DEFAULT_POPULAR_LANG_CODES
    }),
    [language, currentLanguageMeta, setLanguage, t]
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

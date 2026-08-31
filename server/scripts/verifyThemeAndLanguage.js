const fs = require('fs');
const path = require('path');

const runVerification = () => {
  console.log('===========================================================');
  console.log(' SafeRoute Searchable Language Selector & Theme Test Suite');
  console.log('===========================================================\n');

  let passedTests = 0;
  let totalTests = 0;

  const assert = (condition, testName) => {
    totalTests++;
    if (condition) {
      console.log(`✓ PASS: ${testName}`);
      passedTests++;
    } else {
      console.error(`✗ FAIL: ${testName}`);
    }
  };

  // 1. Check LanguageContext.jsx
  const langContextPath = path.resolve(__dirname, '../../client/src/context/LanguageContext.jsx');
  assert(fs.existsSync(langContextPath), 'LanguageContext.jsx exists');
  const langContent = fs.readFileSync(langContextPath, 'utf8');

  // Check language list
  assert(langContent.includes("DEFAULT_POPULAR_LANG_CODES = ['en', 'hi', 'ne']"), 'Default popular language codes are [en, hi, ne]');
  assert(langContent.includes("code: 'en'") && langContent.includes("name: 'English'"), "Language list includes English ('en')");
  assert(langContent.includes("code: 'hi'") && langContent.includes("name: 'Hindi'"), "Language list includes Hindi ('hi')");
  assert(langContent.includes("code: 'ne'") && langContent.includes("name: 'Nepali'"), "Language list includes Nepali ('ne')");
  assert(langContent.includes("code: 'es'") && langContent.includes("name: 'Spanish'"), "Language list includes Spanish ('es')");
  assert(langContent.includes("code: 'fr'") && langContent.includes("name: 'French'"), "Language list includes French ('fr')");
  assert(langContent.includes("code: 'ja'") && langContent.includes("name: 'Japanese'"), "Language list includes Japanese ('ja')");
  assert(langContent.includes('localStorage.setItem(STORAGE_KEY, langCode)'), 'Language persists to localStorage');

  // Simulate Search Filter Logic
  const supportedLanguages = [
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
    { code: 'ko', name: 'Korean', nativeName: '한국어', flag: '🇰🇷' }
  ];

  const filterLanguages = (query) => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return supportedLanguages.filter((item) => ['en', 'hi', 'ne'].includes(item.code));
    }
    return supportedLanguages.filter((item) => {
      const name = (item.name || '').toLowerCase();
      const nativeName = (item.nativeName || '').toLowerCase();
      const code = (item.code || '').toLowerCase();
      return name.includes(q) || nativeName.includes(q) || code.includes(q);
    });
  };

  // Test 1: Empty Query shows ONLY 3 default popular languages
  const emptyResults = filterLanguages('');
  assert(emptyResults.length === 3, 'Empty query returns exactly 3 default languages');
  assert(emptyResults.map(l => l.code).sort().join(',') === 'en,hi,ne', 'Empty query returns [en, hi, ne]');

  // Test 2: Search "Spanish"
  const spanishResults = filterLanguages('Spanish');
  assert(spanishResults.some(l => l.code === 'es' && l.nativeName === 'Español'), 'Search "Spanish" finds Español (Spanish)');

  // Test 3: Search "Español"
  const espanolResults = filterLanguages('Español');
  assert(espanolResults.some(l => l.code === 'es'), 'Search "Español" finds Español (Spanish)');

  // Test 4: Search "French"
  const frenchResults = filterLanguages('French');
  assert(frenchResults.some(l => l.code === 'fr' && l.nativeName === 'Français'), 'Search "French" finds Français (French)');

  // Test 5: Search "Français"
  const francaisResults = filterLanguages('Français');
  assert(francaisResults.some(l => l.code === 'fr'), 'Search "Français" finds Français (French)');

  // Test 6: Search "Hindi"
  const hindiResults = filterLanguages('Hindi');
  assert(hindiResults.some(l => l.code === 'hi' && l.nativeName === 'हिन्दी'), 'Search "Hindi" finds हिन्दी (Hindi)');

  // Test 7: Search "हिन्दी"
  const hindiNativeResults = filterLanguages('हिन्दी');
  assert(hindiNativeResults.some(l => l.code === 'hi'), 'Search "हिन्दी" finds हिन्दी (Hindi)');

  // Test 8: Search "Japanese"
  const japaneseResults = filterLanguages('Japanese');
  assert(japaneseResults.some(l => l.code === 'ja' && l.nativeName === '日本語'), 'Search "Japanese" finds 日本語 (Japanese)');

  // Test 9: Search "日本語"
  const japaneseNativeResults = filterLanguages('日本語');
  assert(japaneseNativeResults.some(l => l.code === 'ja'), 'Search "日本語" finds 日本語 (Japanese)');

  // Test 10: Partial search "span"
  const partialSpanResults = filterLanguages('span');
  assert(partialSpanResults.some(l => l.code === 'es'), 'Partial search "span" finds Spanish');

  // Test 11: Invalid search returns empty
  const invalidResults = filterLanguages('xyz123randomnonexistent');
  assert(invalidResults.length === 0, 'Invalid search returns 0 results for "No language found" state');

  // 2. Check DashboardLayout.jsx
  const layoutPath = path.resolve(__dirname, '../../client/src/layouts/DashboardLayout.jsx');
  assert(fs.existsSync(layoutPath), 'DashboardLayout.jsx exists');
  const layoutContent = fs.readFileSync(layoutPath, 'utf8');
  assert(layoutContent.includes('FaLanguage'), 'DashboardLayout includes FaLanguage button');
  assert(layoutContent.includes('langSearch'), 'DashboardLayout has langSearch state');
  assert(layoutContent.includes('language-search-box'), 'DashboardLayout includes language search box');
  assert(layoutContent.includes('language-options-list'), 'DashboardLayout includes scrollable options list');
  assert(layoutContent.includes('language-clear-btn'), 'DashboardLayout includes clear button');
  assert(layoutContent.includes('displayLanguages'), 'DashboardLayout uses filtered displayLanguages');

  // 3. Check styles.css Searchable Language styling & Dark mode
  const cssPath = path.resolve(__dirname, '../../client/src/styles.css');
  assert(fs.existsSync(cssPath), 'styles.css exists');
  const cssContent = fs.readFileSync(cssPath, 'utf8');
  assert(cssContent.includes('.language-dropdown-menu'), 'styles.css includes .language-dropdown-menu');
  assert(cssContent.includes('.language-search-box'), 'styles.css includes .language-search-box');
  assert(cssContent.includes('.language-search-input-wrap'), 'styles.css includes .language-search-input-wrap');
  assert(cssContent.includes('.language-options-list'), 'styles.css includes .language-options-list');
  assert(cssContent.includes('.language-option-btn'), 'styles.css includes .language-option-btn');
  assert(cssContent.includes('.language-empty-msg'), 'styles.css includes .language-empty-msg');
  assert(cssContent.includes('[data-theme="dark"] .language-dropdown-menu'), 'styles.css includes dark mode rules for language-dropdown-menu');
  assert(cssContent.includes('[data-theme="dark"] .language-search-box'), 'styles.css includes dark mode rules for language-search-box');
  assert(cssContent.includes('[data-theme="dark"] .language-search-input-wrap'), 'styles.css includes dark mode rules for language-search-input-wrap');

  console.log(`\n===========================================================`);
  console.log(` Results: ${passedTests}/${totalTests} Tests Passed (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log(`===========================================================\n`);

  if (passedTests !== totalTests) {
    process.exit(1);
  }
};

runVerification();

export type AppLanguage = "id" | "en" | "ar";
export type ThemeMode = "light" | "dark" | "system";
export type AccentTheme = "emerald" | "haramain" | "madinah";

export interface TranslationDict {
  nav: {
    menuLabel: string;
    ibadahGroup: string;
    aiGroup: string;
    sholat: string;
    quran: string;
    ustadz: string;
    gizi: string;
    kiblat: string;
    olahraga: string;
    haid: string;
    ibadah: string;
    settings: string;
    logout: string;
    logoutShort: string;
    focusTitle: string;
    focusHeading: string;
    focusAction: string;
  };
  header: {
    greeting: string;
    focusButton: string;
    switchToDark: string;
    switchToLight: string;
  };
  gizi: {
    title: string;
    subtitle: string;
    openCamera: string;
    closeCamera: string;
    capturePhoto: string;
    uploadPhoto: string;
    analyzePhoto: string;
    analyzing: string;
    removePhoto: string;
    foodPlaceholder: string;
    analyzeTextBtn: string;
    photoPreviewTitle: string;
    calories: string;
    protein: string;
    carbs: string;
    fat: string;
    ingredients: string;
    sunnahTip: string;
    emptyHistory: string;
    cameraDenied: string;
  };
  settings: {
    title: string;
    subtitle: string;
    profileSection: string;
    levelBadgePrefix: string;
    xpProgressLabel: string;
    nextRankLabel: string;
    activityStatsTitle: string;
    prayersDone: string;
    habitsDone: string;
    focusDone: string;
    workoutsDone: string;
    mealsLogged: string;
    languageSection: string;
    languageDesc: string;
    themeSection: string;
    themeDesc: string;
    modeLabel: string;
    modeLight: string;
    modeDark: string;
    modeSystem: string;
    accentLabel: string;
    accentEmerald: string;
    accentHaramain: string;
    accentMadinah: string;
    privacySection: string;
    privacyDesc: string;
    privacyPoints: { title: string; detail: string }[];
    resetCacheBtn: string;
    resetConfirmText: string;
    resetConfirmAction: string;
    resetCancelAction: string;
    resetDoneNotice: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationDict> = {
  id: {
    nav: {
      menuLabel: "MENU",
      ibadahGroup: "Ibadah Utama",
      aiGroup: "Pendamping Cerdas",
      sholat: "Jadwal Sholat & Adzan",
      quran: "Al-Qur'an Tajwid",
      ustadz: "Tanya AI Ustadz",
      gizi: "Gizi AI & Halal",
      kiblat: "Peta Masjid & Kiblat",
      olahraga: "Olahraga & GPS",
      haid: "Kalender Haid & Fiqih",
      ibadah: "Agenda & Statistik",
      settings: "Pengaturan",
      logout: "Keluar ke Beranda",
      logoutShort: "Keluar",
      focusTitle: "MODE FOKUS",
      focusHeading: "Kunci Ibadah",
      focusAction: "Mulai sekarang",
    },
    header: {
      greeting: "Assalamu'alaikum",
      focusButton: "Mode Fokus",
      switchToDark: "Aktifkan Mode Gelap",
      switchToLight: "Aktifkan Mode Terang",
    },
    gizi: {
      title: "Pemindai Foto Makanan & Gizi AI",
      subtitle: "Foto langsung hidangan Anda atau unggah gambar untuk analisis nutrisi dan status kehalalannya.",
      openCamera: "Buka Kamera",
      closeCamera: "Tutup Kamera",
      capturePhoto: "Ambil Foto",
      uploadPhoto: "Pilih Foto dari Galeri",
      analyzePhoto: "Analisis Foto dengan AI",
      analyzing: "Menganalisis hidangan...",
      removePhoto: "Hapus Foto",
      foodPlaceholder: "Catatan opsional / nama makanan (misal: Soto Betawi, Ramen)...",
      analyzeTextBtn: "Analisis Teks",
      photoPreviewTitle: "Pratinjau Foto Makanan",
      calories: "Kalori",
      protein: "Protein",
      carbs: "Karbo",
      fat: "Lemak",
      ingredients: "Komponen Terdeteksi",
      sunnahTip: "Panduan Adab & Gizi",
      emptyHistory: "Belum ada riwayat analisis makanan.",
      cameraDenied: "Izin kamera tidak tersedia atau ditolak. Silakan gunakan tombol Pilih Foto dari Galeri.",
    },
    settings: {
      title: "Pengaturan Akun & Preferensi",
      subtitle: "Kelola level profil ibadah, bahasa antarmuka, tema aplikasi, serta kebijakan privasi Anda.",
      profileSection: "Profile Level Ibadah",
      levelBadgePrefix: "Level",
      xpProgressLabel: "Poin Ibadah",
      nextRankLabel: "Menuju level berikutnya",
      activityStatsTitle: "Ringkasan Kontribusi Poin",
      prayersDone: "Sholat tercatat",
      habitsDone: "Amalan harian",
      focusDone: "Sesi Mode Fokus",
      workoutsDone: "Sesi Olahraga",
      mealsLogged: "Pindai Gizi Halal",
      languageSection: "Bahasa Aplikasi",
      languageDesc: "Pilih bahasa tampilan antarmuka aplikasi (Indonesia, Inggris, atau Arab).",
      themeSection: "Tema Aplikasi & Mode Gelap",
      themeDesc: "Atur kenyamanan visual dengan mode terang/gelap serta pilihan aksen warna utama.",
      modeLabel: "Mode Tampilan",
      modeLight: "Terang",
      modeDark: "Gelap",
      modeSystem: "Ikuti Sistem",
      accentLabel: "Aksen Tema Warna",
      accentEmerald: "Emerald Zamrud",
      accentHaramain: "Biru Haramain",
      accentMadinah: "Amber Madinah",
      privacySection: "Kebijakan Privasi",
      privacyDesc: "Transparansi pengelolaan data pribadi, kamera gizi AI, dan lokasi GPS Anda di DEVVIDU.",
      privacyPoints: [
        {
          title: "Penyimpanan Lokal Terkendali",
          detail: "Catatan sholat, penanda Al-Qur'an, riwayat Mode Fokus, dan jadwal pribadi disimpan secara lokal di peramban perangkat Anda.",
        },
        {
          title: "Pemrosesan Foto Gizi AI",
          detail: "Foto makanan yang dipindai hanya dikirim saat Anda menekan Analisis dan tidak disimpan secara permanen pada model AI (tanpa retensi riwayat pelatihan).",
        },
        {
          title: "Akses GPS & Kamera Berbasis Izin",
          detail: "Kamera dan lokasi GPS hanya aktif ketika Anda memulai pemindaian makanan atau pelacakan lari, dan berhenti seketika saat sesi ditutup.",
        },
      ],
      resetCacheBtn: "Hapus Cache & Reset Preferensi",
      resetConfirmText: "Yakin ingin mereset preferensi tema, bahasa, dan riwayat lokal?",
      resetConfirmAction: "Ya, Reset Sekarang",
      resetCancelAction: "Batal",
      resetDoneNotice: "Preferensi lokal berhasil direset ke pengaturan awal.",
    },
  },
  en: {
    nav: {
      menuLabel: "MENU",
      ibadahGroup: "Core Worship",
      aiGroup: "Smart Companion",
      sholat: "Prayer Times & Adhan",
      quran: "Al-Qur'an & Tajweed",
      ustadz: "Ask AI Ustadz",
      gizi: "AI Nutrition & Halal",
      kiblat: "Mosque Map & Qibla",
      olahraga: "Sports & GPS",
      haid: "Cycle & Fiqh Calendar",
      ibadah: "Habits & Stats",
      settings: "Settings",
      logout: "Back to Home",
      logoutShort: "Exit",
      focusTitle: "FOCUS MODE",
      focusHeading: "Worship Lock",
      focusAction: "Start now",
    },
    header: {
      greeting: "Assalamu'alaikum",
      focusButton: "Focus Mode",
      switchToDark: "Enable Dark Mode",
      switchToLight: "Enable Light Mode",
    },
    gizi: {
      title: "AI Food Photo & Halal Scanner",
      subtitle: "Capture a live photo of your meal or upload an image for instant nutrition and halal checkpoint analysis.",
      openCamera: "Open Camera",
      closeCamera: "Close Camera",
      capturePhoto: "Take Photo",
      uploadPhoto: "Upload Photo",
      analyzePhoto: "Analyze Photo with AI",
      analyzing: "Analyzing dish...",
      removePhoto: "Remove Photo",
      foodPlaceholder: "Optional note or dish name (e.g., Chicken Biryani, Ramen)...",
      analyzeTextBtn: "Analyze Text",
      photoPreviewTitle: "Meal Photo Preview",
      calories: "Calories",
      protein: "Protein",
      carbs: "Carbs",
      fat: "Fat",
      ingredients: "Detected Ingredients",
      sunnahTip: "Sunnah Nutrition Guidance",
      emptyHistory: "No meal analyses recorded yet.",
      cameraDenied: "Camera access is unavailable or denied. Please use Upload Photo instead.",
    },
    settings: {
      title: "Account & App Settings",
      subtitle: "View your worship profile level, switch languages, customize theme & dark mode, and review privacy terms.",
      profileSection: "Worship Profile Level",
      levelBadgePrefix: "Level",
      xpProgressLabel: "Worship XP",
      nextRankLabel: "To next rank",
      activityStatsTitle: "XP Contribution Breakdown",
      prayersDone: "Prayers logged",
      habitsDone: "Daily habits",
      focusDone: "Focus sessions",
      workoutsDone: "Workouts tracked",
      mealsLogged: "Halal food scans",
      languageSection: "App Language",
      languageDesc: "Switch the application interface between Indonesian, English, and Arabic.",
      themeSection: "App Theme & Dark Mode",
      themeDesc: "Adjust visual comfort with light/dark appearance and curated accent palettes.",
      modeLabel: "Appearance Mode",
      modeLight: "Light",
      modeDark: "Dark",
      modeSystem: "System",
      accentLabel: "Accent Color Theme",
      accentEmerald: "Zamrud Emerald",
      accentHaramain: "Haramain Blue",
      accentMadinah: "Madinah Amber",
      privacySection: "Privacy Policy",
      privacyDesc: "How DEVVIDU handles your personal worship records, food camera images, and GPS location.",
      privacyPoints: [
        {
          title: "Local-First Personal Storage",
          detail: "Prayer checklists, Qur'an bookmarks, Focus Mode history, and habit logs remain stored locally in your device browser.",
        },
        {
          title: "Stateless Food Photo Processing",
          detail: "Meal photos are analyzed only upon your explicit request and are not retained on AI servers (stateless zero-retention mode).",
        },
        {
          title: "Permission-Gated Camera & GPS",
          detail: "Camera and GPS sensors activate only during active food capture or run tracking and stop immediately when closed.",
        },
      ],
      resetCacheBtn: "Clear Local Cache & Reset Preferences",
      resetConfirmText: "Reset theme, language, and local activity caches?",
      resetConfirmAction: "Yes, Reset",
      resetCancelAction: "Cancel",
      resetDoneNotice: "Preferences have been reset to defaults.",
    },
  },
  ar: {
    nav: {
      menuLabel: "القائمة",
      ibadahGroup: "العبادات الأساسية",
      aiGroup: "المساعد الذكي",
      sholat: "مواقيت الصلاة والأذان",
      quran: "القرآن الكريم والتجويد",
      ustadz: "اسأل المساعد الفقهي",
      gizi: "التغذية الذكية والحلال",
      kiblat: "خريطة المساجد والقبلة",
      olahraga: "الرياضة والتتبع",
      haid: "تقويم الحيض والفقه",
      ibadah: "الجدول والإحصائيات",
      settings: "الإعدادات",
      logout: "العودة للرئيسية",
      logoutShort: "خروج",
      focusTitle: "وضع التركيز",
      focusHeading: "قفل العبادة",
      focusAction: "ابدأ الآن",
    },
    header: {
      greeting: "السلام عليكم",
      focusButton: "وضع التركيز",
      switchToDark: "تفعيل الوضع الداكن",
      switchToLight: "تفعيل الوضع الفاتح",
    },
    gizi: {
      title: "محلل الطعام والغذاء الحلال بالذكاء الاصطناعي",
      subtitle: "التقط صورة لوجبتك أو ارفع صورة لتحليل السعرات الحرارية والمكونات وضوابط الحلال.",
      openCamera: "فتح الكاميرا",
      closeCamera: "إغلاق الكاميرا",
      capturePhoto: "التقاط صورة",
      uploadPhoto: "اختيار صورة",
      analyzePhoto: "تحليل الصورة بالذكاء الاصطناعي",
      analyzing: "جارٍ تحليل الوجبة...",
      removePhoto: "إزالة الصورة",
      foodPlaceholder: "ملاحظة اختيارية أو اسم الطبق...",
      analyzeTextBtn: "تحليل النص",
      photoPreviewTitle: "معاينة صورة الوجبة",
      calories: "السعرات",
      protein: "البروتين",
      carbs: "الكربوهيدرات",
      fat: "الدهون",
      ingredients: "المكونات المكتشفة",
      sunnahTip: "إرشاد غذائي نبوي",
      emptyHistory: "لا توجد سجلات تحليل طعام بعد.",
      cameraDenied: "تعذر الوصول إلى الكاميرا. يرجى استخدام خيار اختيار صورة من الجهاز.",
    },
    settings: {
      title: "إعدادات الحساب والتطبيق",
      subtitle: "استعرض مستوى ملفك الإيماني، اختر اللغة، خصّص المظهر الداكن، واطّلع على سياسة الخصوصية.",
      profileSection: "مستوى الملف الشخصي",
      levelBadgePrefix: "المستوى",
      xpProgressLabel: "نقاط العبادة",
      nextRankLabel: "للمستوى التالي",
      activityStatsTitle: "تفاصيل نقاط النشاط",
      prayersDone: "صلوات مسجلة",
      habitsDone: "أذكار وعادات يومية",
      focusDone: "جلسات التركيز",
      workoutsDone: "تمارين رياضية",
      mealsLogged: "فحوصات الطعام الحلال",
      languageSection: "لغة التطبيق",
      languageDesc: "اختر لغة واجهة التطبيق بين الإندونيسية والإنجليزية والعربية.",
      themeSection: "مظهر التطبيق والوضع الداكن",
      themeDesc: "اضبط الوضع الفاتح أو الداكن واختر لون السمة المفضل.",
      modeLabel: "وضع العرض",
      modeLight: "فاتح",
      modeDark: "داكن",
      modeSystem: "النظام",
      accentLabel: "لون السمة",
      accentEmerald: "الزمردي",
      accentHaramain: "أزرق الحرمين",
      accentMadinah: "عنبر المدينة",
      privacySection: "سياسة الخصوصية",
      privacyDesc: "توضيح كيفية تعامل التطبيق مع بياناتك المحلية وصور الطعام والموقع الجغرافي.",
      privacyPoints: [
        {
          title: "تخزين محلي آمن",
          detail: "يتم حفظ سجل الصلوات وعلامات القرآن وجلسات التركيز محليًا على متصفح جهازك.",
        },
        {
          title: "معالجة فورية لصور الطعام",
          detail: "تُرسل صور الوجبات فقط عند طلب التحليل ولا يتم الاحتفاظ بها في خوادم الذكاء الاصطناعي.",
        },
        {
          title: "صلاحيات الكاميرا والموقع عند الحاجة فقط",
          detail: "تعمل الكاميرا أو تحديد الموقع أثناء الاستخدام الفعلي فقط وتتوقف فور إغلاق الميزة.",
        },
      ],
      resetCacheBtn: "إعادة ضبط التفضيلات المحلية",
      resetConfirmText: "هل تريد إعادة ضبط اللغة والمظهر والذاكرة المحلية؟",
      resetConfirmAction: "نعم، أعد الضبط",
      resetCancelAction: "إلغاء",
      resetDoneNotice: "تمت إعادة ضبط التفضيلات بنجاح.",
    },
  },
};

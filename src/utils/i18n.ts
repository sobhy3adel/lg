import { EditableCategory, Language, TabId } from '../types/league';

export const APP_LOGO_URL =
  'https://yvwgbcmavsjfhnpaztwv.supabase.co/storage/v1/object/public/Storage/leaguelogo%20(1).png';
export const PPT_LOGO_URL =
  'https://yvwgbcmavsjfhnpaztwv.supabase.co/storage/v1/object/public/Storage/Picture3%20(1).png';

export interface AppStrings {
  appTitle: string;
  documentTitle: string;
  navAriaLabel: string;
  quickNavAriaLabel: string;
  tabs: Record<TabId, string>;
  fullscreen: string;
  exitFullscreen: string;
  splash: {
    subtitle: string;
    skip: string;
  };
  toolbar: {
    ariaLabel: string;
    currentClassLabel: string;
    noClasses: string;
    newClass: string;
    undo: string;
    timerButton: string;
    spotlight: string;
    autoLabelOn: string;
    autoLabelOff: string;
    autoSpotlightOn: string;
    autoSpotlightOff: string;
    mute: string;
    unmute: string;
    lightTheme: string;
    darkTheme: string;
    help: string;
    switchLangLabel: string;
    switchLangButton: string;
    backupFileButton: string;
    backupFileLinked: string;
    backupSameFolderLinked: string;
    backupNeedsPermission: string;
    saveButton: string;
    saveButtonTitle: string;
    savedButton: string;
  };
  activityTimer: {
    title: string;
    defaultLabel: string;
    labelPlaceholder: string;
    readySubtitle: string;
    runningSubtitle: string;
    timesUp: string;
    start: string;
    pause: string;
    reset: string;
    dockCorner: string;
    expandFullscreen: string;
  };
  categories: Record<EditableCategory | 'competitionPoints', string>;
  pointsBoard: {
    pickClassTitle: string;
    emptySubtitle: string;
    demoClass: string;
    newClass: string;
    importBackup: string;
    searchPlaceholder: string;
    interactiveView: string;
    tableView: string;
    addStudents: string;
    noStudents: string;
    overtakeLeader: (name: string) => string;
    overtakeClimb: (name: string, passed: string, rank: number) => string;
    climbedTitle: (diff: number) => string;
    tableStudentCol: string;
    tablePointsCol: string;
    tableActionsCol: string;
    editAria: (name: string) => string;
    deleteAria: (name: string) => string;
    moveAria: (name: string) => string;
    dragToMoveAria: (name: string) => string;
    moveToClassTitle: (name: string) => string;
    dropDockTitle: string;
    dropHereAction: (className: string) => string;
  };
  standings: {
    emptyTitle: string;
    title: string;
    studentsCount: (n: number) => string;
    sendToMatch: string;
    progressBannerTitle: string;
    progressDrawTitle: string;
    progressWinnerLabel: (name: string, pts: number) => string;
    beforeRank: (r: number) => string;
    afterRank: (r: number) => string;
    beforePts: (p: number) => string;
    afterPts: (p: number) => string;
    dismissProgress: string;
  };
  matchArena: {
    needTwoStudents: string;
    mode1v1: string;
    modeTeams: string;
    quickDraw: string;
    liveTitle: string;
    startWithLineups: string;
    lineupsBadge: string;
    lineupsTitle: string;
    playersCount: (n: number) => string;
    kickoffNow: string;
    skipIntro: string;
    pause: string;
    timer: string;
    resetTimerAria: string;
    goalBanner: string;
    goalButton: string;
    winnerPointsLabel: string;
    finishMatch: string;
    playerOneLabel: string;
    playerTwoLabel: string;
    defaultPlayer1: string;
    defaultPlayer2: string;
    defaultTeamA: string;
    defaultTeamB: string;
    pickByWheel: string;
    wheelDraftHome: string;
    wheelDraftAway: string;
    spinAgain: string;
    confirmPick: string;
    winnerBannerKicker: string;
    winnerBannerTitle: (name: string) => string;
    drawBannerTitle: string;
    awardedNotice: (pts: number) => string;
    goToStandingsProgress: string;
  };
  randomDraw: {
    noStudents: string;
    title: string;
    noRepeat: string;
    allowRepeat: string;
    reset: string;
    spinning: string;
    spinButton: string;
    promptTitle: string;
    rankAndPoints: (rank: number, pts: number) => string;
    sendSide1: string;
    sendSide2: string;
    selectedKicker: string;
    selectedBadge: string;
    selectedSubtitle: string;
    totalPointsLabel: string;
    closeCard: string;
  };
  classesView: {
    title: string;
    newClass: string;
    editCurrent: string;
    empty: string;
    demoClass: string;
    studentsCount: (n: number) => string;
    leaderPrefix: (name: string, pts: number) => string;
    open: string;
    opened: string;
    deleteAria: (name: string) => string;
    importJson: string;
    exportJson: string;
    dragHint: string;
    noStudentsInClass: string;
    dropHereLabel: (className: string) => string;
    lockedRosterHint: string;
    movingBadge: (className: string) => string;
    quickMoveLabel: string;
  };
  ticker: {
    prevAria: string;
    nextAria: string;
    playAria: string;
    pauseAria: string;
    historyAria: string;
    historyTitle: string;
    clearHistory: string;
    closeAria: string;
    topRaceTag: string;
    statsTag: string;
  };
  spotlight: {
    liveBadge: string;
    dismissAria: string;
    nextAria: string;
    rankLabel: (rank: number, totalPts: number) => string;
    categories: {
      mvp: { kicker: string; subtitle: string; statLabel: string };
      concentration: { kicker: string; subtitle: string; statLabel: string };
      oralExam: { kicker: string; subtitle: string; statLabel: string };
      commitment: { kicker: string; subtitle: string; statLabel: string };
      behavior: { kicker: string; subtitle: string; statLabel: string };
    };
  };
  modals: {
    closeAria: string;
    cancel: string;
    save: string;
    createClassTitle: string;
    classNameLabel: string;
    classNamePlaceholder: string;
    studentsListLabel: string;
    studentCountSuffix: (n: number) => string;
    studentsPlaceholder: string;
    passwordOptionalLabel: string;
    passwordPlaceholder: string;
    createClassSubmit: string;
    errClassName: string;
    errOneStudent: string;
    addStudentsTitle: string;
    addStudentsHint: string;
    addStudentsPlaceholder: string;
    addSubmit: (n: number) => string;
    editStudentTitle: string;
    editClassTitle: string;
    changePasswordLabel: string;
    keepPasswordPlaceholder: string;
    saveChanges: string;
    unlockClassTitle: (name: string) => string;
    enterPasswordLabel: string;
    wrongPassword: string;
    unlockButton: string;
    helpTitle: string;
    helpSections: { title: string; body: string }[];
  };
  toasts: {
    createdClass: (name: string) => string;
    loadedDemo: string;
    undone: string;
    addedStudents: (n: number) => string;
    updated: string;
    deleted: string;
    matchDraw: string;
    matchWin: (name: string, pts: number) => string;
    invalidFile: string;
    importedClasses: (n: number) => string;
    readFileError: string;
    exported: string;
    backupSaved: string;
    backupSavedBrowserOnly: string;
    launcherDownloaded: string;
    sameFolderConnected: string;
    clearedNews: string;
    unlockedClass: string;
    noSpotlightData: string;
    movedStudent: (studentName: string, className: string) => string;
  };
  backupCenter: {
    title: string;
    statusSameFolder: string;
    statusHandle: string;
    statusNeedsPermission: string;
    statusBrowserOnly: string;
    fileLabel: string;
    lastSyncLabel: string;
    notSyncedYet: string;
    sameFolderDesc: string;
    browserOnlyDesc: string;
    downloadLauncherBtn: string;
    pickFolderBtn: string;
    resumePermissionBtn: string;
    saveNowBtn: string;
    exportJsonBtn: string;
    importJsonBtn: string;
    stepsTitle: string;
    step1: string;
    step2: string;
  };
  footer: {
    producedBy: string;
    facebookLabel: string;
    whatsappLabel: string;
  };
  auth: {
    checkingSession: string;
    loginTitle: string;
    loginSubtitle: string;
    usernameLabel: string;
    usernamePlaceholder: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    signInButton: string;
    signingIn: string;
    showPasswordAria: string;
    hidePasswordAria: string;
    errRequired: string;
    errInvalidCredentials: string;
    errAccountExpired: string;
    errAccountSuspended: string;
    errNetwork: string;
    supportHint: string;
    daysLeft: (days: number) => string;
    expiresToday: string;
    offlineBadge: string;
    logoutButton: string;
    sessionExpiredTitle: string;
    sessionExpiredMessage: string;
    offlineTamperedTitle: string;
    offlineTamperedMessage: string;
    backToLogin: string;
  };
}

const AR_STRINGS: AppStrings = {
  appTitle: 'تحدي الفصل',
  documentTitle: 'تحدي الفصل — منصة المنافسات في الكلاس',
  navAriaLabel: 'التنقل الرئيسي',
  quickNavAriaLabel: 'التنقل السريع',
  tabs: {
    points: 'النقاط',
    standings: 'الترتيب',
    match: 'المسابقة',
    draw: 'العجلة',
    studio: 'الفصول',
  },
  fullscreen: 'ملء الشاشة',
  exitFullscreen: 'تصغير',
  splash: {
    subtitle: 'منصة المنافسات والتقييم التفاعلي داخل الفصل',
    skip: 'تخطي',
  },
  toolbar: {
    ariaLabel: 'أدوات الفصل',
    currentClassLabel: 'الفصل الحالي',
    noClasses: 'مفيش فصول',
    newClass: 'فصل جديد',
    undo: 'رجّع خطوة',
    timerButton: 'التايمر',
    spotlight: 'نجم اللحظة',
    autoLabelOn: 'تلقائي: شغال',
    autoLabelOff: 'تلقائي: مقفول',
    autoSpotlightOn: 'إشعارات التألق التلقائية شغالة (اضغط للإيقاف)',
    autoSpotlightOff: 'إشعارات التألق التلقائية متوقفة (اضغط للتشغيل)',
    mute: 'اكتم الصوت',
    unmute: 'افتح الصوت',
    lightTheme: 'وضع النهار',
    darkTheme: 'وضع الاستوديو',
    help: 'دليل الاستخدام',
    switchLangLabel: 'تغيير اللغة إلى الإنجليزية',
    switchLangButton: 'EN',
    backupFileButton: 'الحفظ التلقائي بالمجلد',
    backupFileLinked: 'حفظ تلقائي (5ث)',
    backupSameFolderLinked: 'حفظ بالمجلد ✓',
    backupNeedsPermission: 'تفعيل حفظ المجلد',
    saveButton: 'حفظ',
    saveButtonTitle: 'حفظ آخر تعديل والنسخة الاحتياطية الآن',
    savedButton: 'تم الحفظ',
  },
  activityTimer: {
    title: 'تايمر النشاط المباشر',
    defaultLabel: 'نشاط الفصل',
    labelPlaceholder: 'اسم النشاط (اختياري)...',
    readySubtitle: 'اضغط ابدأ لتشغيل توقيت النشاط',
    runningSubtitle: 'الوقت شغال الآن',
    timesUp: 'انتهى الوقت!',
    start: 'ابدأ التايمر',
    pause: 'إيقاف مؤقت',
    reset: 'إعادة',
    dockCorner: 'تصغير في الزاوية',
    expandFullscreen: 'تكبير على الشاشة',
  },
  categories: {
    concentration: 'التركيز',
    commitment: 'الالتزام',
    oralExam: 'الشفوي',
    behavior: 'السلوك',
    competitionPoints: 'المسابقات',
  },
  pointsBoard: {
    pickClassTitle: 'أهلاً بك! أنشئ فصلك الأول للبدء',
    emptySubtitle: 'البرنامج يبدأ فارغاً تماماً — أضف فصلاً وطلابك أو استعد نسخة احتياطية محفوظة.',
    demoClass: 'فصل تجريبي جاهز',
    newClass: 'إنشاء فصل جديد',
    importBackup: 'استعادة نسخة احتياطية',
    searchPlaceholder: 'دوّر على طالب...',
    interactiveView: 'تفاعلي',
    tableView: 'جدول',
    addStudents: 'ضيف طلاب',
    noStudents: 'مفيش طلاب لسه.',
    overtakeLeader: (name) => `متصدر جديد! ${name} خطف الصدارة!`,
    overtakeClimb: (name, passed, rank) =>
      `طلعة جامدة! ${name} عدّى ${passed || 'منافسه'} وبقى في المركز #${rank}!`,
    climbedTitle: (diff) => `طلع ${diff}`,
    tableStudentCol: 'الطالب',
    tablePointsCol: 'النقاط',
    tableActionsCol: 'تعديل',
    editAria: (name) => `تعديل ${name}`,
    deleteAria: (name) => `حذف ${name}`,
    moveAria: (name) => `نقل ${name} لفصل آخر`,
    dragToMoveAria: (name) => `اسحب ${name} لنقله إلى فصل آخر`,
    moveToClassTitle: (name) => `نقل ${name} إلى:`,
    dropDockTitle: 'أفلت الطالب على الفصل المطلوب للنقل الفوري',
    dropHereAction: (className) => `أفلت للنقل إلى ${className}`,
  },
  standings: {
    emptyTitle: 'مفيش طلاب في الترتيب لسه',
    title: 'جدول الفصل',
    studentsCount: (n) => `${n} طالب`,
    sendToMatch: 'ابعته للمسابقة',
    progressBannerTitle: 'تحديث الترتيب بعد المسابقة',
    progressDrawTitle: 'نتيجة المسابقة: تعادل',
    progressWinnerLabel: (name, pts) => `الفائز: ${name} (+${pts} نقطة)`,
    beforeRank: (r) => `كان #${r}`,
    afterRank: (r) => `بقى #${r}`,
    beforePts: (p) => `كان ${p}`,
    afterPts: (p) => `بقى ${p}`,
    dismissProgress: 'إخفاء الملخص',
  },
  matchArena: {
    needTwoStudents: 'لازم يكون فيه طالبين على الأقل عشان نبدأ المسابقة.',
    mode1v1: '1 ضد 1',
    modeTeams: 'فرق',
    quickDraw: 'قرعة سريعة',
    liveTitle: 'المسابقة المباشرة',
    startWithLineups: 'ابدأ المسابقة (التشكيلة)',
    lineupsBadge: 'المشاركون في المسابقة · بث مباشر',
    lineupsTitle: 'تشكيلة المشاركين في المسابقة',
    playersCount: (n) => `${n} طالب`,
    kickoffNow: 'ابدأ المسابقة دلوقتي',
    skipIntro: 'تخطي',
    pause: 'وقّف',
    timer: 'مؤقت',
    resetTimerAria: 'إعادة ضبط المؤقت',
    goalBanner: 'GOAL!',
    goalButton: 'جول',
    winnerPointsLabel: 'نقاط الكسبان:',
    finishMatch: 'إنهاء المسابقة وعرض النتيجة',
    playerOneLabel: 'المتسابق الأول',
    playerTwoLabel: 'المتسابق الثاني',
    defaultPlayer1: 'طالب 1',
    defaultPlayer2: 'طالب 2',
    defaultTeamA: 'فريق A',
    defaultTeamB: 'فريق B',
    pickByWheel: 'اختار بالعجلة',
    wheelDraftHome: 'اختيار الطرف الأول بالعجلة',
    wheelDraftAway: 'اختيار الطرف الثاني بالعجلة',
    spinAgain: 'لف تاني',
    confirmPick: 'تأكيد الاختيار',
    winnerBannerKicker: 'نهاية المسابقة · إعلان النتيجة',
    winnerBannerTitle: (name) => `مبروك لـ ${name}!`,
    drawBannerTitle: 'المسابقة خلصت تعادل!',
    awardedNotice: (pts) => `تمت إضافة +${pts} نقطة للرصيد`,
    goToStandingsProgress: 'الانتقال للترتيب وعرض التقدم',
  },
  randomDraw: {
    noStudents: 'مفيش طلاب في الفصل ده.',
    title: 'عجلة الحظ والاختيار',
    noRepeat: '✓ من غير تكرار',
    allowRepeat: 'بالتكرار',
    reset: 'تصفير',
    spinning: 'العجلة بتلف...',
    spinButton: 'لف العجلة',
    promptTitle: 'لف العجلة عشان نختار طالب',
    rankAndPoints: (rank, pts) => `المركز #${rank} · ${pts} نقطة`,
    sendSide1: 'للمسابقة (طرف 1)',
    sendSide2: 'للمسابقة (طرف 2)',
    selectedKicker: 'تم اختيار الطالب',
    selectedBadge: 'الاختيار العشوائي',
    selectedSubtitle: 'عليه الدور دلوقتي في الفصل!',
    totalPointsLabel: 'نقطة إجمالي',
    closeCard: 'تمام',
  },
  classesView: {
    title: 'الفصول',
    newClass: 'فصل جديد',
    editCurrent: 'تعديل الحالي',
    empty: 'مفيش فصول متسجلة.',
    demoClass: 'فصل تجريبي',
    studentsCount: (n) => `${n} طالب`,
    leaderPrefix: (name, pts) => `المتصدر: ${name} (${pts})`,
    open: 'افتح',
    opened: 'مفتوح',
    deleteAria: (name) => `حذف ${name}`,
    importJson: 'استعادة نسخة احتياطية',
    exportJson: 'تنزيل نسخة احتياطية',
    dragHint: 'اسحب أي طالب بالماوس أو اللمس وأفلته جوه أي فصل تاني لنقله فوراً بكامل نقاطه',
    noStudentsInClass: 'مفيش طلاب في الفصل ده لسه — تقدر تسحب طالب هنا',
    dropHereLabel: (className) => `أفلت هنا لنقل الطالب إلى "${className}"`,
    lockedRosterHint: 'فصل محمي بكلمة مرور — تقدر تسحب وتفلت طلاب هنا لنقلهم إليه',
    movingBadge: (className) => `النقل إلى ${className}`,
    quickMoveLabel: 'نقل إلى...',
  },
  ticker: {
    prevAria: 'الخبر اللي فات',
    nextAria: 'الخبر اللي جاي',
    playAria: 'شغّل الشريط',
    pauseAria: 'وقّف الشريط شوية',
    historyAria: 'سجل الأخبار',
    historyTitle: 'سجل أحداث الفصل',
    clearHistory: 'امسح السجل',
    closeAria: 'اقفل',
    topRaceTag: 'صراع القمة',
    statsTag: 'أرقام الفصل',
  },
  spotlight: {
    liveBadge: 'إحصائية الفصل',
    dismissAria: 'إخفاء الإشعار',
    nextAria: 'النجم اللي بعده',
    rankLabel: (rank, totalPts) => `المركز #${rank} · الإجمالي ${totalPts} ن`,
    categories: {
      mvp: {
        kicker: 'نجم الفصل',
        subtitle: 'أعلى رصيد نقاط في الفصل لحد دلوقتي',
        statLabel: 'نقطة إجمالي',
      },
      concentration: {
        kicker: 'وحش التركيز',
        subtitle: 'أعلى تركيز وانتباه في الحصة',
        statLabel: 'في التركيز',
      },
      oralExam: {
        kicker: 'برنس الشفوي',
        subtitle: 'أقوى أداء في الأسئلة والشفوي',
        statLabel: 'في الشفوي',
      },
      commitment: {
        kicker: 'ملك الالتزام',
        subtitle: 'أكتر طالب ملتزم ومتابع',
        statLabel: 'في الالتزام',
      },
      behavior: {
        kicker: 'قدوة السلوك',
        subtitle: 'أعلى رصيد في الالتزام والاحترام جوه الفصل',
        statLabel: 'في السلوك',
      },
    },
  },
  modals: {
    closeAria: 'اقفل الشباك',
    cancel: 'إلغاء',
    save: 'حفظ',
    createClassTitle: 'اعمل فصل جديد',
    classNameLabel: 'اسم الفصل',
    classNamePlaceholder: 'مثلاً: تانية إعدادي - مجموعة أ',
    studentsListLabel: 'أسماء الطلاب (كل اسم في سطر)',
    studentCountSuffix: (n) => `${n} طالب`,
    studentsPlaceholder: 'Youssef\nMariam\nOmar\nNour',
    passwordOptionalLabel: 'باسورد للفصل (اختياري)',
    passwordPlaceholder: 'سيبه فاضي لو عايز يفتح على طول',
    createClassSubmit: 'اعمل الفصل',
    errClassName: 'اكتب اسم الفصل الأول.',
    errOneStudent: 'اكتب اسم طالب واحد على الأقل.',
    addStudentsTitle: 'ضيف طالب أو قائمة طلاب',
    addStudentsHint: 'اكتب اسم واحد أو الزق كذا اسم (كل واحد في سطر)',
    addStudentsPlaceholder: 'Youssef\nNour',
    addSubmit: (n) => `إضافة (${n})`,
    editStudentTitle: 'تعديل اسم الطالب',
    editClassTitle: 'تعديل إعدادات الفصل',
    changePasswordLabel: 'غيّر الباسورد (اختياري)',
    keepPasswordPlaceholder: 'سيبه فاضي عشان يفضل زي ما هو',
    saveChanges: 'حفظ التغييرات',
    unlockClassTitle: (name) => `افتح فصل: ${name}`,
    enterPasswordLabel: 'اكتب الباسورد عشان تكمل',
    wrongPassword: 'الباسورد غلط، جرّب تاني.',
    unlockButton: 'افتح الفصل',
    helpTitle: 'دليل الاستخدام للسبورة الذكية والأونلاين',
    helpSections: [
      {
        title: '1. جدول النقاط باللمس',
        body: 'زوّد أو اخصم النقاط بلمسة واحدة في التركيز، الالتزام، الشفوي، والسلوك، ومعاك زرار "رجّع خطوة" لأي ضغطة بالغلط.',
      },
      {
        title: '2. المسابقة المباشرة بين الطلاب',
        body: 'اختار طالبين أو فريقين وابدأ التنافس بمؤثرات البث المباشر والتشكيلة، وبعد إعلان الفائز البرنامج بينقلك للترتيب عشان تشوف التقدم (كان كام وبقى كام).',
      },
      {
        title: '3. تايمر النشاط التليفزيوني',
        body: 'شغّل مؤقت النشاط من شريط الأدوات بشاشة كاملة أو في زاوية الشاشة لأي مهمة أو نشاط داخل الحصة.',
      },
      {
        title: '4. عجلة الحظ ونجم اللحظة',
        body: 'لف العجلة عشان تختار طالب بالعدل (مع أوبشن من غير تكرار)، أو اعرض كارت نجم اللحظة في أي وقت.',
      },
    ],
  },
  toasts: {
    createdClass: (name) => `تمام، عملنا فصل ${name}`,
    loadedDemo: 'حمّلنا الفصل التجريبي',
    undone: 'رجّعنا خطوة لورا',
    addedStudents: (n) => `ضفنا ${n} طالب`,
    updated: 'تم التحديث',
    deleted: 'تم المسح',
    matchDraw: 'المسابقة خلصت تعادل',
    matchWin: (name, pts) => `مبروك لـ ${name}! (+${pts})`,
    invalidFile: 'الملف ده مش مظبوط',
    importedClasses: (n) => `استوردنا ${n} فصول`,
    readFileError: 'مش عارفين نقرا الملف',
    exported: 'تم التصدير بنجاح',
    backupSaved: 'تم حفظ آخر تعديل في النسخة الاحتياطية بنجاح',
    backupSavedBrowserOnly: 'تم الحفظ في المتصفح — استخدم مشغّل الحفظ أو اختر مساراً للملف',
    launcherDownloaded: 'تم تحميل START_OFFLINE.bat — ضعه في نفس مجلد البرنامج وشغّله للحفظ التلقائي',
    sameFolderConnected: 'تم ربط الحفظ التلقائي في نفس مجلد الملف بنجاح ✓',
    clearedNews: 'مسحنا سجل الأخبار',
    unlockedClass: 'تم فتح الفصل',
    noSpotlightData: 'زوّد شوية نقاط الأول عشان نعرض نجوم الفصل',
    movedStudent: (studentName, className) => `تم نقل ${studentName} إلى فصل ${className}`,
  },
  backupCenter: {
    title: 'الحفظ التلقائي والنسخ الاحتياطي',
    statusSameFolder: 'الحفظ التلقائي في نفس المجلد شغال ✓',
    statusHandle: 'ملف النسخة الاحتياطية مرتبط (كل 5 ثوانٍ) ✓',
    statusNeedsPermission: 'مطلوب ضغطة واحدة لإعادة تفعيل الحفظ التلقائي',
    statusBrowserOnly: 'الحفظ شغال حالياً جوه المتصفح فقط',
    fileLabel: 'اسم ملف النسخة الاحتياطية:',
    lastSyncLabel: 'آخر تحديث للملف:',
    notSyncedYet: 'تم الحفظ جوه المتصفح',
    sameFolderDesc: 'كل تعديل بتعمله بيتحفظ تلقائياً في ملف JSON داخل نفس مجلد البرنامج كل 5 ثوانٍ وعند كل تغيير.',
    browserOnlyDesc: 'المتصفح بيمنع أي صفحة مفتوحة مباشرة على الجهاز (file://) من إنشاء ملفات تلقائياً في المجلد لحماية النظام. لتشغيل الحفظ التلقائي في نفس المجلد استخدم مشغّل START_OFFLINE.bat.',
    downloadLauncherBtn: 'تحميل مشغّل الحفظ التلقائي (START_OFFLINE.bat)',
    pickFolderBtn: 'اختيار مجلد / ملف للحفظ التلقائي',
    resumePermissionBtn: 'إعادة تفعيل الحفظ التلقائي الآن',
    saveNowBtn: 'تحديث الملف وحفظ الآن',
    exportJsonBtn: 'تنزيل نسخة احتياطية الآن (JSON)',
    importJsonBtn: 'استعادة من ملف JSON',
    stepsTitle: 'خطوات تشغيل الحفظ التلقائي في نفس المجلد:',
    step1: 'حط ملف START_OFFLINE.bat في نفس المجلد اللي فيه ملف البرنامج الأوفلاين.',
    step2: 'افتح البرنامج من START_OFFLINE.bat وهيتعمل ملف JSON في نفس المجلد ويتحدث تلقائياً كل 5 ثوانٍ.',
  },
  footer: {
    producedBy: 'PPT',
    facebookLabel: 'فيسبوك',
    whatsappLabel: 'واتساب',
  },
  auth: {
    checkingSession: 'جاري التحقق من الحساب...',
    loginTitle: 'تسجيل دخول المعلم',
    loginSubtitle: 'أدخل بيانات حسابك المفعّل للوصول لمنصة تحدي الفصل',
    usernameLabel: 'اسم المستخدم',
    usernamePlaceholder: 'مثال: ahmed_teacher',
    passwordLabel: 'كلمة المرور',
    passwordPlaceholder: '••••••••',
    signInButton: 'دخول للمنصة',
    signingIn: 'جاري الدخول...',
    showPasswordAria: 'إظهار كلمة المرور',
    hidePasswordAria: 'إخفاء كلمة المرور',
    errRequired: 'اكتب اسم المستخدم وكلمة المرور الأول.',
    errInvalidCredentials: 'اسم المستخدم أو كلمة المرور غير صحيحة.',
    errAccountExpired: 'انتهت صلاحية هذا الحساب. تواصل مع الإدارة لتجديد الاشتراك.',
    errAccountSuspended: 'تم إيقاف هذا الحساب مؤقتاً من الإدارة.',
    errNetwork: 'تعذر الاتصال بالسيرفر حالياً، حاول تاني.',
    supportHint: 'للحصول على حساب أو تجديد الاشتراك تواصل مع إدارة PPT:',
    daysLeft: (days) => (days === 1 ? 'متبقي يوم' : `متبقي ${days} يوم`),
    expiresToday: 'ينتهي اليوم',
    offlineBadge: 'نسخة أوفلاين',
    logoutButton: 'خروج',
    sessionExpiredTitle: 'انتهت مدة الصلاحية',
    sessionExpiredMessage: 'انتهت فترة تشغيل هذا الحساب. يرجى التواصل مع الإدارة لتجديد الاشتراك.',
    offlineTamperedTitle: 'نسخة غير صالحة أو معدّلة',
    offlineTamperedMessage: 'تم نقل الكود أو التلاعب بالملف. هذه النسخة تعمل فقط من الملف الأصلي المشفر وعلى الجهاز المفعّل عليه.',
    backToLogin: 'العودة لتسجيل الدخول',
  },
};

const EN_STRINGS: AppStrings = {
  appTitle: 'Class Arena',
  documentTitle: 'Class Arena — Classroom Competition Platform',
  navAriaLabel: 'Main Navigation',
  quickNavAriaLabel: 'Quick Navigation',
  tabs: {
    points: 'Points',
    standings: 'Standings',
    match: 'Challenge',
    draw: 'Wheel',
    studio: 'Classes',
  },
  fullscreen: 'Fullscreen',
  exitFullscreen: 'Exit Fullscreen',
  splash: {
    subtitle: 'Interactive Classroom Challenges & Live Scoreboard',
    skip: 'Skip',
  },
  toolbar: {
    ariaLabel: 'Class Controls',
    currentClassLabel: 'Current Class',
    noClasses: 'No classes',
    newClass: 'New Class',
    undo: 'Undo',
    timerButton: 'Timer',
    spotlight: 'Spotlight',
    autoLabelOn: 'Auto: ON',
    autoLabelOff: 'Auto: OFF',
    autoSpotlightOn: 'Auto Spotlight is ON (click to disable)',
    autoSpotlightOff: 'Auto Spotlight is OFF (click to enable)',
    mute: 'Mute Sound',
    unmute: 'Unmute Sound',
    lightTheme: 'Daylight Mode',
    darkTheme: 'Studio Dark Mode',
    help: 'User Guide',
    switchLangLabel: 'Switch language to Egyptian Arabic',
    switchLangButton: 'مصري',
    backupFileButton: 'Same-Folder Auto-Save',
    backupFileLinked: 'Auto Backup (5s)',
    backupSameFolderLinked: 'Folder Auto-Save ✓',
    backupNeedsPermission: 'Resume Auto-Save',
    saveButton: 'Save',
    saveButtonTitle: 'Save latest changes & update backup now',
    savedButton: 'Saved',
  },
  activityTimer: {
    title: 'Live Activity Timer',
    defaultLabel: 'Class Activity',
    labelPlaceholder: 'Activity title (optional)...',
    readySubtitle: 'Press start to begin the countdown',
    runningSubtitle: 'Countdown running live',
    timesUp: 'TIME UP!',
    start: 'Start Timer',
    pause: 'Pause',
    reset: 'Reset',
    dockCorner: 'Dock to Corner',
    expandFullscreen: 'Expand Fullscreen',
  },
  categories: {
    concentration: 'Focus',
    commitment: 'Commitment',
    oralExam: 'Oral',
    behavior: 'Behavior',
    competitionPoints: 'Challenges',
  },
  pointsBoard: {
    pickClassTitle: 'Welcome! Create your first class',
    emptySubtitle: 'Fresh empty workspace — create a class and add your students, or restore a saved backup.',
    demoClass: 'Load Sample Class',
    newClass: 'Create New Class',
    importBackup: 'Restore Backup',
    searchPlaceholder: 'Search student...',
    interactiveView: 'Interactive',
    tableView: 'Table',
    addStudents: 'Add Students',
    noStudents: 'No students yet.',
    overtakeLeader: (name) => `New Leader! ${name} takes #1!`,
    overtakeClimb: (name, passed, rank) =>
      `Big climb! ${name} passed ${passed || 'rival'} to reach #${rank}!`,
    climbedTitle: (diff) => `Up ${diff}`,
    tableStudentCol: 'Student',
    tablePointsCol: 'Points',
    tableActionsCol: 'Actions',
    editAria: (name) => `Edit ${name}`,
    deleteAria: (name) => `Delete ${name}`,
    moveAria: (name) => `Move ${name} to another class`,
    dragToMoveAria: (name) => `Drag ${name} to transfer to another class`,
    moveToClassTitle: (name) => `Move ${name} to:`,
    dropDockTitle: 'Drop student onto a class below to transfer',
    dropHereAction: (className) => `Drop to move to ${className}`,
  },
  standings: {
    emptyTitle: 'No students in the standings yet',
    title: 'Class Table',
    studentsCount: (n) => `${n} students`,
    sendToMatch: 'Send to Challenge',
    progressBannerTitle: 'Standings Impact Summary',
    progressDrawTitle: 'Challenge Ended in a Draw',
    progressWinnerLabel: (name, pts) => `Winner: ${name} (+${pts} pts)`,
    beforeRank: (r) => `Was #${r}`,
    afterRank: (r) => `Now #${r}`,
    beforePts: (p) => `Was ${p}`,
    afterPts: (p) => `Now ${p}`,
    dismissProgress: 'Hide Summary',
  },
  matchArena: {
    needTwoStudents: 'You need at least 2 students to start a challenge.',
    mode1v1: '1 vs 1',
    modeTeams: 'Teams',
    quickDraw: 'Quick Draw',
    liveTitle: 'Live Class Challenge',
    startWithLineups: 'Start Challenge (Teams)',
    lineupsBadge: 'CHALLENGE TEAMS · LIVE',
    lineupsTitle: 'Competing Student Lineups',
    playersCount: (n) => `${n} students`,
    kickoffNow: 'Start Challenge Now',
    skipIntro: 'Skip',
    pause: 'Pause',
    timer: 'Timer',
    resetTimerAria: 'Reset Timer',
    goalBanner: 'GOAL!',
    goalButton: 'Goal',
    winnerPointsLabel: 'Winner Pts:',
    finishMatch: 'Finish & Show Results',
    playerOneLabel: 'Competitor 1',
    playerTwoLabel: 'Competitor 2',
    defaultPlayer1: 'Student 1',
    defaultPlayer2: 'Student 2',
    defaultTeamA: 'Team A',
    defaultTeamB: 'Team B',
    pickByWheel: 'Spin Pick',
    wheelDraftHome: 'Spin Draw: Side 1',
    wheelDraftAway: 'Spin Draw: Side 2',
    spinAgain: 'Spin Again',
    confirmPick: 'Confirm Pick',
    winnerBannerKicker: 'CHALLENGE COMPLETE · OFFICIAL RESULT',
    winnerBannerTitle: (name) => `${name} Wins!`,
    drawBannerTitle: 'Challenge Ended in a Draw!',
    awardedNotice: (pts) => `+${pts} bonus points awarded`,
    goToStandingsProgress: 'View Standings Progress',
  },
  randomDraw: {
    noStudents: 'No students in this class.',
    title: 'Spin Wheel Draw',
    noRepeat: '✓ No Repeat',
    allowRepeat: 'Allow Repeat',
    reset: 'Reset',
    spinning: 'Spinning...',
    spinButton: 'Spin Wheel',
    promptTitle: 'Spin the wheel to pick a student',
    rankAndPoints: (rank, pts) => `Rank #${rank} · ${pts} pts`,
    sendSide1: 'To Challenge (Side 1)',
    sendSide2: 'To Challenge (Side 2)',
    selectedKicker: 'SELECTED STUDENT',
    selectedBadge: 'RANDOM DRAW',
    selectedSubtitle: 'Up next in class right now!',
    totalPointsLabel: 'Total Pts',
    closeCard: 'Done',
  },
  classesView: {
    title: 'Classes',
    newClass: 'New Class',
    editCurrent: 'Edit Current',
    empty: 'No saved classes.',
    demoClass: 'Demo Class',
    studentsCount: (n) => `${n} students`,
    leaderPrefix: (name, pts) => `Leader: ${name} (${pts})`,
    open: 'Open',
    opened: 'Active',
    deleteAria: (name) => `Delete ${name}`,
    importJson: 'Restore Backup',
    exportJson: 'Download Backup',
    dragHint: 'Drag and drop any student card onto another class to transfer them instantly with all their points',
    noStudentsInClass: 'No students in this class yet — drop a student here',
    dropHereLabel: (className) => `Drop here to move student into "${className}"`,
    lockedRosterHint: 'Password-protected class — drop students here to transfer them in',
    movingBadge: (className) => `Move to ${className}`,
    quickMoveLabel: 'Move to...',
  },
  ticker: {
    prevAria: 'Previous Headline',
    nextAria: 'Next Headline',
    playAria: 'Play Ticker',
    pauseAria: 'Pause Ticker',
    historyAria: 'News History',
    historyTitle: 'Class Event Log',
    clearHistory: 'Clear Log',
    closeAria: 'Close',
    topRaceTag: 'Title Race',
    statsTag: 'Class Stats',
  },
  spotlight: {
    liveBadge: 'CLASS SPOTLIGHT',
    dismissAria: 'Dismiss Spotlight',
    nextAria: 'Next Spotlight',
    rankLabel: (rank, totalPts) => `Rank #${rank} · Total ${totalPts} pts`,
    categories: {
      mvp: {
        kicker: 'CLASS MVP',
        subtitle: 'Highest total points in class right now',
        statLabel: 'Total Pts',
      },
      concentration: {
        kicker: 'FOCUS LEADER',
        subtitle: 'Top concentration score in class',
        statLabel: 'Focus Pts',
      },
      oralExam: {
        kicker: 'ORAL EXAM ACE',
        subtitle: 'Top performer in oral questions',
        statLabel: 'Oral Pts',
      },
      commitment: {
        kicker: 'COMMITMENT STAR',
        subtitle: 'Most consistent & committed student',
        statLabel: 'Commitment Pts',
      },
      behavior: {
        kicker: 'BEHAVIOR STAR',
        subtitle: 'Best classroom conduct & respect',
        statLabel: 'Behavior Pts',
      },
    },
  },
  modals: {
    closeAria: 'Close modal',
    cancel: 'Cancel',
    save: 'Save',
    createClassTitle: 'Create New Class',
    classNameLabel: 'Class Name',
    classNamePlaceholder: 'e.g. Grade 8 - Group A',
    studentsListLabel: 'Student Names (one per line)',
    studentCountSuffix: (n) => `${n} students`,
    studentsPlaceholder: 'Youssef\nMariam\nOmar\nNour',
    passwordOptionalLabel: 'Class Password (Optional)',
    passwordPlaceholder: 'Leave empty for open access',
    createClassSubmit: 'Create Class',
    errClassName: 'Please enter a class name.',
    errOneStudent: 'Please add at least one student name.',
    addStudentsTitle: 'Add Student or List',
    addStudentsHint: 'Type one name or paste multiple lines',
    addStudentsPlaceholder: 'Youssef\nNour',
    addSubmit: (n) => `Add (${n})`,
    editStudentTitle: 'Edit Student Name',
    editClassTitle: 'Edit Class Settings',
    changePasswordLabel: 'Change Password (Optional)',
    keepPasswordPlaceholder: 'Leave empty to keep current',
    saveChanges: 'Save Changes',
    unlockClassTitle: (name) => `Unlock Class: ${name}`,
    enterPasswordLabel: 'Enter password to continue',
    wrongPassword: 'Incorrect password.',
    unlockButton: 'Unlock',
    helpTitle: 'Smart Board & Online Session Guide',
    helpSections: [
      {
        title: '1. Touch Points Board',
        body: 'Award or deduct points with one tap across Focus, Commitment, Oral, and Behavior, with instant Undo for any accidental tap.',
      },
      {
        title: '2. Live Class Challenge',
        body: 'Compete 1v1 or in teams with TV-style lineups and goal transitions, then inspect before/after rank progression on Standings.',
      },
      {
        title: '3. Broadcast Activity Timer',
        body: 'Launch a TV-style pre-activity countdown full-screen or docked in the corner while teaching across any tab.',
      },
      {
        title: '4. Spin Wheel & Spotlight',
        body: 'Spin the wheel to pick students fairly (with No-Repeat mode) or showcase top performers with broadcast spotlight graphics.',
      },
    ],
  },
  toasts: {
    createdClass: (name) => `Created ${name}`,
    loadedDemo: 'Demo class loaded',
    undone: 'Action undone',
    addedStudents: (n) => `Added ${n} students`,
    updated: 'Updated',
    deleted: 'Deleted',
    matchDraw: 'Challenge ended in a draw',
    matchWin: (name, pts) => `${name} wins! (+${pts})`,
    invalidFile: 'Invalid file format',
    importedClasses: (n) => `Imported ${n} classes`,
    readFileError: 'Could not read file',
    exported: 'Exported successfully',
    backupSaved: 'Backup updated with your latest changes',
    backupSavedBrowserOnly: 'Saved in browser — use launcher or choose a folder for disk backup',
    launcherDownloaded: 'Downloaded START_OFFLINE.bat — place it next to the HTML file and run it',
    sameFolderConnected: 'Same-folder auto-save connected ✓',
    clearedNews: 'News log cleared',
    unlockedClass: 'Class unlocked',
    noSpotlightData: 'Award some points first to spotlight top performers',
    movedStudent: (studentName, className) => `Moved ${studentName} to ${className}`,
  },
  backupCenter: {
    title: 'Auto-Save & Backup Manager',
    statusSameFolder: 'Same-folder auto-save active ✓',
    statusHandle: 'Linked disk backup file active (every 5s) ✓',
    statusNeedsPermission: 'One click needed to resume disk auto-save',
    statusBrowserOnly: 'Saving automatically in browser storage only',
    fileLabel: 'Backup filename:',
    lastSyncLabel: 'Last disk update:',
    notSyncedYet: 'Saved in browser storage',
    sameFolderDesc: 'Every change is automatically saved to a JSON backup inside the exact same folder every 5 seconds and on every edit.',
    browserOnlyDesc: 'Browsers block directly opened local HTML files (file://) from writing files to disk silently. Use START_OFFLINE.bat in the same folder for automatic JSON backups.',
    downloadLauncherBtn: 'Download Auto-Save Launcher (START_OFFLINE.bat)',
    pickFolderBtn: 'Pick Folder / File for Auto-Save',
    resumePermissionBtn: 'Resume Auto-Save Now',
    saveNowBtn: 'Save & Update File Now',
    exportJsonBtn: 'Download JSON Backup Now',
    importJsonBtn: 'Restore from JSON File',
    stepsTitle: 'How to enable automatic same-folder saving:',
    step1: 'Place START_OFFLINE.bat inside the exact same folder as your offline HTML file.',
    step2: 'Launch the app via START_OFFLINE.bat — the JSON backup is created and updated every 5s.',
  },
  footer: {
    producedBy: 'PPT',
    facebookLabel: 'Facebook',
    whatsappLabel: 'WhatsApp',
  },
  auth: {
    checkingSession: 'Verifying account...',
    loginTitle: 'Teacher Sign In',
    loginSubtitle: 'Enter your assigned teacher credentials to unlock Class Arena',
    usernameLabel: 'Username',
    usernamePlaceholder: 'e.g. ahmed_teacher',
    passwordLabel: 'Password',
    passwordPlaceholder: '••••••••',
    signInButton: 'Sign In',
    signingIn: 'Signing in...',
    showPasswordAria: 'Show password',
    hidePasswordAria: 'Hide password',
    errRequired: 'Please enter both username and password.',
    errInvalidCredentials: 'Invalid username or password.',
    errAccountExpired: 'This account has expired. Contact administration to renew.',
    errAccountSuspended: 'This account has been suspended by administration.',
    errNetwork: 'Could not reach server. Please try again.',
    supportHint: 'Need an account or renewal? Contact PPT Administration:',
    daysLeft: (days) => `${days}d left`,
    expiresToday: 'Expires today',
    offlineBadge: 'Offline Edition',
    logoutButton: 'Sign Out',
    sessionExpiredTitle: 'Access Period Ended',
    sessionExpiredMessage: 'Your license duration has expired. Please contact PPT Administration to renew.',
    offlineTamperedTitle: 'Invalid or Tampered Bundle',
    offlineTamperedMessage: 'Code extraction or file tampering detected. Launch only from the original encrypted offline file on the authorized device.',
    backToLogin: 'Back to Sign In',
  },
};

export function getStrings(lang: Language): AppStrings {
  return lang === 'en' ? EN_STRINGS : AR_STRINGS;
}

export function getCategoryLabel(
  cat: EditableCategory | 'competitionPoints',
  lang: Language
): string {
  return getStrings(lang).categories[cat];
}

export function formatPointsCount(n: number, lang: Language, accusative = false): string {
  if (lang === 'en') {
    return n === 1 ? '1 point' : `${n} points`;
  }
  if (n === 1) return 'نقطة واحدة';
  if (n === 2) return accusative ? 'نقطتين' : 'نقطتان';
  if (n >= 3 && n <= 10) return `${n} نقاط`;
  return `${n} نقطة`;
}

export function formatRelativeTime(isoString: string, lang: Language): string {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 1000));
  if (lang === 'en') {
    if (seconds < 60) return 'now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  }
  if (seconds < 60) return 'دلوقتي';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `من ${minutes} د`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `من ${hours} س`;
  const days = Math.floor(hours / 24);
  return `من ${days} ي`;
}

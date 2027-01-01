/**
 * Mohadeseh Chess Academy — Daily Tactical Puzzles Bank
 * Rotates deterministically by today's calendar date + archive practice & streak tracking.
 */
(function (global) {
  'use strict';

  const DAILY_PUZZLES = [
    {
      id: 'dp-opera-mate',
      category: 'daily',
      side: 'w',
      difficulty: 'beginner',
      eco: 'مات در ۲ حرکت',
      xp: 50,
      title: 'مات افسانه‌ای اپرا (قربانی وزیر مورفی!)',
      englishTitle: 'Morphy\'s Opera Mate in 2',
      badge: 'قربانی وزیر + مات!',
      summary: 'مشهورترین ترکیب تاریخ شطرنج از پل مورفی در سالن اپرای پاریس! وزیرت را در b8 قربانی کن تا رخ d1 کار را تمام کند!',
      goal: 'در ۲ حرکت شاه سیاه را با قربانی وزیر کیش‌مات کن!',
      startFen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w - - 0 1',
      steps: [
        {
          move: 'b3b8',
          prompt: 'فیل g5 خانه e7 و d8 را کنترل کرده! با یک قربانی شجاعانه وزیر در عرض هشتم، اسب مدافع d7 را منحرف کن!',
          explain: 'Qb8+!! شاهکار پل مورفی! اسب d7 تنها مهره‌ای است که می‌تواند وزیر را بزند و مجبور است از ستون d کنار برود!',
          arrows: [['b3', 'b8', 'green'], ['g5', 'd8', 'amber']]
        },
        {
          move: 'd7b8',
          explain: 'اسب سیاه مجبور شد وزیر تو را بزند.',
          arrows: [['d7', 'b8', 'red']]
        },
        {
          move: 'd1d8',
          prompt: 'حالا با رخت به عرض هشتم برو و مات افسانه‌ای اپرا را تمام کن!',
          explain: 'Rd8# کیش‌مات!! فیل g5 هم از رخ محافظت کرده و هم خانه فرار e7 را بسته است! GothamChess ایستاده تشویقت می‌کنه!',
          arrows: [['d1', 'd8', 'green'], ['g5', 'd8', 'amber']]
        }
      ]
    },

    {
      id: 'dp-back-rank-double-b',
      category: 'daily',
      side: 'b',
      difficulty: 'beginner',
      eco: 'مات در ۲ حرکت',
      xp: 50,
      title: 'حمله دو رخ در عرض آخر (مات با سیاه!)',
      englishTitle: 'Double-Rook Back-Rank Mate',
      badge: 'قربانی رخ + مات!',
      summary: 'دو رخ قدرتمند روی ستون باز e داری و سفید فقط یک مدافع در عرض اول دارد! اولی را فدا کن تا دومی مات کند!',
      goal: 'با قربانی رخ در عرض اول سفید، در ۲ حرکت کیش‌مات بساز.',
      startFen: '4r1k1/4rppp/8/8/8/8/5PPP/3R2K1 b - - 0 1',
      steps: [
        {
          move: 'e7e1',
          prompt: 'رخ سفید تنها مدافع عرض اول است! با رخ جلویی‌ات در e1 کیش بده!',
          explain: 'Re1+!! سفید مجبور است رخت را بزند و راه رخ دوم تو را باز کند!',
          arrows: [['e7', 'e1', 'green'], ['e8', 'e1', 'amber']]
        },
        {
          move: 'd1e1',
          explain: 'رخ سفید به اجبار رخ اول تو را زد.',
          arrows: [['d1', 'e1', 'red']]
        },
        {
          move: 'e8e1',
          prompt: 'ضربه تمام‌کننده! با رخ دومت رخ سفید را بزن!',
          explain: 'Rxe1# کیش‌مات!! چقدر تمیز و دقیق!',
          arrows: [['e8', 'e1', 'green']]
        }
      ]
    },

    {
      id: 'dp-boden-mate-w',
      category: 'daily',
      side: 'w',
      difficulty: 'intermediate',
      eco: 'مات در ۲ حرکت',
      xp: 60,
      title: 'مات افسانه‌ای بودن (دو فیل متقاطع!)',
      englishTitle: 'Boden\'s Mate in 2',
      badge: 'قربانی وزیر + دو فیل!',
      summary: 'یکی از زیباترین الگوهای مات تاریخ شطرنج! با قربانی وزیر در c6 دیوار قلعه بزرگ سیاه را پاره کن و با دو فیل مثل قیچی شاه را مات کن!',
      goal: 'با Qxc6+!! سپر شاه سیاه را بشکن و با Ba6# مات بودن بزن!',
      startFen: '2kr1b1r/pp1n1ppp/2p5/8/5B2/2Q5/PPP1BPPP/2KR4 w - - 0 1',
      steps: [
        {
          move: 'c3c6',
          prompt: 'فیل f4 مسیر فرار b8 و c7 را بسته! پیاده c6 را با قربانی وزیر بزن تا قطر a6-c8 باز شود!',
          explain: 'Qxc6+!! سیاه مجبور است با پیاده b7 وزیرت را بزند و قطر مرگبار a6-c8 را کاملاً باز کند!',
          arrows: [['c3', 'c6', 'green'], ['f4', 'b8', 'amber']]
        },
        {
          move: 'b7c6',
          explain: 'پیاده b7 به اجبار وزیر تو را زد.',
          arrows: [['b7', 'c6', 'red']]
        },
        {
          move: 'e2a6',
          prompt: 'قیچی دو فیل را ببند!! فیل e2 را به a6 ببر!',
          explain: 'Ba6# کیش‌مات!! دو فیل تو مثل قیچی روی دو قطر متقاطع کار شاه سیاه را تمام کردند!',
          arrows: [['e2', 'a6', 'green'], ['f4', 'b8', 'amber']]
        }
      ]
    },

    {
      id: 'dp-rook-sac-h2-b',
      category: 'daily',
      side: 'b',
      difficulty: 'intermediate',
      eco: 'مات در ۲ حرکت',
      xp: 60,
      title: 'قربانی رخ در g2 با حمایت فیل تک‌تیرانداز!',
      englishTitle: 'Rook & Bishop Sniper Mate',
      badge: 'THE ROOOOK! + مات',
      summary: 'فیل b7 تو مثل لیزر خانه g2 را هدف گرفته! یک قربانی رخ فوق‌العاده بزن تا وزیرت در h2 مات کند!',
      goal: 'با Rxg2+!! شاه سفید را به گوشه h1 بران و با Qxh2# مات کن!',
      startFen: '6k1/1b3ppp/6r1/8/7q/8/5PPP/R4RK1 b - - 0 1',
      steps: [
        {
          move: 'g6g2',
          prompt: 'فیل b7 از خانه g2 حمایت می‌کند! با رخت سپر g2 سفید را منفجر کن!',
          explain: 'Rxg2+!! THE ROOOOK!! شاه سفید نمی‌تواند رخ را بزند (فیل b7 پشتش است!) و فقط خانه h1 را دارد!',
          arrows: [['g6', 'g2', 'green'], ['b7', 'g2', 'amber']]
        },
        {
          move: 'g1h1',
          explain: 'شاه سفید مجبور شد به گوشه h1 برود.',
          arrows: [['g1', 'h1', 'red']]
        },
        {
          move: 'h4h2',
          prompt: 'کیش‌مات!! پیاده h2 را با وزیر بزن!',
          explain: 'Qxh2# کیش‌مات!! رخ g2 هم از وزیر دفاع کرده و هم راه فرار g1 را بسته است!',
          arrows: [['h4', 'h2', 'green'], ['g2', 'h2', 'amber']]
        }
      ]
    },

    {
      id: 'dp-damiano-w',
      category: 'daily',
      side: 'w',
      difficulty: 'intermediate',
      eco: 'مات در ۳ حرکت',
      xp: 65,
      title: 'مات کلاسیک دامیانو (قربانی رخ در h8!)',
      englishTitle: 'Damiano\'s Mate in 3',
      badge: 'قربانی رخ + مات در ۳',
      summary: 'پیاده شجاع تو در f6 خانه g7 را کنترل کرده! رخت را در h8 قربانی کن تا وزیرت از h5 وارد شود و در g7 مات کند!',
      goal: 'با Rh8+!! شاه سیاه را بیرون بکش، با Qh6+ برش گردان و با Qg7# مات کن!',
      startFen: '5rk1/5p2/5P2/8/5Q2/8/8/6KR w - - 0 1',
      steps: [
        {
          move: 'h1h8',
          prompt: 'ستون h باز است و پیاده f6 مثل خنجر جلو رفته! رخت را در h8 قربانی کن!',
          explain: 'Rh8+!! THE ROOOOK!! شاه سیاه مجبور است رخ را بزند و به ستون h کشیده شود!',
          arrows: [['h1', 'h8', 'green']]
        },
        {
          move: 'g8h8',
          explain: 'شاه سیاه به اجبار رخ را زد.',
          arrows: [['g8', 'h8', 'red']]
        },
        {
          move: 'f4h6',
          prompt: 'وزیرت را با کیش به h6 بیاور تا شاه سیاه را دوباره به g8 برگردانی!',
          explain: 'Qh6+! شاه سیاه فقط خانه g8 را دارد و حرکت بعدی مات است!',
          arrows: [['f4', 'h6', 'green'], ['h6', 'g7', 'amber']]
        },
        {
          move: 'h8g8',
          explain: 'شاه سیاه به g8 برگشت.',
          arrows: [['h8', 'g8', 'red']]
        },
        {
          move: 'h6g7',
          prompt: 'کیش‌مات!! وزیر را با حمایت پیاده f6 در g7 بگذار!',
          explain: 'Qg7# کیش‌مات دامیانو!! پیاده f6 ستاره واقعی این مات ۳ حرکتی بود!',
          arrows: [['h6', 'g7', 'green'], ['f6', 'g7', 'amber']]
        }
      ]
    },

    {
      id: 'dp-back-rank-q-b',
      category: 'daily',
      side: 'b',
      difficulty: 'beginner',
      eco: 'مات در ۲ حرکت',
      xp: 50,
      title: 'حمله ترکیبی رخ و وزیر سیاه در عرض اول!',
      englishTitle: 'Rook Sacrifice Back-Rank Mate',
      badge: 'انحراف رخ + مات!',
      summary: 'وزیر تو در f3 و رخت در d8 هماهنگی فوق‌العاده‌ای دارند! رخ سفید را منحرف کن و در عرض اول مات بزن!',
      goal: 'با Rd1+!! رخ c1 سفید را به d1 بکشان و با Qxd1# مات کن!',
      startFen: '3r2k1/5ppp/8/8/8/5q2/5PPP/2R3K1 b - - 0 1',
      steps: [
        {
          move: 'd8d1',
          prompt: 'وزیرت در f3 خانه d1 را پوشش داده! با رخت در d1 کیش بده!',
          explain: 'Rd1+!! سفید مجبور است رخت را بزند و بعد وزیر تو وارد عرض اول می‌شود!',
          arrows: [['d8', 'd1', 'green'], ['f3', 'd1', 'amber']]
        },
        {
          move: 'c1d1',
          explain: 'رخ سفید به اجبار رخ تو را زد.',
          arrows: [['c1', 'd1', 'red']]
        },
        {
          move: 'f3d1',
          prompt: 'حالا با وزیرت رخ سفید را بزن و مات کن!',
          explain: 'Qxd1# کیش‌مات!! هماهنگی بی‌نقص رخ و وزیر!',
          arrows: [['f3', 'd1', 'green']]
        }
      ]
    },

    {
      id: 'dp-lolli-w',
      category: 'daily',
      side: 'w',
      difficulty: 'beginner',
      eco: 'مات در ۲ حرکت',
      xp: 50,
      title: 'تهدید توقف‌ناپذیر مات لولی (Lolli\'s Mate!)',
      englishTitle: 'Lolli\'s Mate Setup',
      badge: 'حرکت آرام کشنده!',
      summary: 'همیشه بهترین حرکت کیش نیست! گاهی یک حرکت آرام وزیر در کنار پیاده f6، مات غیرقابل دفاع می‌سازد!',
      goal: 'با یک حرکت آرام کشنده وزیر (Qh6!)، تهدید توقف‌ناپذیر Qg7# بساز و مات کن!',
      startFen: '5rk1/5p1p/5Pp1/8/8/7Q/8/3R2K1 w - - 0 1',
      steps: [
        {
          move: 'h3h6',
          prompt: 'پیاده f6 تو مثل قفل کنار شاه سیاه نشسته! وزیرت را آرام کنار قلعه سیاه بگذار تا تهدید مات در ۱ حرکت بسازی!',
          explain: 'Qh6!! حرکت آرام و ویرانگر! سیاه هیچ راهی در جهان برای جلوگیری از Qg7# ندارد!',
          arrows: [['h3', 'h6', 'green'], ['h6', 'g7', 'amber']]
        },
        {
          move: 'f8d8',
          explain: 'سیاه ناامیدانه رخت را زد اما نتوانست جلوی مات را بگیرد!',
          arrows: [['f8', 'd8', 'red']]
        },
        {
          move: 'h6g7',
          prompt: 'کیش‌مات!! وزیر را در g7 بگذار!',
          explain: 'Qg7# کیش‌مات لولی!! یادت باشد: پیاده f6 + وزیر h6 همیشه بوی مات می‌دهد!',
          arrows: [['h6', 'g7', 'green'], ['f6', 'g7', 'amber']]
        }
      ]
    },

    {
      id: 'dp-royal-fork-b',
      category: 'daily',
      side: 'b',
      difficulty: 'beginner',
      eco: 'تاکتیک چنگال',
      xp: 50,
      title: 'چنگال سلطنتی اسب سیاه (شکار وزیر!)',
      englishTitle: 'Black Royal Knight Fork',
      badge: 'برد وزیر در ۲ حرکت',
      summary: 'شاه و وزیر سفید هر دو روی خانه‌های سفید هم‌فاصله از اسب تو قرار دارند! بهترین پرش اسب را پیدا کن و وزیر سفید را شکار کن!',
      goal: 'با یک چنگال سلطنتی روی شاه و وزیر سفید، وزیر حریف را رایگان ببر!',
      startFen: '4r1k1/5ppp/8/8/3n4/8/5PPP/2QR2K1 b - - 0 1',
      steps: [
        {
          move: 'd4e2',
          prompt: 'خانه‌ای را پیدا کن که اسبت همزمان به شاه g1 کیش بدهد و به وزیر c1 حمله کند!',
          explain: 'Ne2+!! چنگال سلطنتی (Royal Fork)! سفید مجبور است شاهش را از کیش خارج کند و وزیرش را رها کند!',
          arrows: [['d4', 'e2', 'green'], ['e2', 'g1', 'amber'], ['e2', 'c1', 'amber']]
        },
        {
          move: 'g1f1',
          explain: 'شاه سفید از کیش فرار کرد و وزیرش را جا گذاشت!',
          arrows: [['g1', 'f1', 'red']]
        },
        {
          move: 'e2c1',
          prompt: 'وزیر سفید را بزن!',
          explain: 'Nxc1! یک وزیر کامل جلو افتادی و بازی به راحتی مال توست!',
          arrows: [['e2', 'c1', 'green']]
        }
      ]
    },

    {
      id: 'dp-promo-mate-w',
      category: 'daily',
      side: 'w',
      difficulty: 'intermediate',
      eco: 'مات با ترفیع',
      xp: 60,
      title: 'قربانی رخ برای تاج‌گذاری و کیش‌مات!',
      englishTitle: 'Rook Sacrifice into Promotion Mate',
      badge: 'ترفیع وزیر + کیش‌مات!',
      summary: 'پیاده‌ات فقط یک قدم تا عرض هشتم فاصله دارد! با قربانی رخ در e8 مدافع سیاه را بکشان و با ترفیع به وزیر ماتش کن!',
      goal: 'با Re8+! رخ سیاه را به e8 بکشان و سپس با dxe8=Q# کیش‌مات کن!',
      startFen: '2r3k1/3P1ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
      steps: [
        {
          move: 'e1e8',
          prompt: 'پیاده d7 آماده ترفیع است! اول با رخت در e8 کیش بده تا رخ سیاه را به دام بیندازی!',
          explain: 'Re8+!! THE ROOOOK!! سیاه هیچ حرکتی جز زدن رخ تو در e8 ندارد!',
          arrows: [['e1', 'e8', 'green'], ['d7', 'e8', 'amber']]
        },
        {
          move: 'c8e8',
          explain: 'رخ سیاه به اجبار رخ تو را زد.',
          arrows: [['c8', 'e8', 'red']]
        },
        {
          move: 'd7e8q',
          prompt: 'تاج‌گذاری و کیش‌مات!! با پیاده d7 رخ e8 را بزن و وزیر بساز!',
          explain: 'dxe8=Q# کیش‌مات!! چه پایانی! هم رخ را زدی، هم وزیر ساختی و هم همان لحظه ماتش کردی!',
          arrows: [['d7', 'e8', 'green']]
        }
      ]
    },

    {
      id: 'dp-queen-sac-backrank-w',
      category: 'daily',
      side: 'w',
      difficulty: 'intermediate',
      eco: 'مات در ۲ حرکت',
      xp: 55,
      title: 'قربانی وزیر در f8 برای مات با رخ a1!',
      englishTitle: 'Corner-to-Corner Queen Sac Mate',
      badge: 'قربانی وزیر + مات!',
      summary: 'پیاده‌های سیاه مثل دیوار راه فرار شاه خودش را بسته‌اند! با یک قربانی غیرمنتظره وزیر، راه مات رخ a1 را باز کن!',
      goal: 'با Qxf8+!! شاه سیاه را به f8 بکشان و با Ra8# در عرض آخر مات کن!',
      startFen: '1Q3rk1/4pppp/8/8/8/8/5PPP/R5K1 w - - 0 1',
      steps: [
        {
          move: 'b8f8',
          prompt: 'رخ f8 تنها محافظ عرض هشتم است! با وزیرت از b8 مستقیم رخ f8 را بزن!',
          explain: 'Qxf8+!! یک قربانی بی‌رحمانه در عرض هشتم! شاه سیاه مجبور است وزیر را بزند و در عرض هشتم گیر بیفتد!',
          arrows: [['b8', 'f8', 'green'], ['a1', 'a8', 'amber']]
        },
        {
          move: 'g8f8',
          explain: 'شاه سیاه به اجبار وزیرت را زد.',
          arrows: [['g8', 'f8', 'red']]
        },
        {
          move: 'a1a8',
          prompt: 'کیش‌مات!! رخت را تا آخر عرض هشتم (a8) بالا ببر!',
          explain: 'Ra8# کیش‌مات!! هر ۴ پیاده سیاه (e7-h7) راه فرار شاه خودش را قفل کردند!',
          arrows: [['a1', 'a8', 'green']]
        }
      ]
    },

    {
      id: 'dp-deflect-d1-b',
      category: 'daily',
      side: 'b',
      difficulty: 'intermediate',
      eco: 'مات در ۲ حرکت',
      xp: 55,
      title: 'انحراف رخ سفید و مات عرض اول با سیاه!',
      englishTitle: 'Black Deflection Mate in 2',
      badge: 'قربانی وزیر + مات!',
      summary: 'دو رخ سفید کنار هم در عرض اول هستند اما رخ d1 بی‌دفاع به نظر می‌رسد — با قربانی وزیر روی d1، مات برق‌آسا بساز!',
      goal: 'با Qxd1!! سفید را مجبور به زدن کن و با Rxd1# مات عرض اول بزن!',
      startFen: '3r2k1/5ppp/8/8/8/8/3q1PPP/3RR1K1 b - - 0 1',
      steps: [
        {
          move: 'd2d1',
          prompt: 'روی ستون d دو مهاجم داری و سفید در عرض اول گیر افتاده! با وزیرت رخ d1 را بزن!',
          explain: 'Qxd1!! سفید نمی‌تواند از دست مات روی e1 فرار کند و مجبور است وزیرت را با رخ e1 بزند!',
          arrows: [['d2', 'd1', 'green'], ['d8', 'd1', 'amber']]
        },
        {
          move: 'e1d1',
          explain: 'رخ e1 سفید به اجبار وزیرت را زد.',
          arrows: [['e1', 'd1', 'red']]
        },
        {
          move: 'd8d1',
          prompt: 'کیش‌مات!! با رخت رخ سفید را بزن!',
          explain: 'Rxd1# کیش‌مات!! تمیز، حساب‌شده و بدون هیچ نقصی!',
          arrows: [['d8', 'd1', 'green']]
        }
      ]
    },

    {
      id: 'dp-royal-fork-w',
      category: 'daily',
      side: 'w',
      difficulty: 'beginner',
      eco: 'تاکتیک چنگال',
      xp: 50,
      title: 'چنگال سلطنتی اسب سفید روی شاه و وزیر!',
      englishTitle: 'White Royal Knight Fork',
      badge: 'برد وزیر در ۲ حرکت',
      summary: 'اسب تو در f5 مثل عقاب بالای سر شاه و وزیر سیاه نشسته! پرش طلایی را پیدا کن و وزیر سیاه را شکار کن!',
      goal: 'با Ne7+!! به شاه و وزیر سیاه چنگال بزن و وزیر c6 را رایگان ببر!',
      startFen: 'r5k1/5ppp/2q5/5N2/8/8/5PPP/4R1K1 w - - 0 1',
      steps: [
        {
          move: 'f5e7',
          prompt: 'کدام خانه هم به شاه g8 کیش می‌دهد و هم به وزیر c6 حمله می‌کند؟ اسبت را بپر!',
          explain: 'Ne7+!! چنگال سلطنتی! سیاه مجبور است شاهش را حرکت دهد و وزیرش را دو دستی تقدیمت کند!',
          arrows: [['f5', 'e7', 'green'], ['e7', 'g8', 'amber'], ['e7', 'c6', 'amber']]
        },
        {
          move: 'g8f8',
          explain: 'شاه سیاه از کیش کنار رفت.',
          arrows: [['g8', 'f8', 'red']]
        },
        {
          move: 'e7c6',
          prompt: 'وزیر سیاه را بزن!',
          explain: 'Nxc6! یک وزیر کامل جلو افتادی! آفرین به دقتت!',
          arrows: [['e7', 'c6', 'green']]
        }
      ]
    }
  ];

  global.ChessAcademy = global.ChessAcademy || {};
  global.ChessAcademy.DAILY_PUZZLES = DAILY_PUZZLES;
})(window);

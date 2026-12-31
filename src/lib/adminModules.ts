export interface AdminModuleDef {
  name: string;
  displayTitle?: string;
  href: string;
  category: string;
  cardImage?: string;
  cardBg?: string;
  imageContain?: boolean;
  fullWidth?: boolean;
  premium?: boolean;
  requiresWhatsApp?: boolean;
  requiresAdminOrSuper?: boolean;
  requiresCareCellOrAdmin?: boolean;
  requiresParentOrg?: boolean;
  requiresPlatformSuperAdmin?: boolean;
  hideOnDashboard?: boolean;
  phase?: number;
  iconName:
    | 'Building2'
    | 'BookOpen'
    | 'BookPlus'
    | 'CalendarClock'
    | 'Mic'
    | 'Video'
    | 'Music'
    | 'Bell'
    | 'CalendarDays'
    | 'CalendarPlus'
    | 'Briefcase'
    | 'Heart'
    | 'Sparkles'
    | 'ClipboardCheck'
    | 'HeartHandshake'
    | 'Baby'
    | 'Users'
    | 'Droplets'
    | 'Gift'
    | 'Image'
    | 'MessageCircle'
    | 'PhoneCall'
    | 'Headset'
    | 'Sliders'
    | 'Wallet'
    | 'Wand2'
    | 'Award'
    | 'Shield'
    | 'CreditCard';
}

export interface AdminCategoryDef {
  title: string;
  iconName: 'BookOpen' | 'Users' | 'Calendar' | 'HeartHandshake' | 'Wand2' | 'Bell' | 'DollarSign' | 'Video' | 'Settings' | 'Headset';
  color: string;
  keywords: string[];
}

export const ADMIN_CATEGORIES: AdminCategoryDef[] = [
  {
    title: 'Content Management',
    iconName: 'BookOpen',
    color: '#0F766E',
    keywords: ['Promise', 'Sermons', 'New Sermon', 'Song'],
  },
  {
    title: 'Community & Members',
    iconName: 'Users',
    color: '#581C87',
    keywords: ['Member', 'Attendance', 'Prayer'],
  },
  {
    title: 'Events & Celebrations',
    iconName: 'Calendar',
    color: '#831843',
    keywords: ['Event', 'Celebration'],
  },
  {
    title: 'Ministry & Outreach',
    iconName: 'HeartHandshake',
    color: '#047857',
    keywords: ['Testimon', 'Care Cell', 'Volunteer', 'Kids', 'Job Circle', 'Matrimony'],
  },
  {
    title: 'AI Ministry Tools',
    iconName: 'Wand2',
    color: '#6D28D9',
    keywords: ['AI Sermon', 'AI Content', 'AI Thumbnail'],
  },
  {
    title: 'Communication',
    iconName: 'Bell',
    color: '#78350F',
    keywords: ['Notification', 'WhatsApp', 'Baptism'],
  },
  {
    title: 'Church Ledger',
    iconName: 'DollarSign',
    color: '#206A5D',
    keywords: ['Expense', 'Donation', 'Subscription'],
  },
  {
    title: 'Online Meeting Management',
    iconName: 'Video',
    color: '#4F46E5',
    keywords: ['Online Meeting', 'Gallery'],
  },
  {
    title: 'Administration',
    iconName: 'Settings',
    color: '#1E3A8A',
    keywords: ['Church Setting', 'Church Branch', 'App Admin', 'About', 'Contact', 'Schedule', 'Service Roster', 'Quiz', 'Bible Quiz'],
  },
  {
    title: 'Support',
    iconName: 'Headset',
    color: '#0284C7',
    keywords: ['Support'],
  },
];

export const FULL_WIDTH_MODULES = [
  'Songs',
  'Members',
  'Volunteer Management',
  'Subscription',
  'WeCelebrations',
  'Baptism',
  'We Christian Matrimony',
];

export const ADMIN_MODULES: AdminModuleDef[] = [
  {
    name: 'Church Branches',
    href: '/dashboard/admin/branches',
    category: 'Administration',
    cardImage: '/images/admin_cards/church_branches.jpg',
    requiresParentOrg: true,
    iconName: 'Building2',
    phase: 3,
  },
  // Content Management
  {
    name: 'Promises',
    href: '/dashboard/admin/promises',
    category: 'Content Management',
    cardImage: '/images/admin_cards/promise.png',
    cardBg: '#000000',
    premium: true,
    iconName: 'BookOpen',
    phase: 2,
  },
  {
    name: 'New Promise',
    href: '/dashboard/admin/promises?mode=new',
    category: 'Content Management',
    cardImage: '/images/admin_cards/new_promise.jpg',
    premium: true,
    iconName: 'BookPlus',
    phase: 2,
  },
  {
    name: 'Schedule',
    href: '/dashboard/admin/promises?mode=schedule',
    category: 'Administration',
    cardImage: '/images/admin_cards/schedule.png',
    premium: true,
    iconName: 'CalendarClock',
    phase: 2,
  },
  {
    name: 'Sermons',
    href: '/dashboard/admin/sermons',
    category: 'Content Management',
    cardImage: '/images/admin_cards/sermons.png',
    premium: true,
    iconName: 'Mic',
    phase: 2,
  },
  {
    name: 'New Sermon',
    href: '/dashboard/admin/sermons?mode=new',
    category: 'Content Management',
    cardImage: '/images/admin_cards/new_sermon.png',
    premium: true,
    iconName: 'Video',
    phase: 2,
  },
  {
    name: 'Songs',
    href: '/dashboard/admin/songs',
    category: 'Content Management',
    cardImage: '/images/admin_cards/songs.png',
    fullWidth: true,
    premium: true,
    iconName: 'Music',
    phase: 2,
  },

  // Communication
  {
    name: 'Notifications',
    href: '/dashboard/admin/notifications',
    category: 'Communication',
    cardImage: '/images/admin_cards/notification.png',
    iconName: 'Bell',
    phase: 3,
  },
  {
    name: 'Baptism',
    href: '/dashboard/admin/baptism',
    category: 'Communication',
    cardImage: '/images/admin_cards/baptism.png',
    fullWidth: true,
    premium: true,
    iconName: 'Droplets',
    phase: 3,
  },
  {
    name: 'WhatsApp',
    href: '/dashboard/admin/whatsapp',
    category: 'Communication',
    cardImage: '/images/admin_cards/whatsapp.png',
    premium: true,
    requiresWhatsApp: true,
    requiresAdminOrSuper: true,
    iconName: 'MessageCircle',
    phase: 4,
  },

  // Events & Celebrations
  {
    name: 'Events',
    href: '/dashboard/admin/events',
    category: 'Events & Celebrations',
    cardImage: '/images/admin_cards/events.png',
    premium: true,
    iconName: 'CalendarDays',
    phase: 2,
  },
  {
    name: 'New Event',
    href: '/dashboard/admin/events?mode=new',
    category: 'Events & Celebrations',
    cardImage: '/images/admin_cards/new_event.png',
    premium: true,
    iconName: 'CalendarPlus',
    phase: 2,
  },
  {
    name: 'Pastor Event',
    href: '/dashboard/admin/pastor-events',
    category: 'Events & Celebrations',
    cardImage: '/images/admin_cards/pastor_event.png',
    premium: true,
    iconName: 'Briefcase',
    phase: 6,
  },
  {
    name: 'Celebrations',
    href: '/dashboard/admin/celebrations',
    category: 'Events & Celebrations',
    cardImage: '/images/admin_cards/celebrations.png',
    premium: true,
    iconName: 'Gift',
    phase: 4,
  },
  {
    name: 'WeCelebrations',
    href: '/dashboard/admin/wecelebrations',
    category: 'Events & Celebrations',
    cardImage: '/images/admin_cards/wecelebrations.png',
    fullWidth: true,
    premium: true,
    requiresWhatsApp: true,
    requiresAdminOrSuper: true,
    iconName: 'Sparkles',
    phase: 4,
  },

  // Community & Members
  {
    name: 'Prayers',
    href: '/dashboard/admin/prayers',
    category: 'Community & Members',
    cardImage: '/images/admin_cards/prayer.png',
    imageContain: true,
    premium: true,
    iconName: 'Heart',
    phase: 2,
  },
  {
    name: 'Attendance',
    href: '/dashboard/admin/attendance',
    category: 'Community & Members',
    cardImage: '/images/admin_cards/attendance.png',
    iconName: 'ClipboardCheck',
    phase: 3,
  },
  {
    name: 'Members',
    href: '/dashboard/admin/members',
    category: 'Community & Members',
    cardImage: '/images/admin_cards/members.png',
    cardBg: 'rgb(244, 224, 217)',
    imageContain: true,
    fullWidth: true,
    iconName: 'Users',
    phase: 3,
  },

  // Ministry & Outreach
  {
    name: 'Testimonies',
    href: '/dashboard/admin/testimonies',
    category: 'Ministry & Outreach',
    cardImage: '/images/admin_cards/testimonies.jpg',
    imageContain: true,
    iconName: 'Sparkles',
    phase: 3,
  },
  {
    name: 'Care Cells',
    href: '/dashboard/admin/care-cells',
    category: 'Ministry & Outreach',
    cardImage: '/images/admin_cards/care_cells.jpg',
    imageContain: true,
    requiresCareCellOrAdmin: true,
    iconName: 'HeartHandshake',
    phase: 5,
  },
  {
    name: 'Kids Ministry',
    href: '/dashboard/admin/kids-ministry',
    category: 'Ministry & Outreach',
    cardImage: '/images/admin_cards/kids_ministry.jpg',
    iconName: 'Baby',
    phase: 5,
  },
  {
    name: 'Job Circle',
    href: '/dashboard/admin/job-circle',
    category: 'Ministry & Outreach',
    cardImage: '/images/admin_cards/job_circle.jpg',
    iconName: 'Briefcase',
    phase: 5,
  },
  {
    name: 'Volunteer Management',
    href: '/dashboard/admin/volunteers',
    category: 'Ministry & Outreach',
    cardImage: '/images/admin_cards/volunteer_management.jpg',
    fullWidth: true,
    iconName: 'HeartHandshake',
    phase: 3,
  },
  {
    name: 'We Christian Matrimony',
    href: '/dashboard/admin/matrimony',
    category: 'Ministry & Outreach',
    cardImage: '/images/admin_cards/we_christian_matrimony.jpg',
    fullWidth: true,
    requiresPlatformSuperAdmin: true,
    iconName: 'HeartHandshake',
    phase: 7,
  },

  // AI Ministry Tools
  {
    name: 'AI Sermon Assistant',
    displayTitle: 'AI Sermon\nAssistant',
    href: '/dashboard/admin/ai-sermon',
    category: 'AI Ministry Tools',
    cardImage: '/images/admin_cards/ai_sermon.jpg',
    premium: true,
    iconName: 'Sparkles',
    phase: 6,
  },
  {
    name: 'AI Thumbnail Creation',
    displayTitle: 'AI Thumbnail\nCreation',
    href: '/dashboard/admin/ai-thumbnail',
    category: 'AI Ministry Tools',
    cardImage: '/images/admin_cards/ai_content.jpg',
    premium: true,
    iconName: 'Wand2',
    phase: 6,
  },

  // Church Ledger
  {
    name: 'Expense',
    href: '/dashboard/admin/finance',
    category: 'Church Ledger',
    cardImage: '/images/admin_cards/expense.png',
    premium: true,
    iconName: 'Wallet',
    phase: 6,
  },
  {
    name: 'Donations',
    href: '/dashboard/admin/donations',
    category: 'Church Ledger',
    cardImage: '/images/admin_cards/donations.png',
    premium: true,
    iconName: 'HeartHandshake',
    phase: 6,
  },
  {
    name: 'Subscription',
    href: '/dashboard/admin/subscriptions',
    category: 'Church Ledger',
    cardImage: '/images/admin_cards/subscription.png',
    cardBg: '#F2EAE0',
    imageContain: true,
    fullWidth: true,
    iconName: 'CreditCard',
    phase: 6,
  },

  // Online Meeting Management
  {
    name: 'Online Meetings',
    href: '/dashboard/admin/online-meetings',
    category: 'Online Meeting Management',
    cardImage: '/images/admin_cards/online_meetings.jpg',
    premium: true,
    iconName: 'Video',
    phase: 3,
  },
  {
    name: 'New Online Meeting',
    href: '/dashboard/admin/online-meetings?mode=new',
    category: 'Online Meeting Management',
    cardImage: '/images/admin_cards/new_online_meeting.png',
    premium: true,
    hideOnDashboard: true,
    iconName: 'Video',
    phase: 3,
  },
  {
    name: 'Gallery',
    href: '/dashboard/admin/gallery',
    category: 'Online Meeting Management',
    cardImage: '/images/admin_cards/gallery.png',
    premium: true,
    iconName: 'Image',
    phase: 4,
  },

  // Administration
  {
    name: 'Service Roster',
    displayTitle: 'Service Roster\n& Teams',
    href: '/dashboard/admin/service-roster',
    category: 'Administration',
    cardImage: '/images/admin_cards/service_roster.png',
    iconName: 'ClipboardCheck',
    phase: 3,
  },
  {
    name: 'Bible Quiz',
    href: '/dashboard/admin/bible-quiz',
    category: 'Administration',
    cardImage: '/images/admin_cards/bible_quiz.jpg',
    premium: true,
    iconName: 'Award',
    phase: 5,
  },
  {
    name: 'About Us',
    displayTitle: 'About Us',
    href: '/dashboard/admin/about-us',
    category: 'Administration',
    cardImage: '/images/admin_cards/about_us.png',
    iconName: 'Building2',
    phase: 3,
  },
  {
    name: 'Contact Us',
    href: '/dashboard/admin/contact-us',
    category: 'Administration',
    cardImage: '/images/admin_cards/contact_us.png',
    iconName: 'PhoneCall',
    phase: 3,
  },
  {
    name: 'Church Settings',
    href: '/dashboard/admin/settings',
    category: 'Administration',
    cardImage: '/images/admin_cards/church_settings.png',
    cardBg: 'rgb(202, 221, 236)',
    imageContain: true,
    iconName: 'Sliders',
    phase: 3,
  },
  {
    name: 'App Admin',
    href: '/dashboard/admin/app-admin',
    category: 'Administration',
    cardImage: '/images/admin_cards/app_admin.png',
    requiresPlatformSuperAdmin: true,
    iconName: 'Shield',
    phase: 7,
  },

  // Support
  {
    name: 'Support Team',
    href: '/dashboard/admin/support-team',
    category: 'Support',
    cardImage: '/images/support_bg.png',
    iconName: 'Headset',
    phase: 3,
  },
];

export function isSubscriptionExpired(church: any): boolean {
  if (!church || !church.subscription) return false;
  const status = String(church.subscription.status || '').toLowerCase();
  if (status === 'expired' || status === 'cancelled' || status === 'canceled' || status === 'inactive') {
    return true;
  }
  const rawValid = church.subscription.validUntil || church.subscription.trialEndsAt;
  if (!rawValid) return false;
  let validDate: Date | null = null;
  if (rawValid instanceof Date) validDate = rawValid;
  else if (typeof rawValid === 'string' || typeof rawValid === 'number') validDate = new Date(rawValid);
  else if (typeof rawValid?.toDate === 'function') validDate = rawValid.toDate();
  else if (typeof rawValid?.seconds === 'number') validDate = new Date(rawValid.seconds * 1000);
  if (!validDate || Number.isNaN(validDate.getTime())) return false;
  return validDate.getTime() < Date.now();
}

export function getCategoryForModule(modName: string): AdminCategoryDef {
  for (const cat of ADMIN_CATEGORIES) {
    if (cat.keywords.some((kw) => modName.includes(kw))) {
      return cat;
    }
  }
  return ADMIN_CATEGORIES.find((c) => c.title === 'Administration') || ADMIN_CATEGORIES[ADMIN_CATEGORIES.length - 1];
}

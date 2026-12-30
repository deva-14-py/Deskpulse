import type {
  AppState,
  BusinessBrain,
  DayTiming,
  Enquiry,
  ExpenseRecord,
  InvoiceDoc,
  OverviewMetricsPoint,
  PipelineLead,
  SimulatorScenario,
  StudioHistoryItem,
} from "@/types";
import { todayISO } from "@/lib/utils";

const STANDARD_WEEK: DayTiming[] = [
  { day: "Mon", open: "10:00", close: "20:00", closed: false },
  { day: "Tue", open: "10:00", close: "20:00", closed: false },
  { day: "Wed", open: "10:00", close: "20:00", closed: false },
  { day: "Thu", open: "10:00", close: "20:30", closed: false },
  { day: "Fri", open: "10:00", close: "21:00", closed: false },
  { day: "Sat", open: "09:30", close: "21:00", closed: false },
  { day: "Sun", open: "11:00", close: "19:00", closed: false },
];

export const DEFAULT_BRAIN: BusinessBrain = {
  businessName: "Aura Glow Studio",
  category: "Salon & Skin Wellness",
  tagline: "Precision hair, skin rituals & bridal artistry",
  ownerName: "Meera Kapoor",
  phone: "+91 98201 44510",
  email: "hello@auraglowstudio.in",
  address: "14B Indiranagar 100ft Rd, Bengaluru 560038",
  website: "auraglowstudio.in",
  currency: "INR",
  taxRate: 18,
  taxLabel: "GST",
  brandTone: "Warm, concise, boutique-premium, and helpful without sounding robotic.",
  bookingPolicy:
    "Weekend & bridal slots require a 25% refundable advance. Free rescheduling up to 12 hours before the appointment.",
  paymentInstructions:
    "UPI: auraglow@okaxis | Bank: HDFC Indiranagar (A/C 50200049182311, IFSC HDFC0000240). Payment due on booking confirmation.",
  timings: STANDARD_WEEK,
  services: [
    {
      id: "srv_1",
      name: "Signature HydraFacial Glow",
      price: 3800,
      unit: "60 min",
      description: "Deep cleanse, gentle exfoliation, hydration infusion & LED therapy.",
    },
    {
      id: "srv_2",
      name: "Keratin Smooth Ritual",
      price: 6500,
      unit: "150 min",
      description: "Formaldehyde-free frizz control with glossy shine up to 4 months.",
    },
    {
      id: "srv_3",
      name: "Precision Haircut & Blowout",
      price: 1200,
      unit: "45 min",
      description: "Consultation, wash, tailored cut, and signature bouncy finish.",
    },
    {
      id: "srv_4",
      name: "Bridal Makeup & Hair Trial",
      price: 4500,
      unit: "120 min",
      description: "Complete HD/Airbrush look preview with draping guidance.",
    },
    {
      id: "srv_5",
      name: "Full Bridal Day Package",
      price: 22000,
      unit: "per event",
      description: "Airbrush makeup, hair styling, lash set, saree/lehenga draping & touch-up kit.",
    },
    {
      id: "srv_6",
      name: "Aroma Deep Tissue Spa",
      price: 2900,
      unit: "75 min",
      description: "Full-body stress relief massage with warm botanical oils.",
    },
  ],
  faqs: [
    {
      id: "faq_1",
      question: "Do you offer parking?",
      answer: "Yes! Complimentary valet parking is available right outside our 100ft Rd entrance.",
    },
    {
      id: "faq_2",
      question: "What products do you use?",
      answer: "We use dermatologist-tested, sulfate-free ranges including Olaplex, Kérastase, and Dermalogica.",
    },
    {
      id: "faq_3",
      question: "Do you do group or corporate wellness bookings?",
      answer: "Yes, we offer custom team packages for 4+ guests with a 15% weekday group discount.",
    },
    {
      id: "faq_4",
      question: "Can I cancel or reschedule?",
      answer: "Yes, free rescheduling is allowed up to 12 hours prior. Late cancellations forfeit the slot hold.",
    },
    {
      id: "faq_5",
      question: "Is bridal makeup available at the venue?",
      answer: "Yes! On-location bridal services are available within Bengaluru with a ₹3,500 travel fee.",
    },
  ],
  autopilot: {
    autoSendReplies: false,
    strictKnowledgeBaseOnly: true,
    showConfidenceScores: true,
    followUpThresholdHours: 16,
  },
  connections: {
    whatsapp: {
      connected: true,
      statusLabel: "Simulator Active",
      identifier: "+91 98201 44510 (Cloud API Ready)",
      webhookUrl: "https://your-domain.com/api/webhooks/whatsapp",
    },
    gmail: {
      connected: true,
      statusLabel: "Simulator Active",
      identifier: "hello@auraglowstudio.in (OAuth Ready)",
      webhookUrl: "https://your-domain.com/api/webhooks/gmail",
    },
    googleBusiness: {
      connected: false,
      statusLabel: "Ready to Connect",
      identifier: "Aura Glow Studio · 4.9★ (312 reviews)",
      webhookUrl: "https://your-domain.com/api/webhooks/google-reviews",
    },
  },
};

export const INDUSTRY_PRESETS: Record<string, Partial<BusinessBrain>> = {
  salon: {
    businessName: "Aura Glow Studio",
    category: "Salon & Skin Wellness",
    tagline: "Precision hair, skin rituals & bridal artistry",
    services: DEFAULT_BRAIN.services,
    faqs: DEFAULT_BRAIN.faqs,
  },
  dental: {
    businessName: "PearlLine Dental Care",
    category: "Modern Dental Clinic",
    tagline: "Pain-free smile makeovers & family dentistry",
    services: [
      { id: "d1", name: "Digital Smile Consultation", price: 800, unit: "30 min", description: "3D intraoral scan + personalized treatment roadmap." },
      { id: "d2", name: "Scaling & Ultrasonic Polish", price: 2200, unit: "45 min", description: "Gentle stain & plaque removal with fluoride finish." },
      { id: "d3", name: "In-Office Laser Whitening", price: 9500, unit: "60 min", description: "Up to 6 shades brighter in a single visit." },
      { id: "d4", name: "Clear Aligner Starter Kit", price: 48000, unit: "per plan", description: "Custom invisible aligners with monthly check-ins." },
    ],
    faqs: [
      { id: "df1", question: "Do you accept dental insurance?", answer: "Yes, we provide itemized GST receipts for all cashless/reimbursement claims." },
      { id: "df2", question: "Are evening slots available?", answer: "Yes, consultations run until 8 PM Mon–Sat." },
    ],
  },
  bakery: {
    businessName: "Crumb & Copper",
    category: "Artisan Bakery & Café",
    tagline: "Small-batch sourdough, celebration cakes & corporate boxes",
    services: [
      { id: "b1", name: "Belgian Truffle Celebration Cake", price: 1850, unit: "1 kg", description: "Dark 70% ganache, handcrafted lettering & gold leaf." },
      { id: "b2", name: "Corporate Brunch Box", price: 650, unit: "per box", description: "Croissant, savoury tart, cold brew & brownie." },
      { id: "b3", name: "Two-Tier Wedding Cake", price: 9500, unit: "4 kg", description: "Custom floral buttercream, tasting box included." },
      { id: "b4", name: "Assorted Macaron Gift Box", price: 1100, unit: "box of 12", description: "Pistachio, salted caramel, raspberry & hazelnut." },
    ],
    faqs: [
      { id: "bf1", question: "How much notice for custom cakes?", answer: "48 hours for celebration cakes and 10 days for tiered wedding cakes." },
      { id: "bf2", question: "Do you make eggless cakes?", answer: "Yes! All classic flavours are available 100% eggless at no extra charge." },
    ],
  },
  interiors: {
    businessName: "Studio North Interiors",
    category: "Residential & Office Interiors",
    tagline: "Warm minimalist turnkey spaces built on schedule",
    services: [
      { id: "i1", name: "Site Visit & Concept Deck", price: 5000, unit: "per visit", description: "Full measurement, moodboard & ballpark BOQ (adjustable on project)." },
      { id: "i2", name: "Modular Kitchen Package", price: 240000, unit: "starting", description: "Marine-ply cabinetry, quartz counter & soft-close hardware." },
      { id: "i3", name: "2BHK Turnkey Design", price: 680000, unit: "starting", description: "Living, dining, kitchen, 2 bedrooms, lighting & styling." },
    ],
    faqs: [
      { id: "if1", question: "What is your typical timeline?", answer: "Modular kitchens take 35 days; full 2BHK turnkey finishes in 75–90 days." },
      { id: "if2", question: "Do you provide a warranty?", answer: "Yes, 10-year hardware warranty and 5-year carpentry finish warranty." },
    ],
  },
};

function hoursAgo(h: number): string {
  return new Date(Date.now() - h * 3600000).toISOString();
}

function minsAgo(m: number): string {
  return new Date(Date.now() - m * 60000).toISOString();
}

export function buildChartSeries(): OverviewMetricsPoint[] {
  const counts = [
    [18, 15, 12, 6],
    [22, 19, 15, 7],
    [19, 17, 13, 6],
    [26, 23, 18, 8],
    [31, 28, 22, 9],
    [35, 31, 24, 11],
    [29, 26, 20, 9],
    [24, 21, 16, 8],
    [28, 25, 19, 9],
    [33, 30, 23, 10],
    [37, 34, 25, 12],
    [42, 39, 29, 13],
    [39, 36, 27, 12],
    [34, 31, 23, 11],
    [38, 35, 26, 12],
    [45, 42, 31, 14],
    [41, 38, 28, 13],
    [48, 44, 33, 15],
    [52, 49, 36, 16],
    [46, 43, 31, 15],
    [49, 46, 33, 16],
    [55, 51, 38, 17],
    [58, 54, 41, 17],
    [51, 48, 35, 16],
    [62, 58, 43, 19],
    [67, 63, 47, 20],
    [64, 60, 44, 20],
    [71, 67, 49, 22],
    [68, 65, 48, 20],
    [74, 70, 52, 22],
  ];

  return counts.map(([enquiries, autoResolved, whatsapp, email], idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (counts.length - 1 - idx));
    return {
      date: d.toISOString().split("T")[0],
      label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      enquiries,
      autoResolved,
      whatsapp,
      email,
    };
  });
}

export function createInitialEnquiries(): Enquiry[] {
  return [
    {
      id: "enq_ananya",
      channel: "whatsapp",
      customerName: "Ananya Sharma",
      customerContact: "+91 98450 22914",
      avatarInitials: "AS",
      messages: [
        {
          id: "m1",
          sender: "customer",
          text: "Hi! Do you have a slot this Saturday around 2 PM for a Bridal Makeup Trial? Also do you do venue visits in Whitefield?",
          timestamp: minsAgo(14),
          status: "read",
        },
        {
          id: "m2",
          sender: "ai",
          text: "Hi Ananya! Yes, we'd love to host you for a Bridal Makeup & Hair Trial (120 min, ₹4,500) this Saturday at 2:00 PM. We also offer on-location bridal services across Bengaluru for a ₹3,500 travel fee. Would you like me to hold Saturday 2 PM? A 25% refundable advance confirms the slot.",
          timestamp: minsAgo(13),
          status: "draft",
          source: "demo",
        },
      ],
      status: "draft_ready",
      temperature: "hot",
      createdAt: minsAgo(14),
      lastActivityAt: minsAgo(13),
      lastCustomerMessageAt: minsAgo(14),
      unread: true,
      ownerAlert: "🔥 Hot Bridal lead (₹25.5k potential) — Ananya asked for Sat 2 PM trial + Whitefield venue visit.",
      aiDraftReply:
        "Hi Ananya! Yes, we'd love to host you for a Bridal Makeup & Hair Trial (120 min, ₹4,500) this Saturday at 2:00 PM. We also offer on-location bridal services across Bengaluru for a ₹3,500 travel fee. Would you like me to hold Saturday 2 PM? A 25% refundable advance confirms the slot.",
      aiConfidence: 96,
      aiSource: "demo",
      extracted: {
        customerName: "Ananya Sharma",
        contact: "+91 98450 22914",
        service: "Bridal Makeup & Hair Trial",
        preferredDate: todayISO(2),
        preferredTime: "2:00 PM",
        quantity: 1,
        estimatedValue: 4500,
        intent: "Bridal Booking + Venue Inquiry",
        confidence: 96,
        notes: "Interested in Whitefield on-location bridal package (+₹3,500 travel fee).",
      },
      followUpSentCount: 0,
    },
    {
      id: "enq_rohan",
      channel: "email",
      customerName: "Rohan Malhotra",
      customerContact: "rohan.malhotra@vertexlabs.co",
      avatarInitials: "RM",
      subject: "Corporate Wellness Day — Quote for 12 Team Members",
      messages: [
        {
          id: "m3",
          sender: "customer",
          text: "Hello Aura Glow team,\n\nWe're planning a team wellness afternoon next Thursday for 12 colleagues (mix of HydraFacials and Aroma Deep Tissue Spa). Do you offer group pricing and GST invoicing?\n\nBest,\nRohan Malhotra\nPeople Ops, VertexLabs",
          timestamp: minsAgo(52),
          status: "read",
        },
        {
          id: "m4",
          sender: "ai",
          text: "Hi Rohan,\n\nThank you for reaching out! We'd be delighted to host VertexLabs next Thursday.\n\nFor groups of 4+ guests on weekdays, we offer a 15% group discount:\n• Signature HydraFacial Glow (60 min): ₹3,800/guest\n• Aroma Deep Tissue Spa (75 min): ₹2,900/guest\n\nFor 12 guests (estimated 6 of each), that comes to ₹34,170 after the 15% discount (+ 18% GST with a proper tax invoice). Complimentary valet parking is included.\n\nShould I send over a formal PDF quote for your team?\n\nWarm regards,\nAura Glow Studio",
          timestamp: minsAgo(50),
          status: "sent",
          source: "demo",
        },
      ],
      status: "replied",
      temperature: "hot",
      createdAt: minsAgo(52),
      lastActivityAt: minsAgo(50),
      lastCustomerMessageAt: minsAgo(52),
      unread: true,
      ownerAlert: "💼 High-value corporate quote (₹34.2k+) sent to VertexLabs for 12 guests next Thursday.",
      aiDraftReply: "",
      aiConfidence: 98,
      aiSource: "demo",
      extracted: {
        customerName: "Rohan Malhotra",
        contact: "rohan.malhotra@vertexlabs.co",
        service: "Group Wellness Package (HydraFacial + Spa)",
        preferredDate: todayISO(5),
        preferredTime: "3:00 PM",
        quantity: 12,
        estimatedValue: 34170,
        intent: "Corporate Bulk Quote",
        confidence: 98,
        notes: "Needs formal GST invoice; 15% weekday group discount applied.",
      },
      followUpSentCount: 0,
    },
    {
      id: "enq_priya",
      channel: "whatsapp",
      customerName: "Priya Nair",
      customerContact: "+91 97412 88301",
      avatarInitials: "PN",
      messages: [
        {
          id: "m5",
          sender: "customer",
          text: "Hey! How much is Keratin Smooth Ritual for shoulder-length hair? And do you use sulfate-free products?",
          timestamp: hoursAgo(22),
          status: "read",
        },
        {
          id: "m6",
          sender: "ai",
          text: "Hi Priya! Our Keratin Smooth Ritual is ₹6,500 (150 min) and lasts up to 4 months. Yes, it's formaldehyde-free and we use dermatologist-tested, sulfate-free ranges like Olaplex & Kérastase. Would you like to book a weekday slot?",
          timestamp: hoursAgo(22),
          status: "read",
          source: "demo",
        },
      ],
      status: "cold_flagged",
      temperature: "warm",
      createdAt: hoursAgo(22),
      lastActivityAt: hoursAgo(22),
      lastCustomerMessageAt: hoursAgo(22),
      unread: false,
      ownerAlert: "⏳ Cold lead alert — Priya Nair asked about Keratin (₹6,500) 22h ago with no reply.",
      aiDraftReply: "",
      aiConfidence: 94,
      aiSource: "demo",
      extracted: {
        customerName: "Priya Nair",
        contact: "+91 97412 88301",
        service: "Keratin Smooth Ritual",
        preferredDate: todayISO(3),
        preferredTime: "Flexible",
        quantity: 1,
        estimatedValue: 6500,
        intent: "Pricing Enquiry",
        confidence: 94,
        notes: "Asked specifically about sulfate-free formulations.",
      },
      followUpSentCount: 0,
    },
    {
      id: "enq_kavya",
      channel: "email",
      customerName: "Kavya Reddy",
      customerContact: "kavya.reddy@gmail.com",
      avatarInitials: "KR",
      subject: "Full Bridal Package availability for Feb wedding",
      messages: [
        {
          id: "m7",
          sender: "customer",
          text: "Hi Meera, I'm getting married in early February and loved your Instagram portfolio. Could you share what's included in the Full Bridal Day Package and your cancellation policy?",
          timestamp: hoursAgo(54),
          status: "read",
        },
        {
          id: "m8",
          sender: "ai",
          text: "Hi Kavya! Congratulations on your upcoming wedding. Our Full Bridal Day Package is ₹22,000 per event and includes airbrush makeup, hair styling, lash set, saree/lehenga draping, and a touch-up kit. Bridal slots are held with a 25% refundable advance, and free rescheduling is available up to 12 hours prior. Would you like to pencil in a quick call or trial?",
          timestamp: hoursAgo(53),
          status: "read",
          source: "demo",
        },
      ],
      status: "cold_flagged",
      temperature: "cold",
      createdAt: hoursAgo(54),
      lastActivityAt: hoursAgo(53),
      lastCustomerMessageAt: hoursAgo(54),
      unread: false,
      ownerAlert: "🚨 Follow-up overdue (53h) — Kavya Reddy bridal package enquiry (₹22,000) hasn't replied.",
      aiDraftReply: "",
      aiConfidence: 95,
      aiSource: "demo",
      extracted: {
        customerName: "Kavya Reddy",
        contact: "kavya.reddy@gmail.com",
        service: "Full Bridal Day Package",
        preferredDate: todayISO(35),
        preferredTime: "Morning",
        quantity: 1,
        estimatedValue: 22000,
        intent: "Bridal Package Enquiry",
        confidence: 95,
        notes: "Referred from Instagram portfolio; waiting for confirmation.",
      },
      followUpSentCount: 0,
    },
    {
      id: "enq_sneha",
      channel: "whatsapp",
      customerName: "Sneha Iyer",
      customerContact: "+91 99001 56421",
      avatarInitials: "SI",
      messages: [
        {
          id: "m9",
          sender: "customer",
          text: "Confirmed for Friday 5 PM HydraFacial! See you then. Is parking available?",
          timestamp: hoursAgo(4),
          status: "read",
        },
        {
          id: "m10",
          sender: "ai",
          text: "You're all set for Friday at 5:00 PM for your Signature HydraFacial Glow (₹3,800). Yes, we have complimentary valet parking right outside our 100ft Rd entrance. See you soon, Sneha!",
          timestamp: hoursAgo(4),
          status: "read",
          source: "demo",
        },
      ],
      status: "booked",
      temperature: "hot",
      createdAt: hoursAgo(5),
      lastActivityAt: hoursAgo(4),
      lastCustomerMessageAt: hoursAgo(4),
      unread: false,
      ownerAlert: "✅ Booking confirmed — Sneha Iyer booked HydraFacial for Friday 5:00 PM (₹3,800).",
      aiDraftReply: "",
      aiConfidence: 99,
      aiSource: "demo",
      extracted: {
        customerName: "Sneha Iyer",
        contact: "+91 99001 56421",
        service: "Signature HydraFacial Glow",
        preferredDate: todayISO(1),
        preferredTime: "5:00 PM",
        quantity: 1,
        estimatedValue: 3800,
        intent: "Confirmed Booking",
        confidence: 99,
        notes: "Requested valet parking info — answered automatically.",
      },
      followUpSentCount: 0,
    },
    {
      id: "enq_arjun",
      channel: "whatsapp",
      customerName: "Arjun Deshmukh",
      customerContact: "+91 98860 11209",
      avatarInitials: "AD",
      messages: [
        {
          id: "m11",
          sender: "customer",
          text: "Hi, looking for a gift voucher for my wife — maybe a spa + haircut combo. How much would that be?",
          timestamp: hoursAgo(31),
          status: "read",
        },
        {
          id: "m12",
          sender: "ai",
          text: "Hi Arjun! That makes a wonderful gift. Aroma Deep Tissue Spa (₹2,900) + Precision Haircut & Blowout (₹1,200) comes to ₹4,100 total (plus GST). We can prepare a digital voucher immediately via UPI!",
          timestamp: hoursAgo(30),
          status: "read",
          source: "demo",
        },
      ],
      status: "cold_flagged",
      temperature: "warm",
      createdAt: hoursAgo(31),
      lastActivityAt: hoursAgo(30),
      lastCustomerMessageAt: hoursAgo(31),
      unread: false,
      ownerAlert: "⏳ Cold lead (30h) — Arjun asked for a ₹4,100 gift voucher combo.",
      aiDraftReply: "",
      aiConfidence: 91,
      aiSource: "demo",
      extracted: {
        customerName: "Arjun Deshmukh",
        contact: "+91 98860 11209",
        service: "Aroma Deep Tissue Spa + Haircut Combo",
        preferredDate: todayISO(2),
        preferredTime: "Voucher Delivery",
        quantity: 1,
        estimatedValue: 4100,
        intent: "Gift Voucher Enquiry",
        confidence: 91,
        notes: "High conversion potential with a polite reminder.",
      },
      followUpSentCount: 0,
    },
  ];
}

export const SIMULATOR_SCENARIOS: SimulatorScenario[] = [
  {
    id: "sc_weekend_facial",
    label: "Weekend HydraFacial Slot",
    channel: "whatsapp",
    customerName: "Neha Verma",
    customerContact: "+91 98111 70432",
    tag: "Hot Booking",
    message:
      "Hi! Do you have two slots tomorrow evening around 5:30 PM for the Signature HydraFacial Glow? Coming with my sister. Also is parking free?",
  },
  {
    id: "sc_bridal_email",
    label: "Bridal Inquiry + Venue Fee",
    channel: "email",
    customerName: "Divya Menon",
    customerContact: "divya.menon@outlook.com",
    subject: "Bridal makeup quote for March reception in Koramangala",
    tag: "High Value",
    message:
      "Hello team, I'd love a quote for the Full Bridal Day Package plus on-location travel for my Koramangala reception on March 14. Do you require an advance to lock the date?",
  },
  {
    id: "sc_reschedule",
    label: "Keratin + Reschedule Policy",
    channel: "whatsapp",
    customerName: "Tanvi Joshi",
    customerContact: "+91 96200 39811",
    tag: "FAQ + Price",
    message:
      "Hey, how long does the Keratin Smooth Ritual take and how much is it? Asking because I might need to reschedule if my flight changes.",
  },
  {
    id: "sc_corp_email",
    label: "Team Spa Offsite (6 Guests)",
    channel: "email",
    customerName: "Siddharth Rao",
    customerContact: "sid.rao@finpulse.in",
    subject: "Friday afternoon spa booking for 6 founders",
    tag: "Corporate",
    message:
      "Hi Aura Glow, we'd like to book 6 Aroma Deep Tissue Spa sessions next Friday at 4 PM. Can we get the weekday group discount and a GST invoice?",
  },
];

export const INITIAL_INVOICES: InvoiceDoc[] = [
  {
    id: "inv_seed_1",
    docType: "quote",
    invoiceNumber: "QT-26-1041",
    issueDate: todayISO(0),
    dueDate: todayISO(7),
    enquiryId: "enq_rohan",
    customerName: "Rohan Malhotra (VertexLabs)",
    customerContact: "rohan.malhotra@vertexlabs.co",
    customerAddress: "HSR Layout Sector 2, Bengaluru",
    items: [
      { id: "li_1", description: "Signature HydraFacial Glow (60 min)", quantity: 6, unitPrice: 3800 },
      { id: "li_2", description: "Aroma Deep Tissue Spa (75 min)", quantity: 6, unitPrice: 2900 },
    ],
    discount: 6030, // 15% group discount
    taxRate: 18,
    notes: "Includes 15% weekday corporate group discount and complimentary valet parking.",
    accentColor: "#6366f1",
    status: "sent",
    createdAt: hoursAgo(1),
  },
];

export const INITIAL_STUDIO_HISTORY: StudioHistoryItem[] = [
  {
    id: "sh_1",
    kind: "review",
    platform: "Google Review",
    rating: 5,
    inputSummary: "Ritu S. — Loved the HydraFacial & warm staff!",
    output:
      "Thank you so much for the lovely 5-star review, Ritu! We're thrilled you loved your Signature HydraFacial Glow and felt pampered by our team. Can't wait to welcome you back to Aura Glow Studio soon!",
    source: "demo",
    createdAt: hoursAgo(6),
  },
];

export const REVIEW_PRESETS = [
  {
    label: "5★ Glowing Facial",
    rating: 5,
    name: "Ritu Kulkarni",
    text: "Hands down the best HydraFacial experience in Indiranagar! Super calming ambience, zero pushy upsells, and my skin genuinely glowed for a week.",
  },
  {
    label: "3★ Slight Wait Time",
    rating: 3,
    name: "Karthik Rao",
    text: "Great haircut quality and friendly stylist, though I had to wait 20 minutes past my 6 PM Saturday appointment. Would appreciate better scheduling.",
  },
  {
    label: "2★ Billing Confusion",
    rating: 2,
    name: "Megha Sinha",
    text: "Loved the spa massage itself, but GST wasn't mentioned when I quickly asked for prices at reception. Hope you make quotes clearer.",
  },
];

export const MARKETING_TEMPLATES = [
  {
    label: "Weekend Flash Slot",
    platform: "WhatsApp Broadcast" as const,
    topic: "3 rare Saturday afternoon openings left for HydraFacial & Keratin",
    vibe: "Punchy & Modern" as const,
    offer: "Complimentary hair wash & blow-dry on bookings confirmed today",
  },
  {
    label: "Bridal Season Open",
    platform: "Instagram Post" as const,
    topic: "2027 Bridal Trial dates now open for early booking",
    vibe: "Luxury / Premium" as const,
    offer: "Complimentary skin prep consultation with every Full Bridal booking",
  },
  {
    label: "Weekday Group Perk",
    platform: "Instagram Story" as const,
    topic: "Bring 4+ friends or coworkers for a midweek glow reset",
    vibe: "Warm Local" as const,
    offer: "15% off all weekday group wellness bookings",
  },
];

export function createInitialPipelineLeads(): PipelineLead[] {
  return [
    {
      id: "lead_ananya",
      name: "Ananya Sharma",
      contact: "+91 98450 22914",
      service: "Bridal Makeup & Hair Trial + Venue",
      value: 25500,
      quantity: 1,
      stage: "new_enquiry",
      channel: "whatsapp",
      temperature: "hot",
      enquiryId: "enq_ananya",
      notes: "Requested Sat 2 PM trial + Whitefield venue visit (+₹3,500 travel).",
      createdAt: minsAgo(14),
      updatedAt: minsAgo(13),
    },
    {
      id: "lead_vikram",
      name: "Vikram Kulkarni",
      contact: "+91 98455 90122",
      service: "Men's Grooming & Spa Party (4 Guests)",
      value: 14200,
      quantity: 4,
      stage: "new_enquiry",
      channel: "whatsapp",
      temperature: "warm",
      notes: "Pre-wedding grooming session inquiry for next Sunday.",
      createdAt: hoursAgo(6),
      updatedAt: hoursAgo(5),
    },
    {
      id: "lead_rohan",
      name: "Rohan Malhotra (VertexLabs)",
      contact: "rohan.malhotra@vertexlabs.co",
      service: "Group Wellness Package (12 Guests)",
      value: 40321,
      quantity: 12,
      stage: "quoted",
      channel: "email",
      temperature: "hot",
      enquiryId: "enq_rohan",
      invoiceId: "inv_seed_1",
      notes: "QT-26-1041 sent with 15% weekday corporate discount + 18% GST.",
      createdAt: minsAgo(52),
      updatedAt: minsAgo(48),
    },
    {
      id: "lead_priya",
      name: "Priya Nair",
      contact: "+91 97412 88301",
      service: "Keratin Smooth Ritual",
      value: 6500,
      quantity: 1,
      stage: "follow_up",
      channel: "whatsapp",
      temperature: "warm",
      enquiryId: "enq_priya",
      notes: "Asked about sulfate-free Olaplex formulations; silent for 22h.",
      createdAt: hoursAgo(22),
      updatedAt: hoursAgo(22),
    },
    {
      id: "lead_kavya",
      name: "Kavya Reddy",
      contact: "kavya.reddy@gmail.com",
      service: "Full Bridal Day Package",
      value: 22000,
      quantity: 1,
      stage: "follow_up",
      channel: "email",
      temperature: "cold",
      enquiryId: "enq_kavya",
      notes: "Referred from Instagram; awaiting wedding date advance confirmation.",
      createdAt: hoursAgo(54),
      updatedAt: hoursAgo(53),
    },
    {
      id: "lead_arjun",
      name: "Arjun Deshmukh",
      contact: "+91 98860 11209",
      service: "Gift Voucher — Spa + Haircut Combo",
      value: 4100,
      quantity: 1,
      stage: "follow_up",
      channel: "whatsapp",
      temperature: "warm",
      enquiryId: "enq_arjun",
      notes: "Wife's birthday voucher — ready to send UPI payment link.",
      createdAt: hoursAgo(31),
      updatedAt: hoursAgo(30),
    },
    {
      id: "lead_sneha",
      name: "Sneha Iyer",
      contact: "+91 99001 56421",
      service: "Signature HydraFacial Glow",
      value: 3800,
      quantity: 1,
      stage: "won",
      channel: "whatsapp",
      temperature: "hot",
      enquiryId: "enq_sneha",
      notes: "Confirmed Friday 5 PM slot; valet parking confirmed.",
      createdAt: hoursAgo(5),
      updatedAt: hoursAgo(4),
    },
    {
      id: "lead_shreya",
      name: "Shreya Bansal",
      contact: "shreya.bansal@me.com",
      service: "Full Bridal + Sangeet Combo",
      value: 36500,
      quantity: 1,
      stage: "won",
      channel: "email",
      temperature: "hot",
      notes: "25% advance received via UPI. Locked for January wedding.",
      createdAt: hoursAgo(96),
      updatedAt: hoursAgo(40),
    },
    {
      id: "lead_deepak",
      name: "Deepak Menon",
      contact: "+91 99451 67200",
      service: "Corporate Salon Pop-up (8 Guests)",
      value: 19600,
      quantity: 8,
      stage: "lost",
      channel: "email",
      temperature: "cold",
      notes: "Postponed offsite to Q2 due to budget freeze.",
      createdAt: hoursAgo(120),
      updatedAt: hoursAgo(72),
    },
  ];
}

function makeBillSvgDataUrl(
  title: string,
  vendor: string,
  gst: string,
  total: string,
  accent: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="400" viewBox="0 0 320 400">
    <rect width="320" height="400" rx="14" fill="#fafaf9"/>
    <rect width="320" height="10" fill="${accent}"/>
    <text x="24" y="48" font-family="Arial,sans-serif" font-size="11" font-weight="700" fill="#71717a" letter-spacing="1.5">TAX INVOICE</text>
    <text x="24" y="76" font-family="Arial,sans-serif" font-size="17" font-weight="700" fill="#09090b">${vendor}</text>
    <text x="24" y="96" font-family="monospace" font-size="10" fill="#71717a">GSTIN: 29AABCU9603R1ZM</text>
    <line x1="24" y1="116" x2="296" y2="116" stroke="#e4e4e7"/>
    <text x="24" y="146" font-family="Arial,sans-serif" font-size="12" fill="#52525b">${title}</text>
    <rect x="24" y="168" width="272" height="14" rx="4" fill="#f4f4f5"/>
    <rect x="24" y="194" width="210" height="10" rx="4" fill="#f4f4f5"/>
    <rect x="24" y="216" width="248" height="10" rx="4" fill="#f4f4f5"/>
    <line x1="24" y1="258" x2="296" y2="258" stroke="#e4e4e7" stroke-dasharray="4 4"/>
    <text x="24" y="286" font-family="Arial,sans-serif" font-size="12" fill="#52525b">GST / Tax</text>
    <text x="296" y="286" text-anchor="end" font-family="monospace" font-size="12" fill="#18181b">${gst}</text>
    <rect x="24" y="308" width="272" height="44" rx="8" fill="${accent}" fill-opacity="0.12"/>
    <text x="38" y="336" font-family="Arial,sans-serif" font-size="13" font-weight="700" fill="#09090b">TOTAL PAID</text>
    <text x="282" y="336" text-anchor="end" font-family="monospace" font-size="16" font-weight="700" fill="${accent}">${total}</text>
    <text x="160" y="380" text-anchor="middle" font-family="monospace" font-size="9" fill="#a1a1aa">Sample Demo Receipt · DeskPulse</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const SAMPLE_BILLS = [
  {
    id: "sb_nykaa",
    label: "Nykaa Pro Supplies",
    fileName: "nykaa-pro-supplies-gst.png",
    vendor: "Nykaa Pro Beauty Supplies",
    date: todayISO(-2),
    category: "Supplies" as const,
    taxAmount: 1465,
    totalAmount: 9605,
    summary: "Olaplex No.3, Kérastase serum & HydraFacial refill kit",
    thumbnailUrl: makeBillSvgDataUrl(
      "HydraFacial Refill + Olaplex Kit",
      "Nykaa Pro Supplies",
      "₹1,465",
      "₹9,605",
      "#6366f1"
    ),
  },
  {
    id: "sb_bescom",
    label: "BESCOM Electricity",
    fileName: "bescom-electricity-bill.png",
    vendor: "BESCOM Power Utility",
    date: todayISO(-3),
    category: "Utilities" as const,
    taxAmount: 420,
    totalAmount: 4860,
    summary: "Monthly commercial electricity bill (Indiranagar studio)",
    thumbnailUrl: makeBillSvgDataUrl(
      "Commercial Power · 412 kWh",
      "BESCOM Utility",
      "₹420",
      "₹4,860",
      "#10b981"
    ),
  },
  {
    id: "sb_meta",
    label: "Meta Ads Receipt",
    fileName: "meta-instagram-ads-receipt.png",
    vendor: "Meta Platforms Ads India",
    date: todayISO(-1),
    category: "Marketing" as const,
    taxAmount: 972,
    totalAmount: 6372,
    summary: "Instagram bridal reels & local boost campaign (incl. 18% GST)",
    thumbnailUrl: makeBillSvgDataUrl(
      "Instagram Bridal Reel Boost",
      "Meta Ads India",
      "₹972",
      "₹6,372",
      "#e11d48"
    ),
  },
];

export function createInitialExpenses(): ExpenseRecord[] {
  return [
    {
      id: "exp_1",
      vendor: "Nykaa Pro Beauty Supplies",
      date: todayISO(-2),
      category: "Supplies",
      taxAmount: 1465,
      totalAmount: 9605,
      summary: "Olaplex No.3, Kérastase serum & HydraFacial refill kit",
      thumbnailUrl: SAMPLE_BILLS[0].thumbnailUrl,
      source: "demo",
      createdAt: hoursAgo(40),
    },
    {
      id: "exp_2",
      vendor: "Meta Platforms Ads India",
      date: todayISO(-5),
      category: "Marketing",
      taxAmount: 972,
      totalAmount: 6372,
      summary: "Instagram bridal campaign boost (Bengaluru 5 km radius)",
      thumbnailUrl: SAMPLE_BILLS[2].thumbnailUrl,
      source: "demo",
      createdAt: hoursAgo(110),
    },
    {
      id: "exp_3",
      vendor: "BESCOM Power Utility",
      date: todayISO(-9),
      category: "Utilities",
      taxAmount: 420,
      totalAmount: 4860,
      summary: "Studio monthly electricity bill",
      thumbnailUrl: SAMPLE_BILLS[1].thumbnailUrl,
      source: "demo",
      createdAt: hoursAgo(200),
    },
    {
      id: "exp_4",
      vendor: "Indiranagar Estates Pvt Ltd",
      date: todayISO(-14),
      category: "Rent",
      taxAmount: 0,
      totalAmount: 24000,
      summary: "Studio suite rent share — current month",
      source: "manual",
      createdAt: hoursAgo(320),
    },
    {
      id: "exp_5",
      vendor: "Urban Staff Stipend",
      date: todayISO(-16),
      category: "Staff",
      taxAmount: 0,
      totalAmount: 14500,
      summary: "Junior stylist & reception part-time payout",
      source: "manual",
      createdAt: hoursAgo(370),
    },
  ];
}

export const EMPTY_BRAIN: BusinessBrain = {
  businessName: "",
  category: "",
  tagline: "",
  ownerName: "",
  phone: "",
  email: "",
  address: "",
  website: "",
  currency: "INR",
  taxRate: 18,
  taxLabel: "GST",
  brandTone: "",
  bookingPolicy: "",
  paymentInstructions: "",
  timings: [
    { day: "Mon", open: "", close: "", closed: false },
    { day: "Tue", open: "", close: "", closed: false },
    { day: "Wed", open: "", close: "", closed: false },
    { day: "Thu", open: "", close: "", closed: false },
    { day: "Fri", open: "", close: "", closed: false },
    { day: "Sat", open: "", close: "", closed: false },
    { day: "Sun", open: "", close: "", closed: true },
  ],
  services: [],
  faqs: [],
  autopilot: {
    autoSendReplies: false,
    strictKnowledgeBaseOnly: true,
    showConfidenceScores: true,
    followUpThresholdHours: 16,
  },
  connections: {
    whatsapp: {
      connected: false,
      statusLabel: "Not Connected",
      identifier: "",
      webhookUrl: "https://your-domain.com/api/webhooks/whatsapp",
    },
    gmail: {
      connected: false,
      statusLabel: "Not Connected",
      identifier: "",
      webhookUrl: "https://your-domain.com/api/webhooks/gmail",
    },
    googleBusiness: {
      connected: false,
      statusLabel: "Ready to Connect",
      identifier: "",
      webhookUrl: "https://your-domain.com/api/webhooks/google-reviews",
    },
  },
};

export function buildEmptyChartSeries(): OverviewMetricsPoint[] {
  return Array.from({ length: 30 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (29 - idx));
    return {
      date: d.toISOString().split("T")[0],
      label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      enquiries: 0,
      autoResolved: 0,
      whatsapp: 0,
      email: 0,
    };
  });
}

export function createEmptyState(): AppState {
  return {
    brain: structuredClone(EMPTY_BRAIN),
    enquiries: [],
    pipelineLeads: [],
    invoices: [],
    expenses: [],
    studioHistory: [],
    chartSeries: buildEmptyChartSeries(),
    statsAdjustment: {
      enquiriesHandled: 0,
      minutesSaved: 0,
      avgResponseSeconds: 0,
    },
  };
}

export function createInitialState(): AppState {
  return {
    brain: structuredClone(DEFAULT_BRAIN),
    enquiries: createInitialEnquiries(),
    pipelineLeads: createInitialPipelineLeads(),
    invoices: structuredClone(INITIAL_INVOICES),
    expenses: createInitialExpenses(),
    studioHistory: structuredClone(INITIAL_STUDIO_HISTORY),
    chartSeries: buildChartSeries(),
    statsAdjustment: {
      enquiriesHandled: 142,
      minutesSaved: 1180,
      avgResponseSeconds: 11,
    },
  };
}

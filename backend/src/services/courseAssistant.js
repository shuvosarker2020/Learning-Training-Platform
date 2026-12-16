import { env } from '../config/env.js';

function parseJsonSafe(val, fallback) {
  if (val && typeof val === 'object') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
}

/**
 * Resolves student/visitor course queries directly from live NGNTC database records.
 * Returns { answered, confidence, reply, matchedCourse, suggestedConcern }.
 */
export function resolveSystemCourseQuery({
  question = '',
  courses = [],
  sessions = [],
  exams = [],
  documents = [],
}) {
  const q = String(question || '').trim();
  const ql = q.toLowerCase();

  const defaultConcern = {
    concernPerson: env.concernPersonName,
    concernRole: 'NGNTC Academic Coordinator',
    concernEmail: env.concernEmail,
    concernTelegram: env.concernTelegramHandle,
    concernWhatsapp: env.concernWhatsappNumber,
  };

  if (!ql || ql.length < 2) {
    return {
      answered: false,
      confidence: 0,
      reply: 'Please enter a specific question about NGNTC courses, schedules, tuition, exams, or live classes.',
      matchedCourse: null,
      suggestedConcern: defaultConcern,
    };
  }

  // Signals that almost always require human / concern person handling
  const escalationSignals = [
    'discount', 'scholarship', 'refund', 'custom', 'corporate invoice',
    'private', 'reschedule', 'extend my', 'cannot login', 'locked out',
    'complaint', 'urgent', 'speak to', 'talk to', 'human', 'agent',
    'counselor', 'certificate mistake', 'installment', 'sponsor', 'visa',
    'hostel', 'job guarantee', 'salary',
  ];
  if (escalationSignals.some((sig) => ql.includes(sig))) {
    return {
      answered: false,
      confidence: 20,
      reply: 'This request requires personal review by an NGNTC coordinator and is not automatically resolvable by the course catalog engine.',
      matchedCourse: null,
      suggestedConcern: defaultConcern,
    };
  }

  // Try matching a specific course by code, id, or title/track keywords
  let matchedCourse = null;
  for (const c of courses) {
    const code = String(c.code || '').toLowerCase();
    const title = String(c.title || '').toLowerCase();
    const track = String(c.track || '').toLowerCase();
    if (
      (code && ql.includes(code)) ||
      (ql.includes('5g') && code === 'net-401') ||
      (ql.includes('6g') && (code === 'net-401' || code === 'net-502')) ||
      (ql.includes('quantum') && code === 'net-502') ||
      (ql.includes('kubernetes') && code === 'sys-501') ||
      (ql.includes('k8s') && code === 'sys-501') ||
      (ql.includes('cyber') && code === 'sec-601') ||
      (ql.includes('zero-trust') && code === 'sec-601') ||
      (ql.includes('multi-agent') && code === 'ai-402') ||
      (ql.includes('ai-402') && code === 'ai-402') ||
      (ql.includes('ai-301') && code === 'ai-301') ||
      title.split(/\s+/).some((w) => w.length > 5 && ql.includes(w)) ||
      (track && ql.includes(track))
    ) {
      matchedCourse = c;
      break;
    }
  }

  const upcomingCourses = courses.filter((c) => (c.schedule_status || c.scheduleStatus) === 'Upcoming');
  const ongoingCourses = courses.filter((c) => (c.schedule_status || c.scheduleStatus) !== 'Upcoming');

  if (matchedCourse) {
    const syllabus = parseJsonSafe(matchedCourse.syllabus, []);
    const weekPreview = syllabus.slice(0, 3).map((m) => `• ${m.week}: ${m.title}`).join('\n');
    const isUpcoming = (matchedCourse.schedule_status || matchedCourse.scheduleStatus) === 'Upcoming';
    const concernForCourse = {
      ...defaultConcern,
      concernPerson: matchedCourse.instructor || defaultConcern.concernPerson,
      concernRole: `${matchedCourse.code} Lead Instructor`,
    };

    if (ql.includes('price') || ql.includes('fee') || ql.includes('cost') || ql.includes('tuition')) {
      return {
        answered: true,
        confidence: 95,
        reply: `${matchedCourse.code} (${matchedCourse.title}) tuition is ${matchedCourse.price} for ${matchedCourse.duration}. Status: ${isUpcoming ? `Upcoming (${matchedCourse.start_date || matchedCourse.startDate})` : 'Ongoing'}.`,
        matchedCourse: matchedCourse.code,
        suggestedConcern: concernForCourse,
      };
    }

    if (ql.includes('syllabus') || ql.includes('outline') || ql.includes('topic') || ql.includes('module') || ql.includes('curriculum')) {
      return {
        answered: true,
        confidence: 94,
        reply: `${matchedCourse.code}: ${matchedCourse.title} (${matchedCourse.duration}) — Led by ${matchedCourse.instructor}:\n${weekPreview || matchedCourse.description}`,
        matchedCourse: matchedCourse.code,
        suggestedConcern: concernForCourse,
      };
    }

    return {
      answered: true,
      confidence: 90,
      reply: `${matchedCourse.code}: ${matchedCourse.title}\n• Track: ${matchedCourse.track} (${matchedCourse.level})\n• Schedule: ${isUpcoming ? `Upcoming (${matchedCourse.start_date || matchedCourse.startDate})` : 'Ongoing Active Batch'}\n• Duration & Tuition: ${matchedCourse.duration} | ${matchedCourse.price}\n• Lead Trainer: ${matchedCourse.instructor}\n${weekPreview}`,
      matchedCourse: matchedCourse.code,
      suggestedConcern: concernForCourse,
    };
  }

  if (ql.includes('upcoming') || ql.includes('next batch') || ql.includes('start date')) {
    const list = upcomingCourses.map((c) => `• ${c.code}: ${c.title} — ${c.start_date || c.startDate || 'Next Cohort'} (${c.price})`).join('\n');
    if (list) {
      return {
        answered: true,
        confidence: 92,
        reply: `Upcoming NGNTC Courses Open for Enrollment:\n${list}`,
        matchedCourse: null,
        suggestedConcern: defaultConcern,
      };
    }
  }

  if (ql.includes('ongoing') || ql.includes('active course') || ql.includes('courses') || ql.includes('course list') || ql.includes('catalog') || ql.includes('fee') || ql.includes('price')) {
    const list = ongoingCourses.map((c) => `• ${c.code}: ${c.title} — ${c.duration} (${c.price})`).join('\n');
    const up = upcomingCourses.map((c) => `• ${c.code}: ${c.title} (${c.start_date || c.startDate || 'Upcoming'})`).join('\n');
    return {
      answered: true,
      confidence: 88,
      reply: `Ongoing Courses:\n${list}${up ? `\n\nUpcoming Courses:\n${up}` : ''}`,
      matchedCourse: null,
      suggestedConcern: defaultConcern,
    };
  }

  if (ql.includes('live class') || ql.includes('meeting') || ql.includes('zoom') || ql.includes('jitsi') || ql.includes('whiteboard') || ql.includes('recording')) {
    const nextSess = sessions[0];
    return {
      answered: true,
      confidence: 88,
      reply: `Live classes support Jitsi Meet, Google Meet, Microsoft Teams, Zoom, Cisco Webex, interactive whiteboard, live recording, and WhatsApp/SMS link sharing. Students request entry in Live Training Class and join once admitted by the trainer.${nextSess ? `\nNext Session: "${nextSess.title}" (${nextSess.session_date || nextSess.date} ${nextSess.session_time || nextSess.time}).` : ''}`,
      matchedCourse: null,
      suggestedConcern: defaultConcern,
    };
  }

  if (ql.includes('exam') || ql.includes('cert')) {
    const ex = exams[0];
    return {
      answered: true,
      confidence: 86,
      reply: ex
        ? `Certification Exam "${ex.title}" (${ex.course}) runs ${ex.duration_minutes} minutes with a ${ex.passing_score}% passing threshold. Cryptographic certificates are issued automatically on pass.`
        : 'NGNTC offers proctored certification exams with automatic verifiable certificate issuance upon passing.',
      matchedCourse: null,
      suggestedConcern: defaultConcern,
    };
  }

  if (ql.includes('book') || ql.includes('word') || ql.includes('material') || ql.includes('document') || ql.includes('pdf') || ql.includes('flash')) {
    return {
      answered: true,
      confidence: 88,
      reply: `You can upload and read course materials (${documents.length} files currently in the vault) inside "Lab Guides & Docs" using Book Format, Word Document Format, Flash Study Cards, Slides, or Raw Code views.`,
      matchedCourse: null,
      suggestedConcern: defaultConcern,
    };
  }

  // Fallback: query could not be answered from system knowledge -> escalate cleanly
  return {
    answered: false,
    confidence: 15,
    reply: 'I could not find an exact answer for this query in the NGNTC system knowledge base. Escalating directly to the concern person via Email, Telegram, and WhatsApp.',
    matchedCourse: null,
    suggestedConcern: defaultConcern,
  };
}

/**
 * End-to-end functional audit — exercises every API feature with real cookie
 * sessions and prints PASS/FAIL per step. Run against the dev backend:
 *
 *   npx ts-node --transpile-only scripts/e2e-audit.ts
 */
import { config } from 'dotenv';
config();
import { PrismaClient } from '@prisma/client';

const BASE = process.env.AUDIT_BASE || 'http://localhost:3001';
const prisma = new PrismaClient();

let passed = 0;
let failed = 0;

function check(name: string, ok: boolean, extra = '') {
  if (ok) {
    passed++;
    console.log(`  ✔ ${name}`);
  } else {
    failed++;
    console.log(`  ✘ ${name} ${extra}`);
  }
}

function jar() {
  const cookies = new Map<string, string>();
  return {
    header: () => Array.from(cookies.entries()).map(([k, v]) => `${k}=${v}`).join('; '),
    absorb: (res: Response) => {
      const raw = res.headers.getSetCookie?.() ?? [];
      for (const line of raw) {
        const [pair] = line.split(';');
        const eq = pair.indexOf('=');
        cookies.set(pair.slice(0, eq), pair.slice(eq + 1));
      }
    },
  };
}

async function req(
  cookieJar: ReturnType<typeof jar>,
  method: string,
  path: string,
  body?: unknown,
  isForm = false,
) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(cookieJar.header() ? { cookie: cookieJar.header() } : {}),
      ...(body && !isForm ? { 'content-type': 'application/json' } : {}),
    },
    body: body ? (isForm ? (body as FormData) : JSON.stringify(body)) : undefined,
    redirect: 'manual',
  });
  cookieJar.absorb(res);
  const text = await res.text();
  let json: any = undefined;
  try {
    json = JSON.parse(text);
  } catch {
    /* non-json */
  }
  return { status: res.status, json, text };
}

async function main() {
  const stamp = Date.now();
  const T1 = { name: 'Audit Teacher', email: `audit.t1.${stamp}@test.local`, password: 'Audit123!', role: 'TEACHER' };
  const S1 = { name: 'Audit Student', email: `audit.s1.${stamp}@test.local`, password: 'Audit123!', role: 'STUDENT' };

  console.log('\n— Auth —');
  const teacher = jar();
  const student = jar();
  const admin = jar();

  let r = await req(teacher, 'POST', '/api/auth/signup', T1);
  check('signup teacher 201', r.status === 201, `got ${r.status} ${r.text.slice(0, 120)}`);
  const otpRec = await prisma.emailVerification.findFirst({
    where: { User: { email: T1.email } },
    orderBy: { createdAt: 'desc' },
  });
  check('verification OTP stored', Boolean(otpRec));
  r = await req(teacher, 'PUT', '/api/auth/verify', { otpCode: otpRec!.token });
  check('verify email + auto-login', r.status === 200, `got ${r.status} ${r.text.slice(0, 120)}`);

  r = await req(student, 'POST', '/api/auth/signup', S1);
  check('signup student 201', r.status === 201, `got ${r.status}`);
  const otpS = await prisma.emailVerification.findFirst({
    where: { User: { email: S1.email } },
    orderBy: { createdAt: 'desc' },
  });
  await req(student, 'PUT', '/api/auth/verify', { otpCode: otpS!.token });
  r = await req(student, 'GET', '/api/auth/me');
  check('auth/me session', r.status === 200 && r.json?.user?.email === S1.email, r.text.slice(0, 120));

  r = await req(student, 'POST', '/api/auth/login', { email: S1.email, password: 'Audit123!', role: 'STUDENT' });
  check('login', r.status === 200 && r.json?.user, `got ${r.status}`);
  r = await req(student, 'POST', '/api/auth/login', { email: S1.email, password: 'WrongPass1!', role: 'STUDENT' });
  check('wrong password rejected', r.status === 401, `got ${r.status}`);

  r = await req(teacher, 'POST', '/api/auth/forgot-password', { email: T1.email, role: 'TEACHER' });
  check('forgot-password', r.status === 200 || r.status === 201, `got ${r.status}`);
  const reset = await prisma.restPassword.findFirst({
    where: { User: { email: T1.email } },
    orderBy: { createdAt: 'desc' },
  });
  const teacherUser = await prisma.user.findFirst({ where: { email: T1.email } });
  r = await req(teacher, 'POST', `/api/auth/reset-password/${reset!.token}/${teacherUser!.id}`, { password: 'Audit456!' });
  check('reset-password', r.status === 200 || r.status === 201, `got ${r.status}`);
  const t2 = jar();
  r = await req(t2, 'POST', '/api/auth/login', { email: T1.email, password: 'Audit456!', role: 'TEACHER' });
  check('login with reset password', r.status === 200, `got ${r.status}`);
  // restore original password for later steps
  await prisma.user.update({ where: { id: teacherUser!.id }, data: { password: require('bcrypt').hashSync(T1.password, 12) } });
  const teacher2 = jar();
  r = await req(teacher2, 'POST', '/api/auth/login', T1);
  check('teacher re-login', r.status === 200, `got ${r.status}`);

  console.log('\n— Posts —');
  r = await req(student, 'POST', '/api/posts', {
    medium: 'English Version', selectedClass: 'Class 7', subject: 'Science',
    fees: '2500', description: 'Audit-created tuition post for end-to-end testing.',
  });
  check('student creates post', r.status === 200 || r.status === 201, `got ${r.status} ${r.text.slice(0, 120)}`);
  r = await req(student, 'GET', '/api/posts');
  const myPost = (r.json?.posts ?? []).find((p: any) => p.description?.includes('Audit-created'));
  check('feed lists new post', Boolean(myPost));
  r = await req(teacher2, 'POST', '/api/posts', {
    medium: 'x', selectedClass: 'x', subject: 'x', fees: '1', description: 'teacher should not create posts',
  });
  check('teacher blocked from creating post', r.status === 403, `got ${r.status}`);
  r = await req(student, 'GET', `/api/posts/${myPost.id}?userId=${r2id(student)}`);
  check('post detail + interested flag', r.status === 200 && r.json?.post?.id === myPost.id, `got ${r.status}`);
  r = await req(student, 'PUT', `/api/posts/updatePost/${myPost.id}`, {
    medium: 'English Version', selectedClass: 'Class 7', subject: 'Science',
    fees: '2800', description: 'Audit-created tuition post EDITED.',
  });
  check('owner edits post', r.status === 200, `got ${r.status}`);
  r = await req(teacher2, 'PUT', `/api/posts/updatePost/${myPost.id}`, {
    medium: 'x', selectedClass: 'x', subject: 'x', fees: '9', description: 'not owner',
  });
  check('non-owner cannot edit post', r.status === 403, `got ${r.status}`);

  console.log('\n— Tutor requests —');
  r = await req(teacher2, 'POST', `/api/posts/request/${myPost.id}`, { comment: 'I can teach Science.' });
  check('teacher applies', r.status === 200 || r.status === 201, `got ${r.status} ${r.text.slice(0, 120)}`);
  r = await req(teacher2, 'GET', `/api/posts/${myPost.id}?userId=${r2id(teacher2)}`);
  check('interested flag true after applying', r.json?.interested === true, JSON.stringify(r.json).slice(0, 80));
  r = await req(student, 'GET', `/api/posts/request/${myPost.id}`);
  check('applications listed', (r.json?.allRequest ?? []).length >= 1, `got ${r.status}`);
  r = await req(teacher2, 'DELETE', `/api/posts/request/${myPost.id}`);
  check('teacher withdraws application', r.status === 200, `got ${r.status}`);
  await req(teacher2, 'POST', `/api/posts/request/${myPost.id}`, { comment: 're-apply for rating test' });

  r = await req(student, 'GET', `/api/posts/my-post/${r2id(student)}`);
  check('my-post listing', r.status === 200 && (r.json?.posts ?? []).some((p: any) => p.id === myPost.id), `got ${r.status}`);

  r = await req(teacher2, 'GET', '/api/posts/my-requests');
  const myRequest = (r.json?.requests ?? []).find((x: any) => x.postId === myPost.id);
  check(
    'my-requests lists the tutor application with its post',
    r.status === 200 && Boolean(myRequest?.Post?.subject),
    `got ${r.status} ${r.text.slice(0, 120)}`,
  );
  r = await req(student, 'GET', '/api/posts/my-requests');
  check('my-requests is tutor-only', r.status === 403, `got ${r.status}`);

  console.log('\n— Profile —');
  r = await req(teacher2, 'POST', '/api/profile/update-profile', {
    bio: 'Audited bio.', skills: ['Science', 'ICT'], education: ['BSc, DU'], location: 'Dhaka',
  });
  check('update profile', r.status === 201 || r.status === 200, `got ${r.status}`);
  r = await req(student, 'GET', '/api/profile/allTutors');
  const tutorRow = (r.json?.tutors ?? []).find((t: any) => t.id === teacherUser!.id);
  check('tutors listing with ratings', Boolean(tutorRow) && typeof tutorRow.averageRating === 'number');
  r = await req(student, 'GET', `/api/profile/${teacherUser!.id}`);
  check('profile fetch (arrays split)', r.status === 200 && Array.isArray(r.json?.user?.skills), r.text.slice(0, 100));

  // image upload + static serving (the ServeStatic regression)
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  );
  const form = new FormData();
  form.append('profilePic', new Blob([png], { type: 'image/png' }), 'audit.png');
  r = await req(teacher2, 'POST', '/api/profile/update-image', form, true);
  check('upload profile image', r.status === 200 || r.status === 201, `got ${r.status} ${r.text.slice(0, 120)}`);
  const uploaded = r.json?.user?.profileImage;
  if (uploaded) {
    const staticRes = await fetch(`${BASE}/uploads/${uploaded}`);
    check('uploaded image served at /uploads', staticRes.status === 200, `got ${staticRes.status}`);
  } else {
    check('uploaded image served at /uploads', false, 'no filename returned');
  }

  r = await req(student, 'POST', `/api/profile/change-password/${r2id(student)}`, {
    currentPassword: 'Audit123!', newPassword: 'Audit789!',
  });
  check('change password', r.status === 200 || r.status === 201, `got ${r.status} ${r.text.slice(0, 120)}`);

  console.log('\n— Chat —');
  r = await req(student, 'POST', `/api/chat/users/connect/${teacherUser!.id}`);
  check('connect to tutor', r.status === 200 || r.status === 201 || r.status === 202, `got ${r.status}`);
  r = await req(student, 'GET', `/api/chat/users/connected/${r2id(student)}`);
  const conn = (r.json?.connectedUsers ?? [])[0];
  check('connected users listed', Boolean(conn), `got ${r.status}`);
  r = await req(student, 'POST', '/api/chat/chats', {
    connectedId: conn.id, senderId: r2id(student), receiverId: teacherUser!.id, message: 'audit message',
  });
  check('send chat (REST fallback)', r.status === 200 || r.status === 201, `got ${r.status}`);
  r = await req(student, 'GET', `/api/chat/chats/${conn.id}`);
  check('chat history', (r.json?.chat ?? []).some((m: any) => m.message === 'audit message'));
  r = await req(student, 'DELETE', `/api/chat/chats/${r.json.chat[0].id}`);
  check('delete chat message', r.status === 200, `got ${r.status}`);

  console.log('\n— Ratings —');
  r = await req(student, 'POST', '/api/rating/review', {
    rating: 5, review: 'Excellent audited tutor.', postId: myPost.id,
    ratingBy: r2id(student), ratingTo: teacherUser!.id,
  });
  check('create review', r.status === 200 || r.status === 201, `got ${r.status} ${r.text.slice(0, 120)}`);
  r = await req(student, 'GET', `/api/rating/allRatingByUser/${teacherUser!.id}`);
  check('reviews listed for tutor', (r.json?.ratings ?? []).some((x: any) => x.review === 'Excellent audited tutor.'));

  console.log('\n— Meetings —');
  const today = new Date().toISOString().slice(0, 10);
  r = await req(student, 'POST', '/api/meeting/create', {
    title: 'Audit Session', userId: r2id(student), teacherId: teacherUser!.id, postId: myPost.id,
    date: today, start: '23:00', end: '23:59', link: 'http://localhost:3000/meeting-room/audit',
  });
  check('create meeting', r.status === 200 || r.status === 201, `got ${r.status} ${r.text.slice(0, 120)}`);
  r = await req(student, 'GET', `/api/meeting/get/${r2id(student)}/STUDENT`);
  const meeting = (Array.isArray(r.json) ? r.json : []).find((m: any) => m.title === 'Audit Session');
  check('meetings listed', Boolean(meeting), `got ${r.status}`);
  check(
    'meeting includes counterpart and post',
    Boolean(meeting?.Teacher?.name) && Boolean(meeting?.Post?.subject),
    `Teacher=${meeting?.Teacher?.name ?? '—'} Post=${meeting?.Post?.subject ?? '—'}`,
  );
  // 23:00 Bangladesh time is 17:00Z. Asserting the exact instant catches the
  // double-conversion that used to shift every booking by six hours on a
  // server whose own clock is already set to UTC+6.
  check(
    'meeting start stored as the intended UTC instant',
    new Date(meeting?.start).toISOString() === `${today}T17:00:00.000Z`,
    `stored ${meeting?.start} expected ${today}T17:00:00.000Z`,
  );
  r = await req(student, 'PUT', `/api/meeting/${meeting.id}`, {
    title: 'Audit Session v2', start: new Date(`${today}T23:00:00`).toISOString(),
    end: new Date(`${today}T23:59:00`).toISOString(), link: meeting.link, date: today,
  });
  check('reschedule meeting', r.status === 200, `got ${r.status}`);
  r = await req(student, 'GET', `/api/meeting/upcoming/${r2id(student)}`);
  check('upcoming meetings endpoint', r.status === 200, `got ${r.status}`);
  r = await req(student, 'GET', `/api/meeting/${myPost.id}`);
  check('meeting by post', r.status === 200 && r.json?.id === meeting.id, `got ${r.status}`);

  console.log('\n— Payments —');
  r = await req(student, 'GET', `/api/payment/history/${r2id(student)}?role=STUDENT`);
  check('payment history', r.status === 200 && Array.isArray(r.json?.data), `got ${r.status}`);
  // NOTE: POST /payment/create requires real SSLCommerz store credentials —
  // with dummy creds the gateway init fails, which is expected in dev.

  console.log('\n— Admin —');
  const adminUser = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
  r = await req(admin, 'POST', '/api/admin/login', { email: adminUser!.email, password: 'Admin123!' });
  check('admin login', r.status === 200, `got ${r.status} ${r.text.slice(0, 120)}`);
  r = await req(admin, 'GET', '/api/dashboard');
  check('dashboard counts', r.status === 200 && typeof r.json?.users === 'number', `got ${r.status}`);
  r = await req(admin, 'GET', '/api/dashboard/analytics');
  check('dashboard analytics', r.status === 200 && r.json?.overview && Array.isArray(r.json?.monthly), `got ${r.status}`);
  r = await req(admin, 'GET', '/api/dashboard/users');
  check('users management list', r.status === 200 && Array.isArray(r.json));
  r = await req(admin, 'PUT', `/api/dashboard/users/${r2id(teacher2)}`, { status: 'blocked' });
  check('block user', r.status === 200, `got ${r.status}`);
  const blocked = jar();
  r = await req(blocked, 'POST', '/api/auth/login', { email: T1.email, password: 'Audit123!', role: 'TEACHER' });
  check('blocked user cannot login', r.status === 400, `got ${r.status}`);
  r = await req(admin, 'PUT', `/api/dashboard/users/${r2id(teacher2)}`, { status: 'active' });
  check('unblock user', r.status === 200, `got ${r.status}`);
  r = await req(admin, 'GET', '/api/dashboard/posts');
  check('posts management list', r.status === 200 && Array.isArray(r.json));
  r = await req(admin, 'GET', '/api/dashboard/payments');
  check('payments management list', r.status === 200 && Array.isArray(r.json));
  r = await req(admin, 'GET', '/api/dashboard/meetings');
  check('meetings management list', r.status === 200 && Array.isArray(r.json));
  r = await req(admin, 'GET', '/api/dashboard/email-verifications');
  check('email verification queue', r.status === 200 && Array.isArray(r.json));
  r = await req(admin, 'GET', '/api/admin/reports');
  check('admin reports', r.status === 200 && typeof r.json?.users === 'number');
  r = await req(student, 'GET', '/api/dashboard/users');
  check('student blocked from admin API', r.status === 403, `got ${r.status}`);

  console.log('\n— Guardrails —');
  r = await req(student, 'DELETE', `/api/posts/${myPost.id}`);
  check('owner deletes post', r.status === 200, `got ${r.status}`);
  r = await req(teacher2, 'GET', '/api/dashboard');
  check('teacher blocked from dashboard', r.status === 403, `got ${r.status}`);
  r = await req(student, 'GET', '/api/auth/logout');
  check('logout', r.status === 200, `got ${r.status}`);

  console.log(`\n========================================`);
  console.log(`RESULT: ${passed} passed, ${failed} failed`);
  console.log('========================================\n');
}

// helper to read the user id out of a cookie jar (set on login/verify)
function r2id(j: ReturnType<typeof jar>): string {
  const raw = decodeURIComponent(j.header().match(/user=([^;]+)/)?.[1] ?? '{}');
  try {
    return JSON.parse(raw).id ?? '00000000-0000-0000-0000-000000000000';
  } catch {
    return '00000000-0000-0000-0000-000000000000';
  }
}

main()
  .catch((e) => {
    console.error('Audit crashed:', e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

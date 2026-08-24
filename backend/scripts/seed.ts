/**
 * Seeds the development database with an admin account, demo tutors,
 * students, tuition posts and ratings. Safe to re-run (skips when data exists).
 *
 *   npm run seed
 */
import { config } from 'dotenv';
config();
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const DEMO_PASSWORDS = {
  admin: 'Admin123!',
  teacher: 'Teacher123!',
  student: 'Student123!',
};

async function main() {
  if ((await prisma.user.count()) > 0) {
    console.log('Database already has users — skipping seed.');
    return;
  }

  const admin = await prisma.user.create({
    data: {
      name: 'Platform Admin',
      email: 'admin@mytutor.app',
      password: bcrypt.hashSync(DEMO_PASSWORDS.admin, 12),
      role: 'ADMIN',
      verified: true,
      status: 'active',
    },
  });

  const teacherSpecs = [
    {
      name: 'Rakib Hasan',
      email: 'rakib@mytutor.app',
      bio: 'Mathematics & Physics tutor with 6 years of experience. I focus on building strong fundamentals before exam drills.',
      skills: 'Mathematics#Higher Mathematics#Physics',
      education: 'BSc in Physics, University of Dhaka#MSc in Applied Mathematics, BUET',
      location: 'Mirpur, Dhaka',
    },
    {
      name: 'Nusrat Jahan',
      email: 'nusrat@mytutor.app',
      bio: 'English and Biology specialist. IELTS 8.0 band. I make grammar actually make sense.',
      skills: 'English#Biology#ICT',
      education: 'BA in English, JNU#MSc in Biology, Dhaka University',
      location: 'Uttara, Dhaka',
    },
  ];

  const teachers: import("@prisma/client").User[] = [];
  for (const spec of teacherSpecs) {
    teachers.push(
      await prisma.user.create({
        data: {
          ...spec,
          password: bcrypt.hashSync(DEMO_PASSWORDS.teacher, 12),
          role: 'TEACHER',
          verified: true,
          status: 'active',
        },
      }),
    );
  }

  const studentSpecs = [
    { name: 'Rahim Ahmed', email: 'rahim@mytutor.app', location: 'Dhanmondi, Dhaka' },
    { name: 'Karim Uddin', email: 'karim@mytutor.app', location: 'Chattogram' },
    { name: 'Sumaiya Akter', email: 'sumaiya@mytutor.app', location: 'Sylhet' },
  ];

  const students: import("@prisma/client").User[] = [];
  for (const spec of studentSpecs) {
    students.push(
      await prisma.user.create({
        data: {
          ...spec,
          password: bcrypt.hashSync(DEMO_PASSWORDS.student, 12),
          role: 'STUDENT',
          verified: true,
          status: 'active',
        },
      }),
    );
  }

  const postSpecs = [
    {
      student: 0,
      medium: 'English Version',
      Class: 'Class 9',
      subject: 'Mathematics',
      fees: '3500',
      description:
        'Need a patient tutor for Class 9 Mathematics, 3 days a week. My son struggles with algebra and geometry. Prefer someone who gives weekly feedback on progress.',
      preferableTime: 'Evening (7-9 PM)',
    },
    {
      student: 1,
      medium: 'Bangla Version',
      Class: 'Class 12',
      subject: 'Physics',
      fees: '5000',
      description:
        'Looking for an HSC 1st year Physics tutor focusing on board exam preparation. Must cover practical + written. Starting next month, 4 days/week.',
      preferableTime: 'Morning (8-10 AM)',
    },
    {
      student: 2,
      medium: 'English Medium',
      Class: 'Class 8',
      subject: 'English',
      fees: '3000',
      description:
        'My daughter needs help with English grammar and writing for school exams. Also wants to build spoken confidence. 2-3 days a week.',
      preferableTime: 'Afternoon (4-6 PM)',
    },
    {
      student: 0,
      medium: 'Bangla Version',
      Class: 'Class 10',
      subject: 'Higher Mathematics',
      fees: '4000',
      description:
        'SSC candidate here. Need intensive Higher Math revision — trigonometry and calculus especially. Willing to pay extra for weekend mock tests.',
      preferableTime: 'Any time',
    },
    {
      student: 1,
      medium: 'English Version',
      Class: 'Admission Test',
      subject: 'Biology',
      fees: '6000',
      description:
        'Preparing for medical admission. Looking for a Biology tutor who can take topic-wise exams and clear conceptual gaps. 5 days a week, 2 hours.',
      preferableTime: 'Night (9-11 PM)',
    },
  ];

  const posts: import("@prisma/client").Post[] = [];
  for (const spec of postSpecs) {
    posts.push(
      await prisma.post.create({
        data: {
          medium: spec.medium,
          Class: spec.Class,
          subject: spec.subject,
          fees: spec.fees,
          description: spec.description,
          preferableTime: spec.preferableTime,
          userId: students[spec.student].id,
        },
      }),
    );
  }

  // Tutor applications on the first two posts
  await prisma.tutorRequest.create({
    data: {
      postId: posts[0].id,
      userId: teachers[0].id,
      comment:
        'Hi! I teach Class 8-10 Mathematics and have helped many students overcome algebra fear. I give weekly quizzes and parent feedback. Would love to discuss a schedule.',
    },
  });
  await prisma.tutorRequest.create({
    data: {
      postId: posts[0].id,
      userId: teachers[1].id,
      comment: 'I also cover school-level Math alongside English — flexible evening slots available.',
    },
  });
  await prisma.tutorRequest.create({
    data: {
      postId: posts[1].id,
      userId: teachers[0].id,
      comment: 'Physics is my core subject — board-focused teaching with practical exam prep included.',
    },
  });

  // Ratings for the tutors
  const ratingSpecs = [
    { to: 0, by: 1, rating: 5, review: 'Explains difficult concepts really simply. Highly recommended.' },
    { to: 0, by: 2, rating: 4, review: 'Very professional and always on time.' },
    { to: 1, by: 0, rating: 5, review: 'My English improved a lot within two months.' },
  ];
  for (const spec of ratingSpecs) {
    await prisma.rating.create({
      data: {
        rating: spec.rating,
        review: spec.review,
        postId: posts[spec.to === 0 ? 0 : 2].id,
        ratingBy: students[spec.by].id,
        ratingTo: teachers[spec.to].id,
      },
    });
  }

  // A chat connection between student 0 and teacher 0 with a short history
  const connection = await prisma.connectedAccount.create({
    data: {
      userId: students[0].id,
      contactUserId: teachers[0].id,
    },
  });
  await prisma.chat.createMany({
    data: [
      {
        connectedId: connection.id,
        senderId: students[0].id,
        receiverId: teachers[0].id,
        message: 'Hello! Are you available for Class 9 Math tuition in Dhanmondi?',
        status: 'read',
      },
      {
        connectedId: connection.id,
        senderId: teachers[0].id,
        receiverId: students[0].id,
        message: 'Hi Rahim! Yes, I have evening slots open. Shall we discuss details on a call?',
        status: 'read',
      },
    ],
  });

  console.log('✅ Seed complete');
  console.log('   Admin:    admin@mytutor.app    /', DEMO_PASSWORDS.admin);
  console.log('   Teachers: rakib@mytutor.app, nusrat@mytutor.app /', DEMO_PASSWORDS.teacher);
  console.log('   Students: rahim@mytutor.app, karim@mytutor.app, sumaiya@mytutor.app /', DEMO_PASSWORDS.student);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

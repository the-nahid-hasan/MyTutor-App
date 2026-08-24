export type Role = 'STUDENT' | 'TEACHER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  verified: boolean;
  status?: string | null;
  bio?: string | null;
  skills?: string | null;
  phone?: string | null;
  grade?: string | null;
  education?: string | null;
  dob?: string | null;
  gender?: string | null;
  profileImage?: string | null;
  coverImage?: string | null;
  location?: string | null;
  about?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Post {
  id: string;
  medium: string;
  Class: string;
  subject: string;
  fees: string;
  description: string;
  preferableTime?: string | null;
  preferableDate?: string | null;
  booked: boolean;
  createdAt: string;
  updatedAt: string;
  userId: string;
  User: User;
  TutorRequest?: TutorRequest[];
}

export interface TutorRequest {
  id: string;
  userId: string;
  postId: string;
  comment?: string | null;
  createdAt: string;
  User: User;
  /** Present on `/posts/my-requests` (a tutor's own applications). */
  Post?: Post;
}

export interface Meeting {
  id: string;
  userId: string;
  teacherId: string;
  postId: string;
  title: string;
  start: string;
  end: string;
  link: string;
  date: string;
  createdAt: string;
  Rating?: Rating[];
  User?: User;
  Teacher?: User;
  Post?: Post;
}

export interface Payment {
  id: string;
  userId: string;
  postId: string;
  teacherId: string;
  transactionId: string;
  paymentMethod: string;
  amount: number;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | string;
  createdAt: string;
  updatedAt: string;
  User?: User;
  Teacher?: User;
  Post?: Post;
}

export interface Rating {
  id: string;
  postId: string;
  ratingBy: string;
  ratingTo: string;
  rating: number;
  review?: string | null;
  meetingId?: string | null;
  ratedAt: string;
  ratingByUser?: User;
  ratingToUser?: User;
}

export interface Tutor {
  id: string;
  name: string;
  skills: string | null;
  profileImage: string | null;
  role: Role;
  totalRatings: number;
  averageRating: number;
}

export interface ConnectedAccount {
  id: string;
  userId: string;
  contactUserId: string;
  createdAt: string;
  User: User;
  ContactUser: User;
}

export interface ChatMessage {
  id: string;
  connectedId: string;
  senderId: string;
  receiverId: string;
  message?: string | null;
  type: string;
  status: string;
  createdAt: string;
}

export interface EmailVerification {
  id: string;
  userId: string;
  token: string;
  createdAt: string;
  updatedAt: string;
  User: User;
}

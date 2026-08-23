import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreatePostDto {
  @IsString()
  medium: string;

  @IsString()
  selectedClass: string;

  @IsString()
  subject: string;

  @IsString()
  fees: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  preferableTime?: string;

  @IsOptional()
  @IsString()
  preferableDate?: string;
}

export class UpdatePostDto extends CreatePostDto {}

export class CreateTutorRequestDto {
  @IsOptional()
  @IsString()
  comment?: string;
}

export class CreateRatingDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  rating: number;

  @IsOptional()
  @IsString()
  review?: string;

  @IsString()
  postId: string;

  @IsString()
  ratingBy: string;

  @IsString()
  ratingTo: string;

  @IsOptional()
  @IsString()
  meetingId?: string;
}

export class CreateMeetingDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsString()
  userId: string;

  @IsString()
  teacherId: string;

  @IsString()
  postId: string;

  @IsString()
  date: string;

  @IsString()
  start: string;

  @IsString()
  end: string;

  @IsString()
  link: string;
}

export class UpdateMeetingDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsString()
  start: string;

  @IsString()
  end: string;

  @IsString()
  link: string;

  @IsString()
  date: string;
}

export class CreatePaymentDto {
  @IsString()
  postId: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  amount: number;

  @IsString()
  teacherId: string;

  @IsString()
  userId: string;
}

export class CreateChatDto {
  @IsString()
  connectedId: string;

  @IsString()
  senderId: string;

  @IsString()
  receiverId: string;

  @IsOptional()
  @IsString()
  message?: string;
}

export class UpdateStatusDto {
  @IsString()
  status: string;
}

export class UpdatePostStatusDto {
  @IsOptional()
  @IsArray()
  skills?: string[];
}

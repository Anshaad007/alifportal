# Firebase Collections Structure

This document outlines all the Firebase collections used in the Alif Madrassa Management System.

## Core User Collections

### `user`
- **Purpose**: Stores all user accounts (admin, teacher, student)
- **Fields**: email, name, role, createdAt, etc.
- **Used in**: All components for user authentication and role-based access

### `students`
- **Purpose**: Student-specific information and enrollment data
- **Fields**: studentId, name, grade, section, planType, subscriptionEnd, etc.
- **Used in**: Student dashboard, reports, attendance, fees

## Academic Collections

### `classes`
- **Purpose**: Class/section management
- **Fields**: grade, section, teacherId, courseId, enrolledStudentIds
- **Used in**: Admin classes management, teacher class management

### `courses`
- **Purpose**: Course curriculum and content
- **Fields**: name, description, duration, level
- **Used in**: Admin course management, schedule management

### `schedules`
- **Purpose**: Class scheduling and timetables
- **Fields**: classId, courseId, teacherId, day, time, room
- **Used in**: Admin schedule management

### `exams`
- **Purpose**: Exam creation and management
- **Fields**: title, description, type, maxMarks, examDate, status
- **Used in**: Teacher exam management

### `attendance`
- **Purpose**: Student attendance records
- **Fields**: studentId, classId, date, status, markedBy
- **Used in**: Teacher attendance, student attendance tracking

### `marks`
- **Purpose**: Student grades and exam results
- **Fields**: studentId, examId, marks, grade, feedback
- **Used in**: Student marks, teacher grading

### `enrollments`
- **Purpose**: Student course enrollments
- **Fields**: studentId, courseId, enrolledAt, status
- **Used in**: Student courses, enrollment tracking

## Financial Collections

### `fees`
- **Purpose**: Student fee management
- **Fields**: studentId, feeType, amount, dueDate, status, paymentMethod
- **Used in**: Admin fee management, student fee tracking

### `salaries`
- **Purpose**: Teacher salary management
- **Fields**: teacherId, baseSalary, allowance, deduction, netSalary, month, year
- **Used in**: Admin salary management

### `payments`
- **Purpose**: Payment transaction records
- **Fields**: userId, type, amount, method, status, transactionId
- **Used in**: Fee payments, salary payments

## Communication Collections

### `announcements`
- **Purpose**: General school announcements
- **Fields**: title, content, type, priority, targetAudience, status
- **Used in**: Admin announcements, student notifications

### `teacher_announcements`
- **Purpose**: Class-specific teacher announcements
- **Fields**: teacherId, classId, title, content, type, priority
- **Used in**: Teacher announcements, student class notifications

### `notifications`
- **Purpose**: System notifications and alerts
- **Fields**: userId, type, message, priority, read, createdAt
- **Used in**: Fee overdue notifications, system alerts

## Collection Relationships

```
user (role-based access)
├── students (student profiles)
├── classes (class assignments)
├── courses (curriculum)
├── schedules (timetables)
├── exams (assessments)
├── attendance (presence tracking)
├── marks (grading)
├── enrollments (course registration)
├── fees (student billing)
├── salaries (teacher compensation)
├── payments (transactions)
├── announcements (communications)
├── teacher_announcements (class notices)
└── notifications (system alerts)
```

## Security Rules Needed

1. **Role-based access**: Users can only access collections appropriate to their role
2. **Data isolation**: Teachers can only see their assigned classes/students
3. **Student privacy**: Students can only see their own data
4. **Admin oversight**: Admins have full access to all collections

## Indexing Recommendations

- `user`: role, email
- `students`: grade, section, planType
- `classes`: teacherId, grade, section
- `attendance`: studentId, date, classId
- `fees`: studentId, status, dueDate
- `salaries`: teacherId, month, year, status
- `exams`: classId, teacherId, status
- `announcements`: targetAudience, type, status

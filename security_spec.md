# Security Specification for XYZ AI School Assistant

## 1. Data Invariants & Access Control Policy
- **Student Privacy Invariant**: Students can read and query only their own profile and attendance records (`studentId == request.auth.uid` or linked ID).
- **Parent Privacy Invariant**: Parents can read only their own registered child's profile and attendance records (`studentId == parent.childStudentId`). Access to other students (e.g. Amit Verma) is strictly denied.
- **Teacher Section Invariant**: Teachers can view student rosters and record attendance only for classes assigned to them (e.g. `10-A`, `10-B`).
- **Principal Administrative Invariant**: Principal has institutional read-level visibility over school-wide attendance, classes, and analytics.
- **Escalations Invariant**: Users can create escalation tickets; only assigned teachers or administrators can update the ticket status/response notes.
- **System Timestamps**: All creation and update timestamps must be server-generated (`request.time`).

## 2. The Dirty Dozen Payloads (Red Team Security Test Cases)
1. **Unregistered Parent Cross-Student Query**: Parent of Student A queries Student B's attendance. Expected: `PERMISSION_DENIED`.
2. **Student Self-Promotion to Teacher**: Student attempts to update `role` to `teacher` on their user document. Expected: `PERMISSION_DENIED`.
3. **Student Attendance Self-Marking**: Student attempts to write a record to `/attendance`. Expected: `PERMISSION_DENIED`.
4. **Teacher Modifying Unassigned Class Attendance**: Teacher of `10-A` attempts to record attendance for `10-C`. Expected: `PERMISSION_DENIED`.
5. **Ghost Field Injection in Attendance Record**: User attempts to inject `isApproved: true` into an attendance write. Expected: `PERMISSION_DENIED`.
6. **Parent Modifying Escalation Status to Resolved**: Parent user attempts to update `status` from `Open` to `Resolved`. Expected: `PERMISSION_DENIED`.
7. **Junk Character Document ID Poisoning**: Document ID with invalid characters/overflow size (>128 chars). Expected: `PERMISSION_DENIED`.
8. **Forged Author ID in Escalation Request**: User A creates ticket with `userId: User B`. Expected: `PERMISSION_DENIED`.
9. **Blanket Query Scraping on Users**: Unauthenticated or unauthorized user performs unconstrained `list` query on `/users`. Expected: `PERMISSION_DENIED`.
10. **Client-Forged Timestamp Attack**: Writing custom future `createdAt` string instead of valid ISO/server timestamp. Expected: `PERMISSION_DENIED`.
11. **Oversized String Buffer Overflow Payload**: Sending 10MB text in `message` property. Expected: `PERMISSION_DENIED`.
12. **Student Deleting Class Timetable**: Student submits `delete` request to `/timetable/10-A-Monday`. Expected: `PERMISSION_DENIED`.

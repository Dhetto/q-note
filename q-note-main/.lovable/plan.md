

## Remove "I am a..." Selector from Username Login

### Problem
The current username login requires users to select their role (Student/Teacher) before signing in. This adds unnecessary friction since usernames should be unique across the system.

### Solution
Remove the role selector and instead try all three credential verification RPCs sequentially (student, teacher, judge) until one succeeds. The system auto-detects the user's role.

### Changes

**File: `src/components/Auth.tsx`**

1. Remove the `userType` state and the `Select` dropdown for "I am a..." from the username sign-in form.
2. Update the `handleSignIn` logic for username mode:
   - Try `verify_student_credentials` first
   - If that fails, try `verify_teacher_credentials`
   - If that fails, try `verify_judge_credentials`
   - On success, store the appropriate session data (`student_id`, `teacher_id`, or `judge_id`) and `login_type`
   - If all fail, show "Invalid username or password"
3. Remove the now-unused `Select` import if no longer needed elsewhere.

### Technical Detail

```text
Login flow (username mode):
  1. Call verify_student_credentials(_username, _password)
     -> Success? Store student_id, redirect to /practice
  2. Call verify_teacher_credentials(_username, _password)
     -> Success? Store teacher_id, redirect to /practice
  3. Call verify_judge_credentials(_username, _password)
     -> Success? Store judge_id, redirect to /competition/{id}/judge
  4. All failed -> Show error "Invalid username or password"
```

This simplifies the UI while keeping the same secure server-side verification.

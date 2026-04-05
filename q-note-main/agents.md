# Q-Note Architecture Guidelines (AGENTS.md)

## 🎯 Purpose

This document defines the architectural rules for Q-Note to ensure:

* clean separation of concerns
* future scalability
* easy migration and maintainability

All contributors (including AI agents like Codex/Claude) MUST follow these rules.

---

# 🧠 Core Principle

> Supabase = Infrastructure
> Node.js = Business Logic
> Frontend = UI only

---

# 🏗️ System Architecture

```
Frontend (UI)
    ↓
Service Layer (Frontend)
    ↓
Node.js Backend (Business Logic)
    ↓
Supabase (Database + Auth + Storage)
```

---

# 🚫 STRICT RULES (NON-NEGOTIABLE)

## ❌ DO NOT put business logic in:

* React components
* React hooks
* Supabase Edge Functions
* Supabase RLS policies (beyond basic access control)
* SQL functions for complex workflows

---

## ❌ DO NOT call Supabase directly from:

* src/components
* src/pages
* src/hooks
* src/layouts

---

## ❌ DO NOT introduce new Supabase Edge Functions for business logic

Edge Functions are considered:

> ⚠️ Legacy / temporary only

---

# ✅ REQUIRED PATTERNS

## 1. Service Layer (Frontend)

All frontend data access MUST go through:

```
/src/services/
```

Example:

```ts
noteService.getNotes()
evaluationService.evaluateStudent()
```

---

## 2. Standard Response Format

All services must return:

```ts
{
  success: boolean,
  data: any,
  error: string | null
}
```

---

## 3. Backend Ownership

All business logic MUST live in Node.js backend:

Examples:

* scoring rules
* evaluation logic
* leaderboard calculation
* progress tracking
* multi-step workflows

---

## 4. Supabase Responsibilities (ALLOWED)

Supabase is ONLY used for:

### ✅ Database

* tables
* indexes
* relationships

### ✅ Auth

* login/logout
* user sessions

### ✅ Storage

* file uploads
* audio recordings

### ✅ Realtime (optional)

* subscriptions
* live updates

---

## 5. Supabase RLS (LIMITED USE)

RLS should ONLY handle:

* basic access control
* user-level data isolation

Example:

```sql
auth.uid() = user_id
```

---

## ❌ RLS MUST NOT contain:

* scoring logic
* evaluation rules
* complex conditions
* multi-step workflows

---

# 🧠 Backend Design Rules (Node.js)

## Structure

```
routes → controllers → services → database
```

---

## Responsibilities

### Routes

* define endpoints

### Controllers

* handle request/response
* validate input

### Services

* contain ALL business logic

---

## Example Flow

```
POST /api/evaluate-student
    → controller
    → evaluationService
    → Supabase (DB)
```

---

# 🔄 Migration Strategy (IMPORTANT)

The system must always support:

```
Supabase → Node.js replacement WITHOUT UI changes
```

This is achieved by:

* keeping logic in services
* isolating Supabase usage
* standardizing responses

---

# 🧪 Feature Development Rules

For EVERY new feature:

## ❌ DO NOT:

* write logic in UI
* use Supabase directly
* create Edge Functions

---

## ✅ DO:

* implement logic in Node.js backend
* call backend via service layer
* keep UI declarative

---

# 🧠 Decision Guide

## Where should logic go?

| Type of logic  | Location      |
| -------------- | ------------- |
| UI rendering   | Frontend      |
| Data fetching  | Service layer |
| Business rules | Node.js       |
| Data storage   | Supabase      |

---

# ⚠️ Anti-Patterns (AVOID)

* calling supabase.from(...) inside components ❌
* complex logic inside hooks ❌
* duplicating logic across pages ❌
* mixing UI + business logic ❌

---

# ✅ Good Patterns

* thin UI components ✅
* reusable services ✅
* centralized logic ✅
* backend-driven workflows ✅

---

# 🧠 Final Principle

> The frontend should NOT know how the system works
> It should only know WHAT to display

---

# 🚀 Goal

Maintain a system that is:

* scalable
* maintainable
* backend-agnostic
* production-ready

---

# 📌 Enforcement

Any code violating these rules should be:

* rejected
* refactored
* or redesigned

---

END OF DOCUMENT

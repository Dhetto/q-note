# Q-Note Content Management Guidelines

## 🎯 Purpose

This document defines the **official content structure and management approach** for Q-Note.

It serves as the single source of truth for:

* Learning hierarchy
* Multi-language handling
* Alias (custom terminology)
* Data modeling principles

---

# 🧭 1. Core Learning Structure

## Final Hierarchy (LOCKED)

```
Level
  → Module
      → Topic
```

---

## Definitions

### **Level**

* Represents the **progression layer**
* Used for ordering and grouping (Level 1, Level 2, etc.)
* Each Level contains exactly **one Module**

---

### **Module**

* Represents the **main academic learning unit**
* This is the **core structure used by teachers**
* Examples:

  * Letter Recognition (Iqro)
  * Recitation Rules (Tajwid)
  * Recitation Improvement (Tahsin)
  * Memorization (Tahfidz)

---

### **Topic**

* Represents a **specific learning component within a module**
* Used for:

  * Evaluation
  * Notes
  * Progress tracking
  * Analytics

Examples:

* Huruf Tunggal
* Makharijul Huruf
* Madd
* Waqaf

---

# 🔒 2. Structural Principles

## 2.1 Fixed vs Configurable

| Component | Configurable          | Notes                       |
| --------- | --------------------- | --------------------------- |
| Level     | ❌ No                  | Fixed progression structure |
| Module    | ❌ No (1:1 with Level) | Core academic unit          |
| Topic     | ✅ Yes                 | Fully flexible              |

---

## 2.2 One Level = One Module

This is a **strict rule**:

```
Level 1 → Module A
Level 2 → Module B
Level 3 → Module C
```

Benefits:

* Simplifies structure
* Avoids ambiguity
* Keeps UX clean

---

## 2.3 No Additional Layers

The system intentionally avoids:

❌ Subcategory
❌ Deep hierarchy
❌ Generic node systems

Reason:

* Keeps system simple
* Matches real teaching structure
* Easier analytics and UI

---

# 🌐 3. Multi-Language Design

## 3.1 Principle

The system structure is **language-independent**.

All user-facing text is handled via **translations**.

---

## 3.2 Translation Tables

### Modules

```
module_translations
- module_id
- language_code (en, id, ar, ...)
- name
- description
```

### Topics

```
topic_translations
- topic_id
- language_code
- name
- description
```

---

## 3.3 Language Behavior

When user changes language:

* Module names update automatically
* Topic names update automatically
* No change to underlying structure

---

# 🏷️ 4. Alias / Label System

## 4.1 Purpose

Alias allows each account to use **custom terminology**.

Examples:

* "Iqro"
* "Qaida"
* "Letter Recognition"

---

## 4.2 Alias Tables

### Module Alias

```
module_aliases
- module_id
- account_id
- alias_name
```

### Topic Alias

```
topic_aliases
- topic_id
- account_id
- alias_name
```

---

## 4.3 Display Priority

```
1. Alias (account-specific)
2. Translation (language-based)
3. Default fallback
```

---

## 4.4 Important Rule

Alias is **display-only**.

❌ Do NOT use alias in business logic

Correct usage:

```
module.code == "LETTER_RECOGNITION"
```

---

# 🧱 5. Core Database Model

## 5.1 Levels

```
learning_levels
- id
- level_no
- sort_order
```

---

## 5.2 Modules

```
learning_modules
- id
- level_id
- code (fixed, unique)
- sort_order
```

---

## 5.3 Topics

```
learning_topics
- id
- module_id
- code
- sort_order
```

---

## 5.4 Supporting Tables

```
module_translations
topic_translations
module_aliases
topic_aliases
```

---

# 🧠 6. Business Logic Rules

## 6.1 Source of Truth

Always use:

* `module.code`
* `topic.code`

Never rely on:

* translated names
* alias labels

---

## 6.2 Evaluation Flow

```
Select Level
→ Module auto-selected
→ Select Topic
→ Perform evaluation
```

---

## 6.3 Analytics

Aggregation supported at:

* Topic level
* Module level
* Level level

---

# 🌍 7. Example Mapping

## Level 1 → Module: LETTER_RECOGNITION

Translations:

* EN: Letter Recognition
* ID: Pengenalan Huruf
* AR: القاعدة / الإقراء

Alias:

* Iqro

---

## Topic: INDIVIDUAL_LETTERS

Translations:

* EN: Individual Letters
* ID: Huruf Tunggal
* AR: الحروف المفردة

---

# 🚨 8. Anti-Patterns (Avoid These)

❌ Creating modules per language
❌ Using alias in logic
❌ Allowing users to freely create modules
❌ Adding unnecessary hierarchy (subcategory, node, etc.)

---

# 🏁 Final Summary

The official Q-Note content model is:

```
Level (progression)
  → Module (core academic unit)
      → Topic (evaluation unit)
```

With:

* 🌐 Multi-language support
* 🏷️ Account-level alias customization
* 🔒 Stable codes for business logic

---

# 🚀 Implementation Note

This structure is **LOCKED** and must be finalized before Phase 2.

All future changes must go through:

* controlled migrations
* versioned schema updates

Not ad-hoc modifications.

---

**End of Document**

# Closr: Blueprint vs. Codebase Gap Analysis & Roadmap

This document provides a comprehensive audit comparing the **Closr Venture Blueprint** (`Closr_Venture_Blueprint.pdf` by Solomon Terseer David, 2026) against the current codebase implementation in this repository.

> **Last updated: 6 Dec 2026.** Since the first audit: Paystack payments and subscriptions (replacing the Stripe plan), canvas e-signatures with an audit trail, live dashboard metrics, PDF/print export, lead qualification, the objection engine, proposal editing/sending, password reset, plan limits, lint/type-check/tests in CI.

---

## 1. Executive Summary

| Dimension | Blueprint Specification | Current Codebase State | Completion Status |
| :--- | :--- | :--- | :--- |
| **Vision** | Complete AI Revenue Infrastructure for Service Businesses (Consultants, Agencies, Coaches, Freelancers) | Landing page + complete 30-Day MVP + parts of the 90-Day System (leads, objections, billing) | **~35% Overall Platform** |
| **Platform Modules** | 12 full lifecycle modules | 6 modules built or partial (Offers, Leads, Proposals, Objections, Payments, Analytics) | **6 of 12 partial/done; 6 absent** |
| **AI Agent Layer** | 8 specialized autonomous agents orchestrated via LangGraph with vector memory | 4 single-turn Gemini endpoints (offers, proposals, lead scoring, objection responses) with zod-validated output | **~25% of AI Architecture** |
| **Database & Auth** | Supabase (PostgreSQL + pgvector + RLS) + Clerk Auth | MongoDB Atlas (Mongoose) + Custom JWT cookies & Nodemailer verification | **Architectural Divergence** |
| **Billing & Payments** | Stripe Subscriptions + Stripe Connect (0.5% fee) + AI Credits system | **Paystack** proposal checkout (verified + webhook) and Paystack subscription plans with monthly proposal limits | **Done on Paystack; no Connect/fees or credits** |

---

## 2. Architectural & Stack Comparison

The blueprint proposes a specific modern enterprise stack. The repository currently uses a lean Next.js + MongoDB stack:

| Component | Blueprint Specification | Current Repository Implementation | Gap / Action Needed |
| :--- | :--- | :--- | :--- |
| **Frontend Framework** | Next.js 14 (App Router) + shadcn/ui | Next.js 16 + React 19 + Tailwind CSS v4 custom theme | Aligned on Next.js App Router; custom Cyber-Electric dark UI. |
| **Document Editor** | Tiptap or Plate.js rich interactive document editor | Structured form editor for every proposal/offer section | Rich block editor with live preview still to do. |
| **Backend / API** | Node.js + TypeScript + tRPC | Next.js API Routes (`app/api/*`) | REST endpoints currently used instead of tRPC. |
| **Database** | PostgreSQL via Supabase (RLS, Realtime) | MongoDB via Mongoose | Decide whether to migrate to Supabase/PostgreSQL or retain MongoDB. |
| **Vector DB / Memory** | Pinecone or pgvector in Supabase | None | Need vector store for client history, deal memory, and objection retrieval. |
| **Authentication** | Clerk (OAuth, MFA, multi-tenant team management) | Custom email/password + 6-digit email code + JWT cookies | Missing OAuth (Google/GitHub), MFA, team/organization seat management. |
| **AI Models** | Anthropic Claude (complex reasoning) + OpenAI GPT-4o / Haiku (speed) + Whisper/Deepgram (voice) | Google Gemini 2.5 Flash via `@google/genai` | Need multi-model routing, prompt management, and streaming support. |
| **Orchestration** | LangGraph (multi-agent coordination & state) | Direct single LLM API calls | Multi-agent framework not yet implemented. |
| **Background Jobs** | Trigger.dev for asynchronous workflows & sequences | Cron-triggered endpoint (`/api/cron/follow-ups`) called hourly by GitHub Actions or Vercel Cron | Enough for follow-ups; a real queue is needed for heavier workflows. |
| **Email Service** | Resend + React Email | Resend (when `RESEND_API_KEY` is set) with Gmail SMTP fallback; branded HTML layout | Done (React Email templates optional). |
| **Payments** | Stripe (Subscriptions, Billing, Connect for payouts) | Paystack: transaction checkout, signed webhooks, subscription plans | Payouts to users (Paystack subaccounts/split) not yet built. |

---

## 3. Detailed Module-by-Module Audit (12 Blueprint Modules)

### Module 1: AI Offer Builder
*Blueprint Target: Transform undefined services into clear, compelling, priced packages.*
- **Current State (~50% Done):**
  - [x] Edit and delete saved offers; AI draft opens in an editor before saving (`components/OfferEditor.tsx`).
  - [x] Input form for category, target audience, core problem, expertise, price range (`app/dashboard/offers/OfferBuilderClient.tsx`).
  - [x] Gemini prompt generating 3 package tiers with scope, deliverables, price, and ROI statement (`/api/offers/generate`).
  - [x] MongoDB persistence and offer listing (`Offer.ts`, `/api/offers`).
- **What Has NOT Been Done:**
  - [ ] **Offer Framework Templates:** Pre-built templates for *Retainer*, *Fixed Project*, *Sprint*, *VIP Day*, and *Group Program*.
  - [ ] **Value-Based Pricing Calculator:** Outcome ROI modeling tool calculating client upside vs. fee.
  - [ ] **Offer Comparison View:** Visual comparison matrix highlighting tier trade-offs and recommending an anchor package.
  - [ ] **One-Click Public Offer Landing Page:** Public shareable URL (`/offer/[slug]`) for lead intake directly into the offer.

---

### Module 2: Lead Qualification Engine
*Blueprint Target: Eliminate discovery call waste by qualifying leads automatically before they reach the calendar.*
- **Current State (~75% Done):**
  - [x] **Public Application Form:** `/apply/<handle>` captures budget, timeline and scope (rate-limited, validated).
  - [x] **AI Qualification Scoring:** Gemini scores 0–100 with rationale; tier is derived from the score (`lib/aiSchemas.ts`).
  - [x] **Automated Tiered Routing:** *High Priority* / *Nurture* / *Disqualify*, shown in `/dashboard/leads`.
  - [x] **Calendar Link for Qualified Leads:** only high-priority leads receive the owner's booking link (`calendarUrl` in Settings).
  - [x] **Automated Tier-Based Responses:** instant applicant auto-reply plus new-lead email to the owner.
- **What Has NOT Been Done:**
  - [ ] **Embeddable widget:** an iframe/script embed for external sites (the hosted link works today).
  - [ ] **Native calendar booking:** built-in scheduling instead of an external booking link.

---

### Module 3: Discovery Call Assistant
*Blueprint Target: Structure every sales conversation, automate note-taking, and instantly produce proposal briefs.*
- **Current State (~45% Done):**
  - [x] **Pre-Call Briefing:** AI brief per lead: snapshot, goals, positioning, discovery questions, expected objections, red flags (`/dashboard/leads/[id]`).
  - [x] **Post-Call Deal Analysis:** paste notes or a transcript → pain points, outcomes, budget, decision makers, buying signals, red flags, deal probability with rationale, next step.
  - [x] **"Generate Proposal from Call":** the proposal generator is pre-filled from the lead, its qualification and the call analysis; the proposal is linked back to the lead.
- **What Has NOT Been Done:**
  - [ ] **Live Call Guide:** Dynamic question framework with real-time branching logic (Challenger Sale / SPIN framework).
  - [ ] **Calendar & Meeting Integration:** One-click Zoom / Google Meet join links.
  - [ ] **Call Audio Recording & Transcription:** Whisper API or Deepgram integration for automated transcript generation.

---

### Module 4: Proposal Generator
*Blueprint Target: Generate investor-grade, high-converting interactive proposals in minutes.*
- **Current State (~65% Done):**
  - [x] Proposal generation from form inputs & discovery notes via Gemini (`app/dashboard/proposals/ProposalGeneratorClient.tsx`).
  - [x] Review/edit before saving, edit drafts later, duplicate, delete, email to client (draft → sent).
  - [x] Live public web proposals at `/proposal/[slug]` with unguessable links; drafts are owner-only.
  - [x] Multi-tier package pricing cards with interactive tier selection.
  - [x] Canvas e-signature with audit trail (name, time, IP, browser, SHA-256 hash of the signed terms).
  - [x] Print/PDF export with signature certificate (`/dashboard/proposals/[id]/print`).
  - [x] Open tracking (owner views excluded) with first-view, signed and paid email notifications.
- **What Has NOT Been Done:**
  - [ ] **Rich Split-Pane Editor:** Dual-pane UI (Tiptap / Plate.js) with live real-time preview and drag-and-drop sections.
  - [ ] **AI Suggestion Sidebar:** Contextual copilot critiquing weak value propositions and suggesting high-converting phrasing.
  - [ ] **Rich Proposal Blocks:** Native Loom video embeds, case study highlights, client testimonial carousels, interactive ROI calculators.
  - [ ] **Signed PDF emailed automatically:** the print view exists; generating and emailing a PDF file does not.
  - [ ] **Proposal Analytics Deep-Dive:** Section-by-section view duration tracking, re-open alerts, and drop-off analytics.
  - [ ] **Version Control & A/B Testing:** Multi-version variant tracking for proposal copy.

---

### Module 5: AI Sales Coach
*Blueprint Target: 24/7 senior sales mentor for role-play, deal review, and confidence training.*
- **Current State (0% Done):**
  - Not started.
- **What Has NOT Been Done:**
  - [ ] **Interactive Role-Play Simulator:** Voice/chat simulator allowing users to practice discovery calls and high-pressure objections.
  - [ ] **Deal Review Workspace:** Interface to submit stalled deals and receive next-step tactical recommendations.
  - [ ] **Pricing Confidence Trainer:** AI coach helping solopreneurs practice price presentation without flinching or discounting.
  - [ ] **Personalized Sales Skill Roadmap:** Ongoing diagnostic tracking user weaknesses (e.g. discovery depth, closing urgency).
  - [ ] **Weekly Win/Loss Debrief:** Automated weekly retrospectives analyzing won and lost deals.

---

### Module 6: Objection Handling System
*Blueprint Target: Eliminate the 40% of deals lost to poor objection handling.*
- **Current State (~50% Done):**
  - [x] **"Help Me Respond" Rapid Assistant:** paste an objection, get the root cause and three response angles (`/dashboard/objections`).
  - [x] **Objection Log:** saved objections with outcome tracking (history tab).
  - [x] **Starter Library:** a small built-in set of scripts.
- **What Has NOT Been Done:**
  - [ ] **Full Objection Library:** searchable database with 100+ responses.
  - [ ] **Objection Pattern Analytics:** Dashboard identifying recurring objections by offer type.
  - [x] **Objection follow-ups:** stalled objections (3+ days) get an AI follow-up draft emailed to the user.

---

### Module 7: Contract Automation
*Blueprint Target: Move from accepted proposal to signed legal agreement in under 5 minutes.*
- **Current State (~45% Done):**
  - [x] **Auto-Generated Contracts:** SOW, Retainer or MSA drafted by AI from the signed proposal's terms and accepted tier (`/dashboard/contracts`).
  - [x] **Editing, provider signature, sending:** edit clauses, sign as the provider, email the client.
  - [x] **Client e-signature:** `/contract/[slug]` with drawn signature, consent checkbox, IP/browser/time and SHA-256 of the exact text; signing is refused if the text changed mid-review.
- **What Has NOT Been Done:**
  - [ ] **Fixed template library:** lawyer-reviewed base templates (and NDA) instead of AI drafts.
  - [ ] **Clause Library:** Modular legal clauses (IP ownership, payment terms, warranties, termination, scope boundaries).
  - [ ] **Contract Version History:** Audit trail tracking edits, counter-proposals, and redlines.
  - [ ] **Milestone-Linked Payment Binding:** Contract clauses linked directly to scheduled Stripe milestones.

---

### Module 8: Payment Infrastructure
*Blueprint Target: Frictionless milestone, retainer, and upfront payments with AI dunning.*
- **Current State (~45% Done):**
  - [x] **Paystack Checkout:** clients pay signed proposals by card, bank transfer, USSD etc.; confirmed by verified redirect and signed webhook, idempotent, amount/currency checked.
  - [x] **SaaS subscriptions:** Paystack plans, Billing page, cancel / update card, plan limits.
- **What Has NOT Been Done:**
  - [ ] **Payouts to the user:** Paystack subaccounts / split payments so client money lands in the freelancer's account (today it lands in the platform's Paystack account).
  - [ ] **Flexible Billing Schedules:** Automated execution of 50/50 upfront milestones, recurring monthly retainers, and completion triggers.
  - [ ] **AI Smart Dunning:** Automated, empathetic overdue payment recovery sequences (email + SMS).
  - [ ] **Multi-Currency Support:** Automatic currency conversion and local payment methods for global clients.
  - [ ] **Revenue Recognition & Cash Flow Forecasting:** Projected cash receipts calendar based on active contracts.

---

### Module 9: Client Onboarding
*Blueprint Target: Standardized kickoff experience securing client retention in the first 30 days.*
- **Current State (0% Done):**
  - Not started.
- **What Has NOT Been Done:**
  - [ ] **Automated Welcome Sequences:** Immediate multi-channel welcome messages (email, SMS, video instructions) upon payment.
  - [ ] **Client Intake & Asset Collection:** Dynamic forms to collect credentials, brand assets, and questionnaire briefs.
  - [ ] **Client Onboarding Portal:** Dedicated client-facing link showing setup checklist and onboarding progress.
  - [ ] **Kickoff Call Scheduler:** Automated calendar booking with auto-generated preparation agendas.
  - [ ] **Outcome Alignment Framework:** Shared milestone roadmap explicitly tied to proposal deliverables.

---

### Module 10: Project Delivery Hub
*Blueprint Target: Lightweight delivery workspace keeping clients informed and projects on schedule.*
- **Current State (0% Done):**
  - Not started.
- **What Has NOT Been Done:**
  - [ ] **Deliverable & Milestone Tracker:** Project timeline tracking deliverables from proposal through completion.
  - [ ] **White-Labeled Client Portal:** Client dashboard branded with the agency/freelancer's logo and color palette.
  - [ ] **File Sharing & Approval Workflows:** Client sign-off and approval buttons on key project deliverables.
  - [ ] **Time & Scope Tracking:** Optional hour tracking for hybrid and time-and-materials engagements.
  - [ ] **Automated Client Status Updates:** AI-generated weekly progress digest sent automatically to the client.

---

### Module 11: Client Retention Engine
*Blueprint Target: Churn prevention, NPS tracking, and proactive account expansion.*
- **Current State (0% Done):**
  - Not started.
- **What Has NOT Been Done:**
  - [ ] **Client Health Score Monitoring:** Real-time account scoring based on client engagement, feedback, and payment punctuality.
  - [ ] **30/60/90 Day Automated Check-Ins:** Scheduled check-in sequences ensuring client satisfaction.
  - [ ] **Retention & Upsell Agent:** Predictive detection of upsell opportunities or churn risk signals.
  - [ ] **Automated NPS & Satisfaction Surveys:** In-app satisfaction prompts with AI sentiment analysis.
  - [ ] **Testimonial Collection Engine:** Automated workflow prompting happy clients for video or text reviews.

---

### Module 12: Analytics & Revenue Dashboard
*Blueprint Target: Full-spectrum revenue intelligence replacing spreadsheets.*
- **Current State (~35% Done):**
  - [x] Dashboard metrics computed from the database (cash collected, pipeline value, win rate = paid / sent).
  - [x] Drag-and-drop pipeline board with stage totals and search (`app/dashboard/pipeline/PipelineClient.tsx`).
- **What Has NOT Been Done:**
  - [ ] **MRR / ARR:** recurring revenue figures for retainer tiers.
  - [ ] **Win Rate by segment:** win rate by offer type and price point.
  - [ ] **Pipeline Velocity:** Tracking average time from lead creation to proposal sent, viewed, and paid.
  - [ ] **Client Lifetime Value (LTV):** Cohort LTV modeling and expansion metrics.
  - [ ] **AI Revenue Forecasting:** 30/60/90-day predictive revenue modeling.
  - [ ] **Platform Benchmarking:** Anonymized comparison against platform averages for peer service providers.

---

## 4. AI Infrastructure & Agent Network Comparison

The blueprint specifies an autonomous multi-agent ecosystem. Currently, the codebase uses two basic prompt endpoints.

| Agent Specification (Blueprint) | Responsibilities | Current Codebase Implementation |
| :--- | :--- | :--- |
| **Offer Agent** | Offer structures, positioning copy, packaging | Implemented as single prompt in `/api/offers/generate` |
| **Lead Intelligence Agent** | Scores lead intent, priority, budget fit | Single prompt in `/api/leads/apply` (zod-validated) |
| **Discovery Call Agent** | Live call prompts, transcripts, auto-draft briefs | Pre-call brief + post-call analysis prompts (`/api/leads/[id]/brief`, `/call`) |
| **Proposal Agent** | High-converting copy, section optimization | Implemented as single prompt in `/api/proposals/generate` |
| **Sales Coach Agent** | Role-play drills, deal reviews, objection coaching | **Not Implemented** |
| **Pricing Agent** | Value-based price recommendations, discounting rules | **Not Implemented** |
| **Follow-up Agent** | Nurture sequences, re-engagement triggers | Scheduled AI follow-ups for unsigned proposals and stalled objections (`lib/followUps.ts`) |
| **Retention Agent** | Churn risk detection, upsell triggers | **Not Implemented** |
| **Deal Intelligence Agent** | Win probability scoring, next-best-action logic | **Not Implemented** |

### Additional Missing AI Layer Features:
- [ ] **LangGraph Multi-Agent Orchestration:** Agent communication bus allowing Proposal Agent to consult Pricing Agent and Discovery Agent.
- [ ] **Three-Tier Memory Architecture:**
  - Short-term session memory (in-context).
  - Long-term memory (Pinecone/pgvector vector database storing past client interactions).
  - Platform memory (anonymized winning patterns across users).
- [ ] **Global Cmd+K Revenue Assistant:** Persistent keyboard-accessible copilot aware of active deals and client context.

---

## 5. User Journey & Product Roadmap Alignment

### 30-Day MVP ("The Closer") — Current Status: Complete
*Goal: Ship core proposal closing engine and charge $49/mo.*
- [x] Onboarding & offer creation wizard (`/dashboard/offers`)
- [x] AI proposal generator (`/dashboard/proposals`)
- [x] Public mobile-optimized proposal viewer (`/proposal/[slug]`)
- [x] Basic electronic signature
- [x] Basic Kanban pipeline view (`/dashboard/pipeline`)
- [x] Real checkout on the proposal page (Paystack).
- [x] Canvas signature with hashed audit trail.
- [x] Live dashboard metrics.
- [x] PDF export (print view).

### 90-Day Build ("The System") — Current Status: Complete (first versions)
- [x] Lead qualification forms + AI scoring.
- [x] Discovery call assistant (pre-call brief + post-call summary).
- [x] Objection handling system ("Help me respond").
- [x] AI-generated follow-up sequences.
- [x] Contract generation (MSA, SOW, Retainer).
- [x] Subscription tiers (Startup / Professional / Agency on Paystack).

### 180-Day Build ("The Platform") — Current Status: 0% Complete
- [ ] Client onboarding module.
- [ ] Project delivery hub (milestones, file approvals).
- [ ] Retention Engine (health scoring + check-ins).
- [ ] AI Sales Coach (beta).
- [ ] Team & Agency accounts (multi-seat permissions).
- [ ] FreeLanceDAO ecosystem integration.

---

## 6. Business Model & Monetization Infrastructure

The blueprint outlines multiple revenue streams. Subscription billing is live on Paystack; the others are not built:

1. **SaaS Subscription Billing:**
   - Free Tier ($0/mo): 3 proposals/mo, 1 active deal.
   - Starter ($49/mo): 25 proposals/mo, AI generation, e-sign.
   - Professional ($129/mo): Unlimited proposals, all modules, AI Sales Coach.
   - Agency ($299/mo): 5 seats, team analytics, white-label portal.
   - Enterprise ($1,000–$5,000/mo): Dedicated AI tuning, API access.
   - *Status: Implemented on Paystack (`lib/plans.ts`, `/dashboard/billing`). Live limits: Free 5, Startup 15, Professional/Agency unlimited proposals per month. Agency seats not yet built.*
2. **AI Credit System (Expansion Revenue):**
   - Monthly credit quotas (500 on Starter, 2,000 on Pro, 10,000 on Agency).
   - Usage deductions (50 credits/proposal, 100/coaching session, 150/call analysis).
   - *Status: No credit tracking or balance deductions in database.*
3. **Transaction Fee Engine:**
   - 0.5% take rate on payments processed through Closr on Starter/Pro.
   - *Status: Needs Paystack subaccounts / split payments.*
4. **Marketplace & FreeLanceDAO Integration:**
   - Pre-qualified lead intake from FreeLanceDAO.
   - 15% consultant marketplace commission, 70/30 template marketplace split.
   - *Status: Not implemented.*

---

## 7. Recommended Next Sprint Priorities

The 30-Day MVP and first versions of the 90-Day System are done. Next:

1. **Payouts:** Paystack subaccounts so client payments settle to the user (today they land in the platform account).
2. **Agency seats:** team accounts promised on the Agency plan.
3. **Module 9 (Client Onboarding):** welcome sequence and intake form triggered by payment.
4. **Call transcription:** upload a recording, transcribe, feed the post-call analysis.
5. **Shared rate limiting / job queue** before running more than one server instance.

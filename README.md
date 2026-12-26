# Smartcare Platform

[![SmartCare CI](https://github.com/itzmesooraj8/Smartcare/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/itzmesooraj8/Smartcare/actions/workflows/ci.yml) ![License](https://img.shields.io/badge/License-MIT-green)

**Portfolio MVP:** Book a visit as a patient, confirm and complete it as a clinician, then review the follow-up. Start with the [two-minute demo and verification guide](./docs/portfolio-demo.md). The offline preview uses fictional data. This project is not presented as a production clinical system or as compliance-certified.

> [!IMPORTANT]
> **Production database schema is migration-controlled. Never modify production schema manually.**
> All database schema changes must be authored as SQL migrations under `supabase/migrations/` and verified through CI/CD pipelines.

---

## 1. Executive Summary

SmartCare is a telehealth portfolio MVP that connects appointment scheduling, video visits, and clinician-signed follow-up summaries. Patient and clinician roles interact through a React frontend, a FastAPI backend, PostgreSQL, and LiveKit.

The implementation includes row-level access controls, encryption for visit summaries, and audit logging. The [control matrix](./docs/compliance/control-matrix.md) documents intended safeguards, not a compliance determination.

---

## 2. Target Architecture

```
                         GitHub
                           │
                    Pull Request / CI
                           │
              ┌────────────┴────────────┐
              │                         │
        Frontend CI                Backend CI
              │                         │
           Vercel                    Render
              │                         │
              └──────────┬──────────────┘
                         │
                    SmartCare API
                     FastAPI
                         │
              smartcare_backend role
                         │
              ┌──────────┴──────────┐
              │                     │
          Supabase DB          Supabase Storage
              │
          PostgreSQL (RLS)
              │
        Realtime / Presence
```

* **Frontend:** Vite + React 18, TypeScript, Tailwind CSS, Shadcn/UI, deployed on **Vercel**.
* **Backend:** FastAPI, SQLAlchemy 2.0 (ORM queries only; DDL disabled), Pydantic v2, deployed on **Render**.
* **Database & Auth:** Supabase PostgreSQL with 100% Row-Level Security (RLS), security-definer procedures, and least-privilege `smartcare_backend` runtime role.
* **Audit Trail:** Tamper-evident, decoupled append-only audit logging ledger powered by security-definer database functions (`log_user_audit_event`, `log_system_audit_event`).

---

## 3. Documentation Suite

Comprehensive technical and operational specifications are available in the [`docs/`](./docs) directory:

| Document | Purpose |
| :--- | :--- |
| [Architecture Guide](./docs/architecture.md) | High-level system design, network topologies, and microservice boundaries |
| [Security Architecture](./docs/security.md) | Threat model, zero-trust RBAC, least privilege, and HIPAA/GDPR controls |
| [Database & Migrations](./docs/database.md) | Schema design, RLS policies, migration workflows, and repair guidelines |
| [Audit Logging](./docs/audit-logging.md) | Security-definer audit engine, actor models, and compliance ledger |
| [Environment Variables](./docs/environment-variables.md) | Tiered secrets management across Vercel, Render, and GitHub Actions |
| [Deployment & CI/CD](./docs/deployment.md) | CI pipeline specs, GitHub Actions, and production deployment gates |
| [Realtime & WebSockets](./docs/realtime.md) | WebRTC signaling, presence tracking, and Supabase Realtime integration |
| [Disaster Recovery](./docs/disaster-recovery.md) | Backup policies, RTO/RPO targets, and emergency runbooks |
| [Development Guide](./docs/development.md) | Local developer environment setup, linting, and testing workflows |

---

## 4. Technology Stack

| Domain | Technology |
| :--- | :--- |
| **Client** | React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Shadcn/UI |
| **Server** | Python 3.10+, FastAPI, SQLAlchemy, Pydantic v2 |
| **Database** | PostgreSQL 17 (Supabase Managed), Row-Level Security (RLS) |
| **Realtime** | WebSockets, Supabase Realtime Channels, WebRTC (STUN/TURN) |
| **Infrastructure** | Vercel (Frontend), Render (API), GitHub Actions (CI/CD) |
| **Testing** | Unittest, Pytest, Playwright, Supabase CLI |

---

## 5. Security & Governance

- [Security Policy](./SECURITY.md) - Vulnerability reporting and responsible disclosure
- [Contribution Guidelines](./CONTRIBUTING.md) - Code quality standards and commit protocols
- [Environment Template](./.env.example) - Public variable keys (no values or secrets)

# LabLend: Laboratory Equipment Borrowing System

**Developer:** Paul Gabriel Bongcawel (BSIT-3D) · **Users:** student, lab custodian, admin  
**Final pull request deadline:** Friday, December 4

---

## Problem statement

The Computer Laboratory of Lumina Community College lends about 60 items (projectors, extension cords, Arduino kits)
using a paper logbook. Items are often returned late or not at all, and the custodian cannot tell who last borrowed a
missing item. No record shows which equipment is used most or is due for repair.

## General objective

To develop a web-based borrowing system that records every borrow and return transaction and flags overdue and damaged
items.

## Core modules (deliver all of them)

- Equipment inventory (CRUD, condition, availability)
- Borrow request and custodian approval
- Return processing with condition remarks
- Overdue list and borrower history
- Dashboard: most borrowed items, items under repair

**Main CRUD resources (minimum):** Equipment, Borrow requests, Returns  
**Key feature beyond CRUD:** Borrow requests are refused for items already out or under repair, and overdue borrows are flagged automatically

## Who can do what

Students request items and see only their own requests. The lab custodian approves or rejects requests and records
returns. Only the admin manages the equipment list and user accounts. A request is refused for an item that is already
out or under repair.

---

## Requirements for every IT304 system

| Area | Requirement |
| --- | --- |
| Stack | React (Vite) frontend + PHP API in `api/` + MySQL in `database.sql`, on the IT304 template |
| Login and roles | Login with hashed passwords; every PHP endpoint checks the user's role on the server |
| CRUD | Full create, read, update, delete on at least 3 resources |
| Key feature | The feature above works and is enforced in PHP, not only in React |
| Security | Prepared statements only (`?` placeholders), no passwords in the code |
| Data | `database.sql` creates all tables and sample data, and can be imported twice. Your live site is public: sample data only |
| Design | Works on a phone and a laptop |
| Workflow | Work on `dev`; every release goes through a pull request to `main` |

## How to build it: **P**roblems **R**equire **D**ata, **A**PIs, **F**rontends, **T**ests

| Step | Do this | By |
| --- | --- | --- |
| 1. Problem | List the pain points above and what your system must guarantee | Nov 11 |
| 2. Requirements | Write your roles, resources and rules (who can do what) in your README | Nov 11 |
| 3. Database | `database.sql`: one table per resource, foreign keys, sample data | Nov 18 |
| 4. API | `api/*.php`: login, roles, CRUD, the key feature | Nov 25 |
| 5. Frontend | React pages, one per task, phone-friendly | Nov 25 |
| 6. Test and deploy | Try to break each rule, build, push to `dev`, open a pull request | Dec 4 |

## How you'll be graded (100 points)

Graded on your **live site**, released from `main`, against this file. Full rubric: ask your instructor for the IT304 Final Project Rubric.

| Criterion | Points |
| --- | --- |
| Core modules: every module above works | 25 |
| Key feature: works and is enforced in PHP | 20 |
| Login and roles: hashed passwords, roles checked in PHP | 15 |
| Database: `database.sql` with tables, foreign keys, sample data | 10 |
| Security: prepared statements, no secrets in the code | 10 |
| Design: usable on a phone and a laptop | 10 |
| Workflow: steady commits, pull request by Dec 4 | 10 |

AI tools are allowed, but you must be able to explain any part of your code during the demo.

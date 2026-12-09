```
## My system: Laboratory Equipment Borrowing System

**Developer:**  Paul Gabriel Bongcawel (BSIT-3D)

### The problem in my own words
The Computer Laboratory of Lumina Community College relies on a manual paper logbook to lend out equipment like projectors and Arduino kits, which results in untracked missing items, unreturned equipment, and zero visibility into maintenance or usage patterns. LabLoan replaces this outdated manual process with a centralized web system that logs every transaction, tracks item conditions and availability, and automatically flags overdue items or equipment due for repair.

### Roles
| Role | What they can do |
| --- | --- |
| Student | Submit borrow requests and view their own personal request and borrowing history. |
| Lab Custodian | Review, approve, or reject student borrow requests, process item returns, and log condition remarks. |
| Admin | Manage the equipment inventory (CRUD, condition, availability) and user accounts. |

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| users | id, username, password_hash, role (student, custodian, admin), created_at |
| equipment | id, name, category, condition_status (good, under repair), availability_status (available, borrowed), created_at |
| borrow_requests | id, user_id, equipment_id, borrow_date, due_date, status (pending, approved, rejected, returned, overdue), created_at |
| returns | id, borrow_request_id, return_date, condition_remarks, processed_by, created_at |

### Key feature
The system automatically validates item availability and condition status prior to approval, strictly refusing any borrow request for equipment that is already checked out or marked under repair. This crucial validation is enforced on the PHP backend to ensure integrity and prevent any frontend circumvention.

### Rules (who can do what)
Students can submit borrow requests and view only their individual request histories.
Lab custodians can approve or reject pending requests and process incoming returns with condition remarks.
Only administrators have full CRUD privileges to manage equipment inventory and system user accounts.
The PHP API instantly rejects any borrow request targeting an item that is currently borrowed or under repair.
```

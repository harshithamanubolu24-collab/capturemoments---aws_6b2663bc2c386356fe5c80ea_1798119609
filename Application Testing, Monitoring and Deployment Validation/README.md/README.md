# Capturing Moments — AWS-Powered Photographers Booking System

A complete, responsive web application for discovering verified photographers, exploring editorial portfolios, checking live calendar availability, booking sessions online, and managing studios across **Admin**, **Customer**, and **Photographer** roles.

## Quick Start (Zero Build Required)

Open `index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari). No Node.js, Python, or build server is required.

All actions (registrations, admin approvals, S3-simulated portfolio uploads, calendar blocking, bookings, cancellations, and ratings/reviews) persist locally via `localStorage`.

## Demo Login Credentials

Click **Sign In** in the top navigation bar and use the one-click Demo Access buttons, or enter:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@capturingmoments.aws` | `Admin@123` |
| **Customer** | `priya@example.com` | `Customer@123` |
| **Photographer** | `arjun@lenscraft.in` | `Photo@123` |

## Implemented Modules

1. **User Authentication & Registration** — Sign in, Customer sign-up, and Photographer onboarding (pending Admin approval).
2. **Photographer Profile Management** — Studio bio, location, experience, gear, categories, and custom pricing packages.
3. **Photography Portfolio Gallery** — Filterable showcase, full-screen Lightbox viewer (with keyboard navigation), and drag-and-drop uploads.
4. **Search & Filter Photographers** — Live filtering by keyword, city, category, budget, and real-time event date availability.
5. **Booking & Scheduling System** — Interactive calendar preventing double bookings, package selector, time slots, and live fee breakdown.
6. **Booking Confirmation & Status Tracking** — Unique confirmation IDs (`CM-2026-XXXX`), visual status stepper, printable receipt, and cancellations.
7. **Customer Ratings & Reviews** — Interactive 1–5 star reviews on completed bookings that dynamically update photographer ratings.
8. **Admin Control Center** — Photographer approval queue, user management, global booking monitor, CSV export, and visual statistics charts.
9. **AWS Cloud Integration Layer** — Live simulated AWS activity log stream (`js/aws-config.js`) plus ready-to-deploy AWS SAM template (`aws/template.yaml`) and Lambda handlers (`aws/lambda/`).

## Deploying to AWS

See `aws/template.yaml` and run:

```bash
cd aws
sam build
sam deploy --guided
```

After deployment, update `js/aws-config.js` with the stack outputs (`ApiEndpoint`, `UserPoolId`, `UserPoolClientId`, `PortfolioBucketName`) and set `demoMode: false`.

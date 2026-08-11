# CyberLens AI - Project Overview

CyberLens AI is a modern, enterprise-grade website security vulnerability scanner and scoring platform. It is designed to take the complexity out of security reports by automatically running multiple industry-standard audits, normalizing the data, and using AI to explain vulnerabilities in plain, developer-friendly English.

---

## 🛠️ Technology Stack

We've built a robust, scalable architecture using modern tools across the stack.

### Backend & Infrastructure
* **Language/Framework**: Java 21, Spring Boot 3.3, Maven
* **Database**: PostgreSQL with Flyway for schema migrations
* **Containerization**: Docker Compose (orchestrating the DB, Backend, and ZAP daemon)
* **Security & Auth**: Spring Security, JWT (JSON Web Tokens)
* **Testing**: JUnit 5, Postman collections, Apache JMeter (load testing)

### Frontend
* **Core**: React 18, TypeScript, Vite
* **Styling**: Tailwind CSS (with custom utility classes and design tokens)
* **Animations**: 
  * **GSAP & Lenis**: For complex, scroll-scrubbed landing page animations (smooth scrolling, pinning, horizontal scrolling).
  * **Motion (Framer Motion)**: For dynamic, interactive UI transitions within the application dashboard.
  * **Three.js / React Three Fiber**: For the premium, lightweight 3D particle background on the hero section.
* **Data Visualization**: Recharts (for score breakdowns and historical trend lines)
* **Icons**: Lucide React

### External Integrations & Services
* **OWASP ZAP**: Running as a headless Docker daemon for comprehensive application scanning.
* **SSL Labs API**: For rigorous TLS/SSL certificate grading.
* **OpenAI API**: For generating context-aware explanations and remediation steps for every finding.
* **OpenHTMLToPDF**: Server-side engine for generating styled, downloadable PDF reports.

---

## 🚀 Core Features

### 1. Asynchronous Scan Orchestration
When a user submits a URL, the system fans out multiple asynchronous tasks to gather security data simultaneously:
* **OWASP ZAP**: Runs a spider and audits for vulnerabilities.
* **SSL Labs**: Evaluates cryptographic configuration.
* **Header Auditor**: Checks for critical security headers (CSP, HSTS, etc.).
* **Cookie Auditor**: Inspects cookies for `Secure`, `HttpOnly`, and `SameSite` flags.

### 2. Ethical Scanning & Domain Verification
We implemented a strict, non-negotiable security constraint:
* **Passive Mode (Default)**: Any unverified URL can be scanned passively. This means no intrusive attacks are launched; only public headers, cookies, SSL certificates, and a passive ZAP spider are checked.
* **Active Mode (Verified Only)**: Users must verify domain ownership via a DNS TXT record. Once verified, they unlock active, intrusive ZAP scanning capabilities for that domain.

### 3. Normalization & AI Remediation
Security tools spit out dense, hard-to-read logs. 
* The **Findings Normalizer** takes the output from all four disparate scanners and standardizes it into a single data model.
* The **AI Explanation Service** batches these findings and queries OpenAI to replace generic CVSS descriptions with actionable, plain-English explanations and concrete fixes.

### 4. Transparent Scoring Engine
The platform calculates a transparent 0-100 score based on four weighted categories:
* **Vulnerabilities (0-40 pts)**: Deductions based on severity (Critical -20, High -10, Medium -5, Low -2).
* **SSL (0-25 pts)**: Mapped directly from SSL Labs grades (A+ -> 25, B -> 15, F -> 0).
* **Headers (0-20 pts)**: 4 points each for key headers like CSP, HSTS, X-Frame-Options.
* **Cookies (0-15 pts)**: Prorated based on the percentage of compliant cookies.

### 5. Smart Reporting & Export
* **Grouped Dashboard**: Vulnerabilities are grouped intelligently by "Signature" (e.g., grouping 50 missing CSP header warnings into a single finding that affects "50 locations") to prevent overwhelm.
* **PDF Engine**: Users can download a styled PDF report. The backend generates an HTML template via Thymeleaf and renders it to a PDF using OpenHTMLToPDF. The PDF mirrors the frontend's grouping logic, ensuring a concise, readable document rather than hundreds of pages of repeated findings.

### 6. Premium UI/UX & Animations
We placed a massive emphasis on aesthetics to make the app feel state-of-the-art:
* **Landing Page**: Features a 3D particle background, staggered text entrances, pinned stacking cards to explain the problem, and a pinned horizontal-scroll section for the platform's benefits.
* **Dashboard**: Includes smooth sidebar layout transitions, spring-animated score counters, animated expandable finding cards, and a dark, glassmorphic design system (`#041c19` & `#77f2c1` color palette). Code-splitting ensures heavy animation libraries don't bloat the dashboard.

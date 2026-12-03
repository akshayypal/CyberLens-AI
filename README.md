# 🛡️ CyberLens AI

[![Java](https://img.shields.io/badge/Java-21-orange.svg?style=flat-square&logo=openjdk)](https://adoptium.net/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3.0-brightgreen.svg?style=flat-square&logo=springboot)](https://spring.io/projects/spring-boot)
[![React](https://img.shields.io/badge/React-18%20%2F%2019-61DAFB.svg?style=flat-square&logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC.svg?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791.svg?style=flat-square&logo=postgresql)](https://www.postgresql.org/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED.svg?style=flat-square&logo=docker)](https://www.docker.com/)
[![OWASP ZAP](https://img.shields.io/badge/OWASP-ZAP-blue.svg?style=flat-square&logo=owasp)](https://www.zaproxy.org/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-2.5_Flash-4285F4.svg?style=flat-square&logo=google)](https://ai.google.dev/)
[![License](https://img.shields.io/badge/License-Apache--2.0-lightgrey.svg?style=flat-square)](LICENSE)

> **Automated Website Vulnerability Scanning & Scoring Platform with AI-Powered Plain-English Remediation.**

---

## 📌 Table of Contents

- [Overview](#-overview)
- [The Problem vs. The Solution](#-the-problem-vs-the-solution)
- [System Architecture & Data Flow](#-system-architecture--data-flow)
- [Scoring Formula](#-scoring-formula)
- [Ethical Scanning & Domain Verification](#-ethical-scanning--domain-verification)
- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [Getting Started](#-getting-started)
  - [Prerequisites](#prerequisites)
  - [Option A: One-Command Docker Setup](#option-a-one-command-docker-setup-recommended)
  - [Option B: Local Development Setup](#option-b-local-development-setup)
- [Environment Variables](#-environment-variables)
- [API Reference](#-api-reference)
- [Testing & Quality Assurance](#-testing--quality-assurance)
- [Freeing Up Disk Space & Restoring Later](#-freeing-up-disk-space--restoring-later)
- [License](#-license)

---

## 🌐 Overview

**CyberLens AI** is an enterprise-grade website security vulnerability scanner and scoring platform. When a user submits a public URL, CyberLens coordinates multiple asynchronous audits:
1. **OWASP ZAP** (Passive spidering & optional active vulnerability scanning)
2. **Qualys SSL Labs API** (Cryptographic configuration, TLS protocol support, and certificate validation)
3. **HTTP Security Header Audit** (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy)
4. **Cookie Hygiene Audit** (`Secure`, `HttpOnly`, and `SameSite` flags across all session/tracking cookies)

Results are normalized into a unified schema, evaluated through a transparent **0–100 Security Scoring Engine**, enriched with context-aware **Google Gemini AI explanations and remediation code**, and visualized on an interactive React dashboard with PDF export capabilities.

---

## 💡 The Problem vs. The Solution

| Traditional Scanners | CyberLens AI |
|:---|:---|
| **Opaque, overwhelming reports**: Dumps hundreds of raw log lines and cryptic CVSS vectors. | **Deduplicated findings**: Groups alerts by vulnerability signature, collapsing 50 identical header warnings into 1 clear card. |
| **No standardized rating**: Hard to explain overall security posture to non-technical stakeholders. | **Deterministic 0–100 Score**: Transparent formula across Vulnerabilities (40), SSL (25), Headers (20), and Cookies (15). |
| **Generic recommendations**: "Update your headers" without concrete fixes. | **AI-Powered Code Fixes**: Gemini 2.5 Flash outputs copy-paste configuration snippets (Nginx, Apache, Express, Spring). |
| **Dangerous automated attacks**: Scanners can inadvertently crash third-party servers. | **Strict Ethical Gate**: Active intrusive attacks are physically locked until domain ownership is verified via an HTML meta tag. |

---

## 🏗️ System Architecture & Data Flow

```mermaid
flowchart TD
    User([User / Browser]) <-->|React 18 Dashboard| Frontend[Frontend UI: Vite + Tailwind + GSAP]
    Frontend <-->|REST API + SSE Stream| Backend[Spring Boot 3.3 API Gateway / Controller]
    
    subgraph "Core Orchestration Engine"
        Backend --> ScanOrch[Scan Orchestrator Async]
        ScanOrch --> Prioritizer[URL Prioritizer: High-Risk Routes First]
        
        Prioritizer --> FanOut{Parallel Fan-Out}
        FanOut --> ZAP[OWASP ZAP Client<br/>Passive / Active Daemon]
        FanOut --> SSL[SSL Labs Client<br/>Qualys API]
        FanOut --> Headers[Header Auditor<br/>CSP, HSTS, XFO]
        FanOut --> Cookies[Cookie Auditor<br/>Secure, HttpOnly, SameSite]
    end
    
    subgraph "Processing & Intelligence"
        ZAP & SSL & Headers & Cookies --> Normalizer[Findings Normalizer<br/>Standardize Severity & Category]
        Normalizer --> Deduplicator[Signature Deduplicator & Grouping]
        Deduplicator --> Scoring[Scoring Engine<br/>0-100 Mathematical Formula]
        Deduplicator --> AI[AI Explanation Service<br/>Gemini 2.5 Flash + Cache]
    end
    
    Scoring --> DB[(PostgreSQL 15<br/>Flyway Migrations)]
    AI --> DB
    
    DB --> PDFEngine[OpenHTMLToPDF Generator]
    PDFEngine -.->|Download Branded PDF| User
    DB -.->|Live Polling & SSE Updates| Frontend
```

---

## 🎯 Scoring Formula

CyberLens AI implements a strict, transparent, 100-point security scoring rubric:

$$\text{Overall Score} = \text{Vulnerability (0--40)} + \text{SSL (0--25)} + \text{Headers (0--20)} + \text{Cookies (0--15)}$$

### 1. Vulnerabilities ($0 - 40$ pts)
- Starts at **40 points**.
- Deductions per finding:
  - **Critical**: $-20$ points
  - **High**: $-10$ points
  - **Medium**: $-5$ points
  - **Low**: $-2$ points
- Floor: minimum **0 points**.

### 2. SSL / TLS Certificate ($0 - 25$ pts)
Mapped directly from Qualys SSL Labs grade:
| Grade | Points Awarded |
|:---|:---|
| **A+ / A** | 25 pts |
| **A-** | 22 pts |
| **B** | 15 pts |
| **C** | 8 pts |
| **D / F / T** | 0 pts |

### 3. HTTP Security Headers ($0 - 20$ pts)
**4 points each** for presence and valid configuration of:
- `Content-Security-Policy` (CSP)
- `Strict-Transport-Security` (HSTS)
- `X-Content-Type-Options`
- `X-Frame-Options`
- `Referrer-Policy`

### 4. Cookie Hygiene ($0 - 15$ pts)
Evaluates all cookies returned during scanning. **5 points each**, prorated by percentage of compliance:
- `Secure` flag: $5 \times (\% \text{ cookies with Secure})$
- `HttpOnly` flag: $5 \times (\% \text{ cookies with HttpOnly})$
- `SameSite` attribute (`Lax` or `Strict`): $5 \times (\% \text{ cookies with SameSite})$

---

## ⚖️ Ethical Scanning & Domain Verification

> [!IMPORTANT]
> **Active (intrusive) ZAP attacks must NEVER run against a domain unless ownership is verified.**
> This is a hard-coded security guarantee built into the domain verification architecture.

1. **Unverified URLs (Default)**:
   - Run in **Passive Mode**.
   - Inspects public HTTP response headers, cookie flags, SSL certificate validity, and passive crawler links.
   - Zero aggressive payload injection; 100% non-destructive and safe for any public website.
2. **Verified Domains**:
   - The user requests a verification token for their domain: `POST /api/domains/verify`.
   - The user adds an HTML `<meta>` tag to the `<head>` of the page served at `http://<domain>`:
     ```html
     <meta name="cyberlens-verification" content="<token>" />
     ```
   - CyberLens fetches `http://<domain>` and verifies the meta tag: `POST /api/domains/verify/{domain}/check`.
   - Once verified, the domain is marked `verified_at` in `domain_verifications` (and `domain_verified = true` on new scans), unlocking **Active Scanning** (SQLi, XSS, Path Traversal, and attack payloads).

---

## ✨ Key Features

- ⚡ **Asynchronous Fan-Out Pipeline**: Orchestrates ZAP, SSL Labs, and custom network auditors concurrently for sub-minute scan completion.
- 🎯 **Intelligent URL Prioritizer**: Automatically prioritizes high-risk attack surfaces (`/admin*`, `/api/*`, `/payment*`, `/upload*`) over static assets (`/images/*`, `/css/*`, `/js/*`).
- 🤖 **Google Gemini 2.5 Flash Remediation**: Replaces cryptic CVE numbers with actionable root-cause analysis and copy-paste fixes tailored to your stack.
- 🗂️ **Signature Deduplication**: Aggregates repetitive warnings across hundreds of endpoints into clean, single-finding summaries with affected URL listings.
- 📄 **Server-Side PDF Export**: Uses OpenHTMLToPDF and Thymeleaf to generate styled, executive-ready security assessment reports.
- 🎨 **State-of-the-Art Dark UI**: Designed with Tailwind CSS, Three.js 3D interactive particle fields, GSAP scroll scrub triggers, and smooth layout animations.
- 📡 **Real-time Scan Streaming**: Live SSE (Server-Sent Events) feed communicating scanner status updates to the client.

---

## 🧰 Technology Stack

### Backend
- **Language & Framework**: Java 21, Spring Boot 3.3.0, Maven
- **Database & Persistence**: PostgreSQL 15, Spring Data JPA, Hibernate
- **Database Migrations**: Flyway
- **Security & Rate Limiting**: Spring Security, JJWT (0.11.5), Bucket4j (8.10.1)
- **PDF Engine**: OpenHTMLToPDF (1.0.10), Thymeleaf
- **AI Integration**: Google Gemini 2.5 Flash API (with in-memory cache & fallback)

### Frontend
- **Framework**: React 18 / 19, TypeScript, Vite
- **Styling**: Tailwind CSS, PostCSS, Lucide React Icons
- **Animations & Visuals**: GSAP 3, Lenis smooth scrolling, Three.js / React Three Fiber, Framer Motion
- **Data Visualization**: Recharts (Score breakdowns, historical trends)

### External Tools & Infrastructure
- **Vulnerability Scanner**: OWASP ZAP (Docker daemon on port `8081`)
- **SSL Assessment**: Qualys SSL Labs REST API v3
- **Containerization**: Docker & Docker Compose
- **Testing**: JUnit 5, Mockito, Postman Collection, Apache JMeter

---

## 🚀 Getting Started

### Prerequisites
- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (recommended for containerized execution)
- [Java 21 JDK](https://adoptium.net/) (if running backend locally)
- [Node.js 18+](https://nodejs.org/) & `npm` (if running frontend locally)
- A free **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)

---

### Option A: One-Command Docker Setup (Recommended)

1. **Clone the repository**:
   ```bash
   git clone https://github.com/akshayypal/CyberLens-AI.git
   cd CyberLens-AI
   ```

2. **Configure your Gemini API Key**:
   Create or edit `.env` in the root directory:
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   ```

3. **Start all services**:
   ```bash
   docker compose up --build
   ```
   Docker Compose will automatically start:
   - **PostgreSQL Database** on `localhost:5432`
   - **OWASP ZAP Daemon** on `localhost:8081`
   - **CyberLens Backend** on `localhost:8082`

4. **Start the Frontend**:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open `http://localhost:5173` in your browser.

---

### Option B: Local Development Setup

#### 1. Start Support Services (Postgres & ZAP)
You can start just Postgres and ZAP using Docker:
```bash
docker compose up postgres zap -d
```

#### 2. Run Backend
Set your environment variables and start Spring Boot (ensure `JAVA_HOME` points to JDK 21):
```bash
# Windows PowerShell
$env:GEMINI_API_KEY="your_gemini_api_key"
mvn clean spring-boot:run

# Linux / macOS
export GEMINI_API_KEY="your_gemini_api_key"
mvn clean spring-boot:run
```
Backend will be live at `http://localhost:8080` (or `http://localhost:8082` if mapped through Docker).

#### 3. Run Frontend
```bash
cd frontend
npm install
npm run dev
```

---

## 🔑 Environment Variables

| Variable | Description | Default |
|:---|:---|:---|
| `GEMINI_API_KEY` | Google Gemini API Key for generating AI remediations | **Required** |
| `SPRING_DATASOURCE_URL` | PostgreSQL JDBC Connection URL | `jdbc:postgresql://localhost:5432/cyberlens_db` |
| `SPRING_DATASOURCE_USERNAME` | PostgreSQL database user | `cyberlens_user` |
| `SPRING_DATASOURCE_PASSWORD` | PostgreSQL database password | `cyberlens_password` |
| `ZAP_API_URL` | OWASP ZAP Daemon REST endpoint | `http://localhost:8081` |
| `GEMINI_MODEL` | Gemini Model Identifier | `gemini-2.5-flash` |

---

## 📡 API Reference

### 🔐 Authentication
| Method | Endpoint | Description |
|:---|:---|:---|
| `POST` | `/api/auth/signup` | Register a new user account |
| `POST` | `/api/auth/login` | Authenticate and receive a JWT Bearer token |

### 🔍 Scans
| Method | Endpoint | Description |
|:---|:---|:---|
| `POST` | `/api/scans` | Create and enqueue a scan (`{"url": "...", "active": false}`) |
| `GET` | `/api/scans/{id}` | Get scan status and overall score |
| `GET` | `/api/scans/{id}/stream` | SSE real-time scan progress updates |
| `GET` | `/api/scans/{id}/findings` | Retrieve all raw findings for a scan |
| `GET` | `/api/scans/{id}/findings/grouped` | Retrieve deduplicated findings grouped by signature |
| `GET` | `/api/scans/{id}/findings/summary` | Get breakdown metrics by severity and OWASP category |
| `PATCH` | `/api/scans/{id}/findings/status` | Update finding status (`OPEN`, `RESOLVED`, `FALSE_POSITIVE`) |
| `GET` | `/api/scans/{id}/score` | Get score breakdown across all 4 categories |
| `GET` | `/api/scans/{id}/report/pdf` | Download branded security audit report as PDF |
| `GET` | `/api/scans/history` | Retrieve paginated history of scans for logged-in user |

### 🛡️ Domain Verification
| Method | Endpoint | Description |
|:---|:---|:---|
| `POST` | `/api/domains/verify` | Request meta-tag challenge token for domain verification |
| `POST` | `/api/domains/verify/{domain}/check` | Validate HTML `cyberlens-verification` meta tag for domain |
| `GET` | `/api/domains` | List all verified domains for authenticated user |

---

## 🧪 Testing & Quality Assurance

### Automated Unit & Integration Tests
Run tests using Maven (note: must use JDK 21):
```bash
mvn test
```

### Postman Collection
Import `cyberlens.postman_collection.json` into Postman to test all endpoints out-of-the-box. Includes preconfigured environment variables and test scripts.

### JMeter Load Testing
A ready-to-run Apache JMeter test plan is included at `cyberlens_load_test.jmx` to test concurrent scan submissions and queue handling.

---

## 🧹 Freeing Up Disk Space & Restoring Later

Because this project is pushed to GitHub, **you can safely delete the local folder and prune Docker images to free up gigabytes of memory and disk space**, then restore everything in minutes whenever needed.

### Step 1: Freeing Up Disk Space (Docker Prune)

Docker images (especially OWASP ZAP and Postgres) can consume **3 to 5+ GB** of storage.

1. **Stop and remove all running containers and volumes**:
   ```bash
   docker compose down -v
   ```
2. **Remove all cached CyberLens Docker images & build cache**:
   ```bash
   # Remove all unused Docker containers, networks, and images
   docker system prune -a --volumes
   ```
3. **Reclaim WSL2 Virtual Disk Space on Windows (Optional, Huge Savings)**:
   On Windows, Docker Desktop uses WSL2 which stores data in a virtual drive (`ext4.vhdx`). Windows doesn't automatically shrink this file even after pruning. To reclaim actual Windows drive storage:
   - Open **Docker Desktop** -> Click the **Gear (Settings)** icon.
   - Go to **Troubleshoot** -> Click **Clean / Purge data**.
   - Or run `wsl --shutdown` in PowerShell, then use `diskpart` to compact the `ext4.vhdx` file.

### Step 2: Safely Deleting the Local Code Directory
Once you have pushed all your commits to GitHub:
```powershell
# In PowerShell (from the parent directory):
Remove-Item -Recurse -Force CyberLens-AI
```

### Step 3: How to Restore and Run Everything Later
Whenever you want to run CyberLens AI again in the future:
```bash
# 1. Clone your repository
git clone https://github.com/akshayypal/CyberLens-AI.git
cd CyberLens-AI

# 2. Add your Gemini API key to .env
echo "GEMINI_API_KEY=your_key_here" > .env

# 3. Spin up Docker (Docker will automatically re-download images and rebuild the backend!)
docker compose up --build
```
Everything will be rebuilt and run automatically.

---

## 📄 License

This project is licensed under the Apache License 2.0. See the [LICENSE](LICENSE) file for details.

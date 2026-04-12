# Final Report Skeleton (Delivery App)

This template is tailored to your React Native + Expo + Supabase delivery assistant project.

## Title Page

- Project title
- Student name and ID
- Module name and code
- Supervisor
- Date

## Abstract (150-250 words)

- Problem context
- Proposed solution
- Tech stack and method
- Key results
- Final conclusion

## 1. Introduction

### 1.1 Problem Statement

Describe the operational problem for delivery drivers (restaurant uncertainty, waiting time inefficiency, route friction).

### 1.2 Aim and Objectives

List measurable objectives, for example:

- Build location-aware restaurant discovery.
- Provide check-in/check-out workflow to capture waiting-time data.
- Produce live and historical restaurant analytics.
- Validate reliability using automated tests.

### 1.3 Scope

- In scope: mobile app flows, map interaction, analytics derived from check-ins.
- Out of scope: large-scale production hardening, enterprise auth, offline sync (if not implemented).

## 2. Requirements and Success Criteria

### 2.1 Functional Requirements

Define functional requirements using formal IDs and testable statements.

| ID | Requirement Statement | Priority | Verification Method | Status |
|---|---|---|---|---|
| FR-01 | The system shall allow a driver to register and authenticate using email and password credentials. | Core | Integration test and user acceptance scenario | Achieved |
| FR-02 | The system shall allow a driver to sign out and return to the authentication interface. | Core | Integration test | Achieved |
| FR-03 | The system shall obtain and use device location to initialise map context. | Core | Functional test | Achieved |
| FR-04 | The system shall retrieve and display nearby restaurants as interactive map markers. | Core | Service and UI test | Achieved |
| FR-05 | The system shall prompt for confirmation before launching external navigation to a selected restaurant. | Core | UI behavior test | Achieved |
| FR-06 | The system shall allow a driver to create a check-in record at a selected restaurant. | Core | Service test | Achieved |
| FR-07 | The system shall allow a driver to complete check-out and persist completion state. | Core | Service test | Achieved |
| FR-08 | The system shall present live restaurant queue indicators, including waiting count and average wait. | Core | Service and UI test | Achieved |
| FR-09 | The system shall compute historical hourly waiting-time analytics with defined fallback logic for sparse data. | Core | Service test | Achieved |
| FR-10 | The system shall provide a retry mechanism after restaurant data retrieval failure. | Core | Hook/UI test | Achieved |
| FR-11 | The system should provide restaurant filtering by cuisine category and distance radius. | Extended | Prototype evaluation or future iteration | Not achieved |
| FR-12 | The system should provide a historical driver visit timeline with searchable records. | Extended | Prototype evaluation or future iteration | Not achieved |
| FR-13 | The system should provide role-based operational views for administrative monitoring. | Extended | Design validation | Not achieved |
| FR-14 | The system should allow drivers to bookmark favourite restaurants for faster access. | Extended | Design validation | Not achieved |

### 2.2 Non-Functional Requirements

Define quality attributes with measurable intent where possible.

| ID | Requirement Statement | Target / Constraint | Verification Method | Status |
|---|---|---|---|---|
| NFR-01 | The system shall maintain functional correctness across core flows through automated testing. | Full pass of project test suite | Test execution report | Achieved |
| NFR-02 | The system shall tolerate API or database failures without terminating the application unexpectedly. | Graceful error handling in key workflows | Fault-injection tests | Achieved |
| NFR-03 | The system shall deliver acceptable interaction latency for routine operations on standard student hardware. | Responsive map and data refresh interactions | Manual performance assessment | Partially achieved |
| NFR-04 | The system shall support maintainability through modular architecture and static typing. | Clear separation of UI, hooks, services, and providers | Code structure review | Achieved |
| NFR-05 | The system shall support cross-platform delivery through a shared mobile codebase. | Primary deployment via Expo React Native stack | Multi-platform smoke test | Partially achieved |
| NFR-06 | The system should preserve essential usability when network quality is degraded. | Degraded-mode behavior defined | Scenario-based evaluation | Not achieved |
| NFR-07 | The system should provide accessible interaction patterns, including readable contrast and meaningful labels. | Baseline WCAG-informed practices | Accessibility walkthrough | Partially achieved |
| NFR-08 | The system should protect user and operational data through secure credential and backend practices. | No plaintext credential exposure; controlled data access | Security checklist | Partially achieved |
| NFR-09 | The system should support operational observability through structured logging and diagnostics. | Key flows produce actionable logs | Logging review | Not achieved |
| NFR-10 | The system should remain extensible for higher concurrent usage and additional analytics modules. | Architecture supports future scaling decisions | Design rationale review | Partially achieved |

### 2.3 Requirement-to-Implementation Traceability

Create a traceability matrix that maps each requirement ID to:

- implementation component(s)
- validation method
- evidence location (test file, figure, or appendix item)

## 3. Background and Design Rationale

### 3.1 Technology Choices

- Expo/React Native for cross-platform delivery
- Supabase for backend persistence and querying
- Overpass/OpenStreetMap source for restaurant discovery
- Jest + Testing Library for test automation

### 3.2 Architecture Overview

Describe key layers:

- UI routes and screens (`app/`)
- Reusable components (`components/`)
- State/data hooks (`hooks/`)
- Services and integrations (`lib/services/`)
- Providers (`provider/`)

Add one diagram (component or data-flow diagram).

## 4. Implementation

### 4.1 Authentication Flow

- Sign in/up screens and auth provider behavior.

### 4.2 Dashboard and Map Interaction

- Location usage
- Restaurant markers
- Recenter + navigation prompt behavior
- Loading and error overlays

### 4.3 Restaurant Data and Analytics Pipeline

- Fetch nearby restaurants
- Fetch/compute waiting stats
- Compute current-hour historical basis fallback strategy

### 4.4 Driver Check-In Lifecycle

- Create check-in record
- Close check-in and status transitions

## 5. Testing and Evaluation

### 5.1 Test Strategy

- Unit tests for utility functions
- Hook tests for async state transitions
- Service tests for parsing/fallback logic
- Screen/component tests for UI behavior

### 5.2 Test Results

Insert latest results:

- Test suites passed: 15/15
- Tests passed: 46/46

### 5.3 Coverage Summary

Insert latest coverage snapshot and interpretation (strengths + branch gaps).

### 5.4 Evaluation Against Objectives

For each objective from Section 1.2, provide:

- objective statement
- evaluation criterion
- supporting evidence
- critical interpretation and limitations

## 6. Critical Reflection

### 6.1 What Worked Well

- Architecture decisions that improved implementation speed or quality.

### 6.2 Limitations

Examples:

- Data quality depends on source map metadata.
- No advanced prediction model for wait time.
- Limited real-world load testing.

### 6.3 Future Work

- Better predictive analytics
- Driver history and personalized recommendations
- Offline support and sync conflict handling
- Deployment hardening/monitoring

## 7. Conclusion

- Restate problem, approach, outcome, and contribution.

## References

Use required citation style from your module handbook.

## Appendices

- A. Setup and run instructions
- B. Additional test logs and screenshots
- C. Requirement traceability matrix
- D. Optional demo storyboard

---

## Evidence Matrix Template

Use this table in the appendix to directly tie marks to evidence.

| Criterion | Claim | Evidence | Location |
|---|---|---|---|
| Functionality | Authentication works | Sign-in/sign-up tests pass | `__tests__/auth/sign-in.test.tsx`, `__tests__/auth/sign-up.test.tsx` |
| Functionality | Dashboard map interactions work | Dashboard behavior tests pass | `__tests__/dashboard.test.tsx` |
| Data Layer | Restaurant parsing and analytics behavior verified | Service tests (including fallback logic) pass | `__tests__/lib/services/restaurantService.test.ts` |
| Reliability | Driver lifecycle behavior verified | Driver hook/service tests pass | `__tests__/hooks/useDriverCheckIn.test.tsx`, `__tests__/lib/services/driverService.test.ts` |
| Quality | Core logic has broad automated checks | Coverage report summary | `coverage/lcov-report/index.html` |

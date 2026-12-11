# Technical Specification: ATI Nursing Cohort Readiness & Risk Flagging

## 1. Business Scenario
Nursing program directors need early visibility into student assessment performance before clinical rotations or NCLEX prep. Raw assessment exports contain multiple retake attempts, incomplete sub-domains, and varying score scales.

## 2. Business Rules & Edge Cases
1. **Latest Valid Attempt Rule:** When a student retakes an assessment, only the most recent `COMPLETED` attempt counts toward current readiness; `IN_PROGRESS` or `INVALIDATED` attempts are excluded from active scoring.
2. **Readiness Tiers:**
   - **Proficient (Level 2+):** Composite score >= `75.0%` AND no clinical sub-domain below `65.0%`.
   - **Developing (Level 1):** Composite score `60.0% – 74.9%`, OR composite >= `75.0%` with at least one clinical sub-domain `< 65.0%` (Domain Gap Override).
   - **At-Risk (Below Level 1):** Composite score `< 60.0%` OR `2+` consecutive failed attempts (`< 60.0%`).
3. **Data Integrity:** Null or out-of-range scores (`< 0` or `> 100`) must be rejected during ingestion and logged for review rather than skewing cohort averages.

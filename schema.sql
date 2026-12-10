-- ============================================================================
-- ATI Nursing Cohort Readiness Schema (SQL Server)
-- ============================================================================

CREATE TABLE Cohorts (
    CohortId        INT IDENTITY(1,1) PRIMARY KEY,
    CohortCode      VARCHAR(20) NOT NULL UNIQUE, -- e.g., 'BSN-2027-SPRING'
    ProgramName     NVARCHAR(100) NOT NULL,
    TargetExamDate  DATE NOT NULL
);

CREATE TABLE Students (
    StudentId       INT IDENTITY(1,1) PRIMARY KEY,
    CohortId        INT NOT NULL FOREIGN KEY REFERENCES Cohorts(CohortId),
    StudentCode     VARCHAR(20) NOT NULL UNIQUE,
    FullName        NVARCHAR(100) NOT NULL,
    EnrollmentState VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
);

CREATE TABLE Assessments (
    AssessmentId    INT IDENTITY(1,1) PRIMARY KEY,
    AssessmentCode  VARCHAR(30) NOT NULL UNIQUE, -- e.g., 'ATI-MEDSURG-01'
    Title           NVARCHAR(120) NOT NULL,
    PassingCutScore DECIMAL(5,2) NOT NULL DEFAULT 60.00
);

CREATE TABLE AttemptHistory (
    AttemptId           INT IDENTITY(1,1) PRIMARY KEY,
    StudentId           INT NOT NULL FOREIGN KEY REFERENCES Students(StudentId),
    AssessmentId        INT NOT NULL FOREIGN KEY REFERENCES Assessments(AssessmentId),
    AttemptNumber       INT NOT NULL CHECK (AttemptNumber >= 1),
    AttemptStatus       VARCHAR(20) NOT NULL CHECK (AttemptStatus IN ('COMPLETED', 'IN_PROGRESS', 'INVALIDATED')),
    CompositeScore      DECIMAL(5,2) NULL CHECK (CompositeScore BETWEEN 0 AND 100),
    PharmacologyScore   DECIMAL(5,2) NULL CHECK (PharmacologyScore BETWEEN 0 AND 100),
    MedSurgScore        DECIMAL(5,2) NULL CHECK (MedSurgScore BETWEEN 0 AND 100),
    SafetyInfectionScore DECIMAL(5,2) NULL CHECK (SafetyInfectionScore BETWEEN 0 AND 100),
    SubmittedAt         DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT UQ_Student_Assessment_Attempt UNIQUE (StudentId, AssessmentId, AttemptNumber)
);

-- Seed Synthetic Cohort Data
INSERT INTO Cohorts (CohortCode, ProgramName, TargetExamDate)
VALUES ('BSN-2027-SP', 'Bachelor of Science in Nursing', '2027-05-15');

INSERT INTO Students (CohortId, StudentCode, FullName) VALUES
(1, 'STU-1001', 'Maya Lin'),
(1, 'STU-1002', 'Jordan Vance'),
(1, 'STU-1003', 'Elena Rostova'),
(1, 'STU-1004', 'Devon Brooks');

INSERT INTO Assessments (AssessmentCode, Title, PassingCutScore)
VALUES ('RN-ADULT-MEDSURG', 'RN Adult Medical Surgical Proctored', 60.00);

INSERT INTO AttemptHistory
(StudentId, AssessmentId, AttemptNumber, AttemptStatus, CompositeScore, PharmacologyScore, MedSurgScore, SafetyInfectionScore, SubmittedAt)
VALUES
-- Maya Lin: Proficient across all domains
(1, 1, 1, 'COMPLETED', 84.50, 80.00, 86.00, 88.00, '2026-11-10 10:00:00'),
-- Jordan Vance: High composite, but Pharmacology domain gap (<65%) -> triggers Developing
(2, 1, 1, 'COMPLETED', 77.00, 58.00, 85.00, 82.00, '2026-11-10 10:15:00'),
-- Elena Rostova: First attempt failed, second attempt improved to Developing
(3, 1, 1, 'COMPLETED', 55.00, 52.00, 56.00, 57.00, '2026-11-01 09:00:00'),
(3, 1, 2, 'COMPLETED', 68.50, 66.00, 70.00, 69.50, '2026-11-18 14:30:00'),
-- Devon Brooks: Two consecutive failed attempts -> At-Risk
(4, 1, 1, 'COMPLETED', 54.00, 50.00, 55.00, 57.00, '2026-11-01 09:00:00'),
(4, 1, 2, 'COMPLETED', 58.00, 54.00, 59.00, 61.00, '2026-11-18 14:30:00');
GO

-- View: Latest Completed Attempt + Lowest Domain Flag per Student
CREATE OR ALTER VIEW vw_StudentLatestReadiness AS
WITH RankedAttempts AS (
    SELECT
        ah.*,
        ROW_NUMBER() OVER (
            PARTITION BY ah.StudentId, ah.AssessmentId
            ORDER BY ah.AttemptNumber DESC, ah.SubmittedAt DESC
        ) AS rn
    FROM AttemptHistory ah
    WHERE ah.AttemptStatus = 'COMPLETED'
)
SELECT
    c.CohortCode,
    s.StudentCode,
    s.FullName,
    a.AssessmentCode,
    ra.AttemptNumber AS LatestAttempt,
    ra.CompositeScore,
    ra.PharmacologyScore,
    ra.MedSurgScore,
    ra.SafetyInfectionScore,
    CASE
        WHEN ra.CompositeScore < 60.00 THEN 'At-Risk'
        WHEN ra.CompositeScore >= 75.00
             AND ra.PharmacologyScore >= 65.00
             AND ra.MedSurgScore >= 65.00
             AND ra.SafetyInfectionScore >= 65.00 THEN 'Proficient'
        ELSE 'Developing'
    END AS ReadinessTier
FROM RankedAttempts ra
JOIN Students s ON s.StudentId = ra.StudentId
JOIN Cohorts c ON c.CohortId = s.CohortId
JOIN Assessments a ON a.AssessmentId = ra.AssessmentId
WHERE ra.rn = 1;
GO
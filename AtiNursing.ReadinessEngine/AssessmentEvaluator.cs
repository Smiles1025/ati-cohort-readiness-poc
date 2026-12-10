using System;
using System.Collections.Generic;
using System.Linq;

namespace AtiNursing.ReadinessEngine
{
    public enum ReadinessTier { AtRisk, Developing, Proficient }

    public record AssessmentAttempt(
        int AttemptNumber,
        string Status,
        decimal CompositeScore,
        decimal PharmacologyScore,
        decimal MedSurgScore,
        decimal SafetyInfectionScore
    );

    public class AssessmentEvaluator
    {
        public (ReadinessTier Tier, string FlagReason) EvaluateStudent(IEnumerable<AssessmentAttempt> attempts)
        {
            var completed = attempts
                .Where(a => string.Equals(a.Status, "COMPLETED", StringComparison.OrdinalIgnoreCase))
                .OrderBy(a => a.AttemptNumber)
                .ToList();

            if (!completed.Any())
                return (ReadinessTier.AtRisk, "No completed attempts on record");

            foreach (var a in completed)
            {
                if (a.CompositeScore is < 0 or > 100)
                    throw new ArgumentOutOfRangeException(nameof(a.CompositeScore), "Score must be between 0 and 100.");
            }

            // Check consecutive failures (< 60%)
            int consecutiveFails = 0;
            foreach (var attempt in completed)
            {
                consecutiveFails = attempt.CompositeScore < 60m ? consecutiveFails + 1 : 0;
            }

            var latest = completed.Last();

            if (latest.CompositeScore < 60m || consecutiveFails >= 2)
                return (ReadinessTier.AtRisk, "Composite below 60% or repeated failing attempts");

            bool hasDomainGap = latest.PharmacologyScore < 65m
                             || latest.MedSurgScore < 65m
                             || latest.SafetyInfectionScore < 65m;

            if (latest.CompositeScore >= 75m && !hasDomainGap)
                return (ReadinessTier.Proficient, "Meets composite and all clinical domain benchmarks");

            string reason = hasDomainGap
                ? "Domain remediation required (<65% in a clinical sub-domain)"
                : "Composite between 60.0% and 74.9%";

            return (ReadinessTier.Developing, reason);
        }
    }
}
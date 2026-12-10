using System;
using System.Collections.Generic;
using Xunit;
using AtiNursing.ReadinessEngine;

namespace AtiNursing.ReadinessEngine.Tests
{
    public class AssessmentEvaluatorTests
    {
        private readonly AssessmentEvaluator _evaluator = new();

        [Fact]
        public void EvaluateStudent_IgnoresInProgressRetake_UsesLatestCompleted()
        {
            var attempts = new List<AssessmentAttempt>
            {
                new(1, "COMPLETED", 82.0m, 80.0m, 84.0m, 82.0m),
                new(2, "IN_PROGRESS", 0m, 0m, 0m, 0m)
            };

            var result = _evaluator.EvaluateStudent(attempts);

            Assert.Equal(ReadinessTier.Proficient, result.Tier);
        }

        [Fact]
        public void EvaluateStudent_HighCompositeWithLowPharmacology_DowngradesToDeveloping()
        {
            var attempts = new List<AssessmentAttempt>
            {
                new(1, "COMPLETED", 78.0m, 58.0m, 85.0m, 84.0m)
            };

            var result = _evaluator.EvaluateStudent(attempts);

            Assert.Equal(ReadinessTier.Developing, result.Tier);
            Assert.Contains("Domain remediation", result.FlagReason);
        }

        [Fact]
        public void EvaluateStudent_OutOfRangeScore_ThrowsArgumentOutOfRangeException()
        {
            var attempts = new List<AssessmentAttempt>
            {
                new(1, "COMPLETED", 105.0m, 80.0m, 80.0m, 80.0m)
            };

            Assert.Throws<ArgumentOutOfRangeException>(() => _evaluator.EvaluateStudent(attempts));
        }
    }
}
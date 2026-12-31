# URN: test:atdd:review-applicability:Acceptance-03
# Acceptance: acc:TOO-5:Acceptance-03
import unittest
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]


class ReviewerScopeTests(unittest.TestCase):
    def test_v1_default_preserves_historical_selector_for_existing_consumers(self):
        registry = yaml.safe_load((ROOT / "selectors/default.yaml").read_text())
        self.assertEqual(registry["schema"], "pi-atdd/selectors/v1")
        selector = next(item for item in registry["selectors"] if item["id"] == "review-reconciliation")
        self.assertEqual(selector["operations"], ["task", "edit", "create", "review"])
        self.assertIn("review", selector["terms"])
        self.assertEqual(selector["rules"], ["reviewer.reconciliation.behavioral"])
        self.assertNotIn("actor_roles", selector)

    def test_v2_replacement_metadata_identifies_the_exact_legacy_selector(self):
        registry = yaml.safe_load((ROOT / "selectors/reviewer-v2.yaml").read_text())
        self.assertEqual(registry["schema"], "pi-atdd/selectors/v2")
        self.assertEqual(registry["replaces"], [{"schema": "pi-atdd/selectors/v1", "id": "review-reconciliation"}])

    def test_v2_reviewer_selector_uses_role_not_task_wording(self):
        registry = yaml.safe_load((ROOT / "selectors/reviewer-v2.yaml").read_text())
        self.assertEqual(registry["schema"], "pi-atdd/selectors/v2")
        selector = next(item for item in registry["selectors"] if item["id"] == "reviewer-policy")
        self.assertEqual(selector["operations"], ["review"])
        self.assertEqual(selector["actor_roles"], ["reviewer"])
        self.assertNotIn("terms", selector)

    def test_policy_covers_only_evidenced_material_in_scope_findings(self):
        path = ROOT / "catalog/pi-atdd/conventions/reviewer/review-scope/reviewer.review-scope.material-evidence.convention.yaml"
        policy = yaml.safe_load(path.read_text())
        text = policy["content"]["normative_text"].lower()
        for phrase in ("reachable", "in-scope", "material", "evidence a second reader can inspect", "strict convention", "acceptance is proven", "is missing", "return or escalate"):
            self.assertIn(phrase, text)

    def test_v2_reviewer_policy_does_not_select_unrelated_shared_rules(self):
        registry = yaml.safe_load((ROOT / "selectors/reviewer-v2.yaml").read_text())
        selector = next(item for item in registry["selectors"] if item["id"] == "reviewer-policy")
        self.assertIn("reviewer.review-scope.material-evidence", selector["rules"])
        self.assertTrue(all(rule.startswith("reviewer.") for rule in selector["rules"]))
        self.assertNotIn("shared.*", selector["rules"])

    def test_non_review_control_does_not_match_v2_review_only_selector(self):
        registry = yaml.safe_load((ROOT / "selectors/reviewer-v2.yaml").read_text())
        selector = next(item for item in registry["selectors"] if item["id"] == "reviewer-policy")
        self.assertNotIn("task", selector["operations"])
        self.assertNotIn("edit", selector["operations"])

    def test_clean_and_speculative_cases_are_nonblocking_but_material_case_is_returned(self):
        path = ROOT / "catalog/pi-atdd/conventions/reviewer/review-scope/reviewer.review-scope.material-evidence.convention.yaml"
        policy = yaml.safe_load(path.read_text())
        text = policy["content"]["normative_text"].lower()
        cases = {
            "clean": ("acceptance is proven", "reachable in-scope material discrepancy remains"),
            "speculative": ("do not block on speculative possibilities", "no credible path"),
            "material": ("concrete trigger", "credible path to material", "evidence a second reader can inspect"),
        }
        for name, required in cases.items():
            with self.subTest(name=name):
                for phrase in required:
                    self.assertIn(phrase, text)

    def test_applicable_strict_breach_and_unknown_evidence_are_not_silently_approved(self):
        path = ROOT / "catalog/pi-atdd/conventions/reviewer/review-scope/reviewer.review-scope.material-evidence.convention.yaml"
        policy = yaml.safe_load(path.read_text())
        text = policy["content"]["normative_text"].lower()
        self.assertIn("applicable strict-rule breach is material", text)
        self.assertIn("evidence is missing", text)
        self.assertIn("mismatched, or contradictory", text)
        self.assertIn("return or escalate", text)
        self.assertIn("never infer approval", text)

    def test_v2_actor_role_selector_keeps_both_reviewer_rules(self):
        registry = yaml.safe_load((ROOT / "selectors/reviewer-v2.yaml").read_text())
        selector = next(item for item in registry["selectors"] if item["id"] == "reviewer-policy")
        self.assertEqual(selector["actor_roles"], ["reviewer"])
        self.assertNotIn("terms", selector)
        self.assertIn("reviewer.reconciliation.behavioral", selector["rules"])
        self.assertIn("reviewer.review-scope.material-evidence", selector["rules"])
        self.assertNotIn("shared.*", selector["rules"])


if __name__ == "__main__":
    unittest.main()

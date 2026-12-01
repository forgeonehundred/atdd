# URN: test:atdd-plan-core:scrum-vocabulary:present-the-session-in-scrum-names
# Phase: GREEN
# Layer: unit
# Assertion: behavioral
"""`atdd plan --scrum` — present a decomposition session in Scrum and market names.

Operators evaluate a plan in the words their market uses (product goal, epic,
expected outcome, user story, acceptance criterion, user journey). `--scrum`
saves that choice on the session and adds the names alongside the state, while
every stored kind, ref, spec, step and verdict stays exactly as it was
(planner.scrum.identity-unchanged). `atdd plan --scrum guidelines` also hands
the agent the planner.scrum.* guideline nodes.
"""
from __future__ import annotations

import json
from pathlib import Path

from atdd.planner.commands.plan_session import PlanSession
from atdd.planner.commands.plan_session_cli import run

_WAGON = {"wagon": "issue-invoices", "description": "issue the month's invoices"}
_TRAIN = {"train_id": "train:owner:monthly-cycle", "category": "error", "title": "Statement does not balance"}


def _out(capsys) -> dict:
    return json.loads(capsys.readouterr().out.strip().splitlines()[-1])


def _to_compose(root: Path, sid: str, *flags: str) -> None:
    assert run(["--root", str(root), *flags, "start", "--id", sid, "--main-job", "get paid for delivered work"]) == 0
    assert run(["--root", str(root), "advance", "--id", sid, "--step", "attach"]) == 0
    assert run(["--root", str(root), "source", "--id", sid, "a source"]) == 0
    assert run(["--root", str(root), "advance", "--id", sid, "--step", "compose"]) == 0


def test_scrum_start_presents_units_with_scrum_names(tmp_path, capsys):
    _to_compose(tmp_path, "s1", "--scrum")
    assert run(["--root", str(tmp_path), "unit", "--id", "s1", "--kind", "wagon",
                "--ref", "wagon:issue-invoices", "--spec", json.dumps(_WAGON)]) == 0
    assert run(["--root", str(tmp_path), "unit", "--id", "s1", "--kind", "train",
                "--ref", "train:owner:monthly-cycle", "--spec", json.dumps(_TRAIN)]) == 0
    assert run(["--root", str(tmp_path), "decide", "--id", "s1",
                "--ref", "wagon:issue-invoices", "--verdict", "pivot", "--mod", "any currency"]) == 0
    capsys.readouterr()

    assert run(["--root", str(tmp_path), "show", "--id", "s1"]) == 0
    state = _out(capsys)
    display = state["display"]
    assert display["vocabulary"] == "scrum"
    assert display["step"] == "backlog refinement"
    assert display["main_job"] == "product goal"
    assert display["units"]["wagon:issue-invoices"] == {"kind": "epic", "verdict": "adjust"}
    assert display["units"]["train:owner:monthly-cycle"] == {
        "kind": "user journey", "verdict": "pending", "path": "error path"}


def test_scrum_is_presentation_only(tmp_path, capsys):
    """The stored session is the same with or without --scrum, apart from the choice itself."""
    for sid, flags in (("plain", ()), ("scrum", ("--scrum",))):
        _to_compose(tmp_path, sid, *flags)
        assert run(["--root", str(tmp_path), "unit", "--id", sid, "--kind", "wagon",
                    "--ref", "wagon:issue-invoices", "--spec", json.dumps(_WAGON)]) == 0
        assert run(["--root", str(tmp_path), "decide", "--id", sid,
                    "--ref", "wagon:issue-invoices", "--verdict", "kill"]) == 0
    capsys.readouterr()

    plain, scrum = PlanSession.load("plain", tmp_path), PlanSession.load("scrum", tmp_path)
    assert (plain.vocabulary, scrum.vocabulary) == (None, "scrum")
    assert plain.step == scrum.step == "compose"
    assert plain.units == scrum.units, "kinds, refs, specs and verdicts must not be renamed"
    assert scrum.units[0]["verdict"] == "kill"


def test_without_scrum_the_state_has_no_display_block(tmp_path, capsys):
    _to_compose(tmp_path, "s2")
    capsys.readouterr()
    assert run(["--root", str(tmp_path), "show", "--id", "s2"]) == 0
    state = _out(capsys)
    assert "display" not in state
    assert state["vocabulary"] is None


def test_scrum_on_a_later_op_is_saved_on_the_session(tmp_path, capsys):
    _to_compose(tmp_path, "s3")
    assert run(["--root", str(tmp_path), "--scrum", "show", "--id", "s3"]) == 0
    capsys.readouterr()
    assert run(["--root", str(tmp_path), "show", "--id", "s3"]) == 0
    assert _out(capsys)["display"]["step"] == "backlog refinement"


def test_scrum_guidelines_add_the_scrum_nodes(tmp_path, capsys):
    assert run(["--root", str(tmp_path), "guidelines"]) == 0
    plain = _out(capsys)["guidelines"]
    assert run(["--root", str(tmp_path), "--scrum", "guidelines"]) == 0
    scrum = _out(capsys)["guidelines"]

    scrum_nodes = {"planner.scrum.vocabulary", "planner.scrum.session-stages", "planner.scrum.identity-unchanged"}
    assert scrum_nodes <= set(scrum), "--scrum must hand the agent the planner.scrum.* guidelines"
    assert not scrum_nodes & set(plain), "without --scrum the working context stays the session protocol"
    assert set(plain) <= set(scrum), "--scrum adds to the protocol, it does not replace it"

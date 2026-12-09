# D-002 - the byte comparison is a committed golden, not only a round's evidence

**Task:** T-026. **Status:** proposed with the plan. **Date:** 2026-12-09.

## The question

A2 asks that `drawState` is byte-identical to the parent commit's "compared in the round rather than asserted". Is a
before/after comparison in the evidence note enough, or should the comparison also be a test?

## The decision

**Both.** The round compares the parent's output with the candidate's by script and `cmp`, and the parent's output is
committed as a fixture that a unit test recomputes. The fixture holds one SHA-256 and byte length per named state, not the
SVGs.

## Why

- The criterion is satisfied by the comparison in the round. The test is for the next task: T-024's string table and the
  colour pass both touch what the strip draws, and a hash per named state says which one moved a byte.
- Hashes keep the fixture small. The full SVGs are reproducible from the capture script at the parent commit, and a test
  that fails names the state, which is enough to rerun the script and diff.
- This is the shape T-028 used for `decide` (a golden captured on the parent, compared on the candidate) and it was the
  part of that review the reviewer found most useful.

## What it costs

One fixture file and one small test. When a later task changes the drawing on purpose, it regenerates the fixture and
says so, which is the right place to be asked.

## What would change my mind

If the states the tree draws grow faster than the hash list can be kept honest, the capture script would walk the demo's own
states instead of a named set. Today the set is nine viewport-by-tax cells plus a handful of named states.

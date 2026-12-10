# T-030 - Acceptance

- [ ] **A1. The forecast counts the men the muster will raise.** On a fixed fixture a test pins the AI's predicted men for
  a step against the men the engine's own muster tick raises in that step, and the prediction is the measured one rather
  than a second opinion about it.

- [ ] **A2. The AI sends its own muster point, and the engine refuses nothing.** A test pins the tile it chooses and an
  order stream the engine accepts, with the refusal count zero at seeds 5, 7 and 11 - not only at seed 7, which is the
  seed where the refusals showed up and so the seed a fix aimed at one case would pass. With the AI sending it, the
  match's own muster option is no longer what puts a point on the board in the AI's matches.

- [ ] **A3. The golden is updated in this task, with both figures stated.** T-028's decide golden changes here and nowhere
  else; the evidence states the decisions before and after, and says why the change is the point of the task rather than a
  regression to be hidden.

- [ ] **A4. The comparison with T-029's A6 is measured and set beside it.** Seed 7, forty steps, the treasury never
  negative, the men and the gold per step and per second stated with the box that produced them, next to T-029's 870 men
  and +5.425 / -1.45 a step, so the effect of knowing is visible rather than asserted.

- [ ] **A5. The change is confined.** The rate, the counter's unit, the cap and the spill are untouched, the density is
  still 24x18, and `MARCH_TICKS_PER_HEX` is unchanged.

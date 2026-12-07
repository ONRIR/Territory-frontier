# D-003 - The band is derived by diffing the engine's own owner map across a step

**Choice.** At each engine step the drawing layer compares the owner map before the step with the owner map after it.
The tiles that changed owner, and the owner they changed to, are the whole input to the band.

**Refused.** An interpolated ownership maintained by the renderer, or a stored "front" position the drawing advances
on its own. Either one is a second copy of the truth, and the moment the two disagree the picture knows something the
engine does not. Also refused: asking the engine for a separate change list, which would put a drawing concern in the
engine for no gain when the two states are already produced by the step.

**Consequence.** The band cannot run ahead of the engine, cannot lag behind it, and disappears entirely when nothing
changed, which is also when it costs nothing.

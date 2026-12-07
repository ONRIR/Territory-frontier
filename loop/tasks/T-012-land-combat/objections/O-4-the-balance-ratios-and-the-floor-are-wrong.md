# O-4 - The balance argument's ratio and floor are both wrong, and three other records state numbers their own tables refute

Status: OPEN
Raised by: reviewer
Round: 0
Target: plan
Severity: major

Reason: D-008's arithmetic on its own tables is right, I recomputed all three fights and they hold, but two
of its conclusions are not, and it is the record a later balance pass will read. Fight 3 is forty infantry
against six, a headcount ratio of 6.67, not "four to one" as D-008 and D-004 both state. And "25 is the
smallest floor at which a four-to-one horde still beats a supplied veteran line" is false: with the
attacker's B x T x E = 240 x 100 x 100 the floor only has to clear 54,144,000 / 2,400,000 = 22.56, so 23 is
the smallest integer floor at which the forty win and 22 loses. Separately, D-005 justifies its 1.5x
experience swing as "below ... supply's (9.4x)", which is 94/10, the swing under the floor D-008 rejects; at
the chosen floor of 25 supply swings at most 4x, and 3.8x in the fight D-008 works (94/25), which is what
the plan's own risk line already says. D-001 adds a fourth: "Each type spends a total of 12 to 24 across
attack and defence", followed by totals of 14, 24, 15, 7, 16, 13, 5 and 8, a range of 5 to 24.

Evidence: D-008 fight 3: "Attacker, 40 infantry: B = 240, S = 25, E = 100. P = 240 x 100 x 25 x 100 =
60,000,000" against "Defender, 6 infantry: P = 54,144,000". My recomputation with a script: 240 x 100 x 25 x
100 = 60,000,000 and 40/6 = 6.67; floor 22 gives 52,800,000 (the forty lose), floor 23 gives 55,200,000
(the forty win), so 23 is the minimum and 25 buys a 1.108x margin. D-004 repeats the wrong ratio: "25 is the
smallest floor at which a four-to-one horde still beats a supplied veteran line on plains". D-005: "below
terrain's worst swing (2.6x) and supply's (9.4x)"; 94/25 = 3.76 and 100/25 = 4.0, while 94/10 = 9.4 is the
swing at the floor D-008 argues against. D-001: the sentence above against its own table rows.

Proposed fix: correct the four sentences, not the tables, which are right. D-008 and D-004: "nearly seven to
one" (40 against 6) instead of "four to one", and "23 is the smallest floor at which the forty still win;
25 is chosen for its margin, 1.108x". D-005: "supply's (4x at the floor of 25, 3.8x in the worked fight)".
D-001: "a total of 5 to 24". The A3 test keeps D-008's three fights unchanged, since the numbers in them
are correct.

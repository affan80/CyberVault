# Goals, targets and milestones

## Goal
A long-term outcome with a title, description, optional start and target dates, priority, status and success criteria.

## Target
An actionable outcome that can optionally reference a goal. Targets can also be standalone. Categories are Skill, Knowledge, Practical, Time, Project, Certification, Career and Habit.

## Milestone
A concrete step belonging to exactly one target. Milestones can be planned, active, paused or completed.

## Progress rules
- A completed target reports 100%.
- Otherwise, target progress is the percentage of its milestones marked completed.
- A target with no milestones reports 0% until explicitly marked completed.
- Goal progress is the average progress of its linked targets. A goal without targets reports 0%.
- Study time and skill mastery are not inferred from goal or target progress.

## Relationship and deletion rules
- Deleting a goal does not delete its targets. The targets are converted to standalone targets in the same IndexedDB transaction.
- Deleting a target deletes its milestones in the same transaction.
- Deleting a milestone affects only that milestone.
- Creation and editing preserve the original `createdAt` timestamp and update `updatedAt`.

## Manual acceptance checks
1. Create a goal with a future target date and success criteria.
2. Create a target linked to that goal and a separate standalone target.
3. Add three milestones to the linked target and complete one; verify 33% progress.
4. Edit the goal and target; verify dates and original creation history remain.
5. Delete the goal; verify its target remains and becomes standalone.
6. Delete the standalone target; verify its milestones are removed.
7. Try a target date earlier than the goal start date; verify validation prevents saving.
8. Reload the page and verify all records persist.

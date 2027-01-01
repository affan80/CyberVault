# Skill profiles and assessments

Each skill records a baseline for knowledge, practical ability and confidence as three independent 1–5 dimensions. No overall skill score is calculated.

Assessment types:
- Self-assessment: captures all three dimensions independently.
- Knowledge quiz: stores score, maximum score and weak topics for revision.
- Practical demonstration: stores demonstrated level, independence, task, environment and optional HTTP(S) evidence URL.

The latest self-assessment, latest knowledge quiz and latest practical demonstration are shown separately. All assessment records remain in chronological history.

Deleting a skill removes its assessment history and unlinks it from any target skill references in one IndexedDB transaction.

## Manual acceptance checks
1. Create a skill with three different baseline values.
2. Record a self-assessment and confirm all three values remain separate.
3. Record a knowledge quiz result; confirm score percentage and weak topics.
4. Record a practical demonstration; confirm independence and evidence link.
5. Reload and verify baseline and assessment history persist.
6. Delete an assessment and then delete the skill; confirm related history is removed.

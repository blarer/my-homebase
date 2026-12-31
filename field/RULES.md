# Rules

What the field must and must not do. The owner approved these rules, with every number, on
2026-12-31. The tests check them, so nothing here changes without the owner's yes.

1. Same seed, size and inputs give the same picture.
2. Number of points never changes after start. Maximum 4,000.
3. Every point stays inside the page, plus a 32 px margin. A point that drifts out comes back in at a vein's start.
4. Every position and brightness is a real number, never NaN or infinite. Brightness stays 0 to 1.
5. One step moves time at most 33 ms, so returning to a hidden tab causes no jump.
6. Pointer pushes only points within 160 px. No point moves faster than 600 px per second.
7. After pointer leaves, points are back in the normal current within 2 seconds.
8. No memory is allocated after start.
9. Zero size, zero points or a pointer outside the page never crashes it.

# Remaining SSC Notes Problems

This file records follow-up concerns only. The items below were not changed as part of the SSC notes implementation.

1. **`SCHOOL` is still accepted by the backend.** The frontend no longer offers it, but auth validation, stored profile schema, and profile updates still allow `SCHOOL`. Existing school-level users may also be left with a level the frontend no longer supports. References: `src/modules/auth/auth.validator.js`, `src/models/user.model.js`, `src/modules/user/user.service.js`.

2. **SSC Academy question-code mappings need verification against the question database.** The `SSC-###` values in `frontend/data/sscNotesSubjects.json` are based on exam subject codes, but matching question records were not available in the repository to confirm them. An incorrect mapping can make practice requests return no questions.

3. **Some SSC subject cards use generic artwork.** `SubjectArtwork` has no subject-specific icon/color mapping for several SSC codes, including AGR, BGS, BIO, CVC, ECO, ENT, FIN, HIM, HND, HOM, and SCI. Those cards fall back to the generic book icon and default styling.

4. **Note content accuracy and syllabus edition were not verified.** Catalog generation checks that chapter headings exist and that catalog paths point to files; it does not validate the educational content against an official SSC syllabus or identify the syllabus edition. No specific factual error was established during this change.

## Validation performed

- Frontend production build passed.
- Generated catalog contains 20 SSC paper entries and 319 chapters.
- Every generated SSC chapter path points to an existing Markdown file.

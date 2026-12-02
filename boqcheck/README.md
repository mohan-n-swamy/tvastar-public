# boqcheck: BOQ quantities against GFC drawings (slice 1, quantity half)

Reads a GFC drawing PDF and a BOQ `.xls`, matches lines by rules, compares quantities, and writes a workbook.
Spec: `specs/003-boq-gfc-check/spec.md`.

## Inputs

Private, gitignored, read-only, in `raw/boqcheck-inputs/`:
`harborview-gfc.pdf`, `Oakridge-gfc.pdf`, `supermart-gfc.pdf`, `harborview-boq.xls`, `baseline-boq.xls` (not used yet).
Nothing from `raw/` goes into git.

## Run

Dependencies come from `uv`; there is no requirements file.

    uv run -q --with pdfplumber --with xlrd --with openpyxl python -m boqcheck \
        raw/boqcheck-inputs/harborview-gfc.pdf raw/boqcheck-inputs/harborview-boq.xls --out raw/out/check.xlsx

Tabs: Summary, Line comparison, Flags, Not on GFC, GFC not in BOQ. The Summary says `matcher: rules-only`.

## Test

    BOQCHECK_REQUIRE_RAW=1 uv run -q --with pdfplumber --with xlrd --with openpyxl --with pytest \
        python -m pytest boqcheck/tests -q

With `BOQCHECK_REQUIRE_RAW=1` a missing input is a failure. Without it, those tests skip and say so.
`-k must_match`, `-k area`, `-k skirting`, `-k not_found`, `-k wattage`, `-k other_sites`, `-k contact` pick the groups.
`tests/gold_harborview.json` holds BOQ codes, generic item words and quantities only.

## Rules the code keeps

- A quantity is used only if it is written on the sheet. Otherwise it is `not-found`; nothing is measured or guessed.
- Skirting: the +5% length is compared as is. No second 5%.
- Area comes from the GFC title block only. A Rate/Sft divisor that differs from it is flagged.
- Title-block contact text is dropped at extraction.

## Not built yet

- The rate half: baseline tags, area scaling, omitted-line and copied-tab flags, resubmission draft. The rate columns in the workbook are empty.
- The language-model matcher. Blocked: no API key.
- Known limit of the rules matcher: lines it cannot tie to a legend row by unit and distinctive words stay in "Not on GFC". A BOQ line that shares only generic words with a legend row can be missed; a weak match is accepted only for a leftover pair that is each other's best.

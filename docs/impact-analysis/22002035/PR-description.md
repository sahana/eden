# CR 8: Block registering a person into a full shelter (configurable)

**Impact analysis – Software Maintenance & Evolution Assignment**
**Student:** Siti Hajar · **Matric no.:** 22002035 · **Branch:** `assignment_SitiHajar`
**Baseline analysed:** `master` at commit `ec054e39b` (all line numbers refer to this commit)

---

## A1. Describe and classify the CR

**CR:** When a person is registered into a shelter or housing unit that is already at or over capacity, Eden currently only shows *"Warning: this shelter/housing unit is full"* (`cr_warn_if_full()`, `modules/s3db/cr.py:2701`, called after saving at `cr.py:2101`) and saves the registration anyway. The system should instead **reject the registration with a validation error** when a new deployment setting `settings.cr.shelter_registration_block_if_full` is enabled. When the setting is off, the current warn-only behaviour stays. *(Self-written CR; no issue link.)*

![Shelter capacity 1, population 2](<!-- drag a1-shelter-capacity.jpeg here -->)
![Current behaviour: second person registered into a full shelter](<!-- drag a1-current-warning.png here -->)
*Current behaviour (before the change), reproduced on the running system: "Test Shelter A" has a capacity of **1**. After "Admin User" was registered the shelter was full, but registering a second person, "Normal User", was still accepted. Eden shows **"Warning: this shelter is full"** together with **"Registration added"**, and the list now holds **2 people in a 1-person shelter**. The Basic Details tab confirms **Current Population 2, Capacity 1, Available Capacity 0**. Available capacity stays at 0 rather than −1 because `update_available_capacity()` clamps it with `max(capacity - population, 0)` (cr.py:2482), so the stored value cannot show that a shelter is overbooked. After the CR, with the setting enabled, the second registration would be rejected with a validation error.*

**Classification: Perfective.** 
The current behaviour isn't a fault: the warn-only rule was a deliberate design decision (commit `93246edf0`, 2016: *"CR: Fix+optimise housing unit census, abolish upper capacity limits"*). The CR adds a new, optional business rule that users want (enforcing shelter capacity), so it enhances functionality rather than correcting a defect (corrective), reacting to a changed environment (adaptive) or preventing future problems (preventive). Users will notice the difference: a registration that used to save now shows an error on the form.

---

## A2. Position impact analysis in the maintenance process

Under **ISO/IEC 14764**, impact analysis takes place in the **Problem and Modification Analysis** activity. In IEEE 1219 terms that is the **Analysis** phase, which comes after *Problem identification/classification* and before *Design*.

- **Input:** the validated modification request (this CR, classified as perfective), the current source code and configuration of Eden (`modules/s3db/cr.py`, `modules/s3cfg.py`, the templates), the version history, and whatever documentation exists.
- **What this phase produces for CR 8:** the set of components to modify (SIS) and the components to retest (CIS), a size and effort estimate, and a risk rating (B5).
- **Decision it supports:** whether the CR should be **approved, deferred or rejected**, and how it should be implemented. For CR 8 the analysis shows the change is small in code but cuts across every path that saves a registration (forms, case form, assign method, CSV import). So the decision is to approve it **as an opt-in setting (default off)**, with retesting focused on the MRCMS template and imports.

---

## A3. Define the impact sets

| Set | Definition (in my own words) | What it contains for CR 8 |
|-----|------------------------------|------------------------|
| **SIS** (Starting Impact Set) | The components I expect/assume to change directly, identified before any dependency analysis. | `shelter_registration_onvalidation`, the `configure()` block that registers it, `cr_warn_if_full`, the new getter in `s3cfg.py`, and the settings documentation in `default/config.py` (S1–S5). |
| **CIS** (Candidate Impact Set) | The SIS plus everything that *might* be affected through call, data, configuration or co-change dependencies after doing certain impact analysis approach. | S1–S5 plus C1–C20 in the B3 table: onaccept callbacks, the CRUD/form/import engines that call onvalidation, the capacity calculators, and the MRCMS case form, assign method and import files. |
| **AIS** (Actual Impact Set) | The components that actually have to be changed or are really affected once the change is implemented. | Not known yet (open CR). Expected: S1–S5 and the translation files (C11). |
| **FPIS** (False Positive Impact Set) | Components in the CIS that turn out *not* to be affected (CIS − AIS). | Read-only users of registrations (C19: `dvr.py:9708`, `checkpoint.py:928`), templates that switch registration off (C20: GIMS, DRKCM, SAFIRE), the bulk checkout (C18). |
| **DIS** (Discovered Impact Set) | Components that turn out to be affected but are missed in the CIS (AIS − CIS). | Candidates: MRCMS Demo prepopulation (`tasks.cfg` → `cases.csv`), raw database writes such as `cr.py:957` that skip validation, and other `languages/*.py` files (see B4). |

---

## A4. Traceability versus dependency analysis

- **Traceability analysis** follows links *between different artefacts*: requirement → design → code → test. It answers "which code implements this requirement?" and needs documentation with trace links.
- **Dependency analysis** follows links *inside the code*: one function calling another (call), one component reading data another writes (data), or settings that control behaviour (configuration). It answers "if I change this function, what else is affected?".

**I mainly rely on dependency analysis.** Eden has no requirements specification, no design documents and no test cases for the shelter (CR) module. The only documentation is the Sphinx developer guide in `docs/source/`, and a search for `shelter` or `cr_` there finds **0 matches**. So there are no trace links to follow. The code itself (Python call, data and configuration dependencies) and the git history are the only reliable sources. I used a small amount of traceability: I traced from the user interface (*Register Person* form) to the controller and model that handle it (B1).

---

## B1. Identify the SIS

| ID | Component | File path : line | Why it changes | How I found it |
|----|-----------|------------------|----------------|----------------|
| S1 | `CRShelterRegistrationModel.shelter_registration_onvalidation()` | `modules/s3db/cr.py:1875` | The new capacity check goes here. If the target shelter or unit is full (and the setting is on), it sets `form.errors` so the record is not saved. Today it only checks unit/shelter match and "shelter closed" (`cr.py:1930-1965`). | Traced the UI: **Shelters → Register Person** → `controllers/cr.py: shelter_registration()` (line 108) → `crud_controller()` → model `cr_shelter_registration` → its `configure(onvalidation=…)`. |
| S2 | `CRShelterRegistrationModel.model()`, the `configure()` block | `modules/s3db/cr.py:1818-1827` | `onvalidation` is currently registered **only** `if housing_unit:` (`settings.get_cr_shelter_units()`, line 1775). Without changing this, the new check would never run in deployments without housing units. | Found while reading where S1 is attached to the table. |
| S3 | `cr_warn_if_full()` | `modules/s3db/cr.py:2701` | Contains the "is full" logic (reads `available_capacity`). It will be split into a reusable check `cr_is_full()` used by S1, and the warning stays when the setting is off. | Keyword search for "full" / "warning" in `cr.py`, confirmed with `git grep cr_warn_if_full`. |
| S4 | `S3Config.get_cr_shelter_registration_block_if_full()` (new) | `modules/s3cfg.py` (Shelters section, 3180-3260) | The CR requires the rule to be configurable. Every `cr` setting has a getter here reading `self.cr.get(...)`. | Searched `def get_cr_` in `s3cfg.py` and followed the existing pattern. |
| S5 | Shelters settings block | `modules/templates/default/config.py:631-642` | Project convention: every setting is documented here as a commented example so admins can find it. | `git grep "settings.cr."` across templates. |

**Database tables:** no schema change. S1 *reads* `cr_shelter.available_capacity` and `cr_shelter_unit.available_capacity` (and `capacity`, `blocked_capacity`, `population`) and `cr_shelter_registration`.

---

## B2. Dependency analysis with tools

I used **three techniques**: (1) static analysis with the VS Code/Pylance call hierarchy, supported by `git grep`; (2) data-dependency analysis of the capacity columns and settings; (3) version history (co-change and `git log -L`). I also used an AI coding assistant (Claude Code) as an extra aid, never as the only tool. Its suggestions are marked **AI** in the CIS table, and I checked each one against the code.

### Technique 1 – Static analysis: VS Code Call Hierarchy / Find All References

![Call hierarchy of cr_warn_if_full](<!-- drag b2-callhierarchy-warn_if_full.png here -->)
![Find All References of shelter_registration_onvalidation](<!-- drag b2-refs-onvalidation.png here -->)

- **Call Hierarchy on `cr_warn_if_full`** (cr.py:2701) shows exactly two incoming calls: `shelter_registration_onaccept` (cr.py:2101) and `shelter_allocation_onaccept` (cr.py:2195). These are CIS items C1 and C2.
- **Find All References on `shelter_registration_onvalidation`** shows only one reference, `configure(onvalidation = self.shelter_registration_onvalidation)` at cr.py:1826. The tool finds **no callers**, because Eden calls the function *indirectly* through the table configuration. To find who reads that configuration I used `git grep`:

```powershell
git --no-pager grep -n -e cr_warn_if_full -e shelter_registration_onvalidation
git --no-pager grep -n -e 'onvalidation = get_config' -e 'callback(onvalidation' -e 'callback(subonvalidation' -- modules/core/ui/forms.py modules/core/methods/crud.py modules/core/resource/importer.py
```
![git grep onvalidation callers](<!-- drag b2-grep-callers.png here -->)

This shows three framework components that load the table's `onvalidation` (`onvalidation = get_config(...)`) and call it (`callback(onvalidation, ...)`): `BasicCRUD.create()/update()` (crud.py:237, 886), `CustomForm.validate()` (forms.py:1162-1229, which also validates *subtables*), and `ImportItem` (importer.py:1700-1718, CSV/XML import). These are CIS items C3–C5.

### Technique 2 – Data dependency (capacity columns and configuration)

```powershell
git --no-pager grep -n -w available_capacity -- '*.py'
git --no-pager grep -n -e 'settings\.cr\.shelter_units' -e 'settings\.cr\.shelter_blocked_capacity' -e 'settings\.cr\.shelter_registration ' -e 'get_cr_shelter_units()' -- '*.py'
```
![grep available_capacity](<!-- drag b2-grep-available_capacity.png here -->)
![grep settings](<!-- drag b2-grep-settings.png here -->)

- `available_capacity` appears on 31 lines. The only **writers** are `Shelter.update_available_capacity()` (cr.py:2442-2503) and `HousingUnit.update_population()` (cr.py:2524-2591). They run *after* a registration is saved, called from `shelter_registration_onaccept`. Every other hit is a **reader**: `cr_warn_if_full` (cr.py:2724), `shelter_unit_status` (cr.py:1019) and list/filter/report columns in the MRCMS and GIMS templates.
- **Configuration:** `get_cr_shelter_units()` decides whether S1 runs at all (cr.py:1775). MRCMS sets `shelter_units = True` and `shelter_blocked_capacity = True` (`MRCMS/config.py:240-241`). DRKCM, GIMS and SAFIRE set `shelter_registration = False`, so registrations don't exist in those templates.
- **Finding:** because `available_capacity` is recalculated only *after* saving, the new check in S1 can't just test `available_capacity <= 0`. That would wrongly block editing a person who is already counted in that shelter, and checking a person out (status 3). The value is also clamped at 0 (cr.py:2482: `max(capacity - population, 0)`), so it hides overbooking: my A1 test shelter shows population 2, capacity 1, available capacity 0. S1 should compare the registration count with `capacity − blocked_capacity` directly.

### Technique 3 – Version history (co-change and line history)

```powershell
# Files changed together with cr.py in small, focused commits (≤ 6 files, ignoring VERSION)
$c = git log --format=%H -- modules/s3db/cr.py
$files = foreach ($h in $c) { $f = git show --name-only --format= $h | Where-Object { $_ -and $_ -ne 'VERSION' }; if ($f.Count -le 6) { $f } }
$files | Where-Object { $_ -ne 'modules/s3db/cr.py' } | Group-Object | Sort-Object Count -Descending | Select-Object -First 15 Count,Name

git log '-L1875,1966:modules/s3db/cr.py' --format='COMMIT %h %ad %s' --date=short | Select-String '^COMMIT'
git log '-L2701,2745:modules/s3db/cr.py' --format='COMMIT %h %ad %s' --date=short | Select-String '^COMMIT'
```
![git co-change](<!-- drag b2-git-cochange.png here -->)
![git log -L](<!-- drag b2-git-log-L.png here -->)

169 commits touch `cr.py`. Most are large, project-wide commits, so I only counted commits with at most 6 files:

| File changed together with cr.py | Times |
|---|---|
| languages/de.py | 14 |
| modules/templates/DRK/config.py | 13 |
| modules/s3cfg.py | 7 |
| controllers/cr.py | 4 |
| modules/templates/default/config.py | 2 |

This confirms S4 (`s3cfg.py`) and S5 (`default/config.py`) as files that normally change together with the CR model. It also shows that **translation files** usually change too (C11). `git log -L` shows that `cr_warn_if_full` got its warn-only behaviour in `93246edf0` (2016), and the onvalidation was last reworked in `70f747e9c` (2023, MRCMS multi-tenancy).

### AI assistant (supporting tool)

Prompts I used in Claude Code (VS Code):
1. *"why can't vscode find who calls the shelter registration validation? what actually runs it?"*
2. *"if this validation starts blocking full shelters, what other parts of the system would be affected?"*

The assistant suggested the framework callers C3, C4, C5 and the level-2 items C12 and C15. I verified each one by opening the cited lines. One suggestion was wrong at first: it said inline subforms do *not* run onvalidation. Reading `CustomForm.validate()` (forms.py:1192-1229) proved the opposite, and the CIS uses the corrected result.

---

## B3. Candidate Impact Set with ripple levels

Level 0 = SIS · Level 1 = depends directly on the SIS · Level 2 = depends on a level-1 item. The ones marked **AI** = first suggested by the AI assistant, then verified by me.

| ID | Component (file : line) | Dependency type | Ripple level | How found | Action |
|----|-------------------------|-----------------|--------------|-----------|--------|
| S1–S5 | See B1 | — | 0 | UI tracing, keyword search | **Modify** |
| C1 | `shelter_registration_onaccept` – cr.py:1969 (calls S3 at :2101) | Call | 1 | Call Hierarchy | Retest (no double message; warning still shown when setting off) |
| C2 | `shelter_allocation_onaccept` – cr.py:2175 (calls S3 at :2195) | Call | 1 | Call Hierarchy | Retest (allocation warning unchanged) |
| C3 | `BasicCRUD.create()` / `update()` – modules/core/methods/crud.py:197, 864 (loads onvalidation at :237, :886) | Call (callback) | 1 | git grep `onvalidation` **(AI)** | Retest – standard Register Person form |
| C4 | `CustomForm.validate()` – modules/core/ui/forms.py:1162-1229 | Call (callback, subtables) | 1 | git grep + code reading **(AI)** | Retest |
| C5 | `ImportItem` onvalidation – modules/core/resource/importer.py:1700-1718 | Call (callback) | 1 | git grep **(AI)** | Retest – **behaviour change**: imports were never warned (the warning is HTML-only, cr.py:2711) but will now be rejected |
| C6 | `Shelter.update_population()` / `update_available_capacity()` – cr.py:2347, 2442 | Data (writes `cr_shelter.available_capacity`) | 1 | grep `available_capacity` | Retest |
| C7 | `HousingUnit.update_population()` – cr.py:2524 | Data (writes `cr_shelter_unit.available_capacity`) | 1 | grep `available_capacity` | Retest |
| C8 | `cr_AssignUnit.apply_method()` – cr.py:2753 (uses `self.create/update`; set at cr.py:1830) | Call | 1 | Code reading | Retest |
| C9 | `controllers/cr.py`: `shelter_registration()` :108 and `shelter()` registration tab :204 | Call (UI entry → CRUD) | 1 | UI tracing + co-change (4×) | Retest |
| C10 | Settings `cr.shelter_units`, `cr.shelter_blocked_capacity` – s3cfg.py:3182-3196 | Configuration | 1 | grep settings / Find References | Retest with setting combinations |
| C11 | `languages/*.py` (de, it, pl, sq, th already translate the full-shelter warning) | Co-change | 1 | git co-change (de.py 14×) + grep of the warning text | **Modify** (add new error string) |
| C12 | MRCMS case form – `configure_case_form()` adds `shelter_registration.*` subtable fields to `CustomForm`, templates/MRCMS/customise/pr.py:375-553 | Call (via C4) | 2 | Followed C4 to its users **(AI)** | Retest |
| C13 | MRCMS `cr_shelter_registration_controller` "assign" – templates/MRCMS/customise/cr.py:799-834 | Call (via C8) | 2 | grep (comment at :828 mentions onvalidation) | Retest |
| C14 | MRCMS custom onaccept `cr_shelter_registration_onaccept` – templates/MRCMS/customise/cr.py:751, added at :793 | Call (runs only after C3 accepts) | 2 | grep in templates | Retest (must not run when save is blocked) |
| C15 | Import stylesheets – static/formats/s3csv/cr/shelter_registration.xsl, static/formats/s3csv/dvr/person.xsl | Data (via C5) | 2 | grep `cr_shelter_registration` **(AI)** | Retest an import into a full shelter |
| C16 | `shelter_unit_onaccept` – cr.py:923 and `Shelter.update_capacity()` – cr.py:2305 | Data (change capacity → C6/C7) | 2 | Read callers of C6/C7 | Retest |
| C17 | `shelter_unit_status()` – cr.py:996-1043 (map colour; reads `available_capacity`) | Data (read) | 2 | grep `available_capacity` | Retest only – likely FP |
| C18 | MRCMS bulk checkout – templates/MRCMS/bulk.py:364-387 (`update_record` + `s3db.onaccept` → C1) | Call (via C1) | 2 | grep `cr_shelter_registration` | Retest only – likely FP |
| C19 | `dvr.py:9708` (check-in warning), `core/methods/checkpoint.py:928` (resident check) | Data (read only) | 1 | grep `cr_shelter_registration` | Likely FP |
| C20 | GIMS / DRKCM / SAFIRE templates | Configuration | 1 | grep `settings.cr.` | FP (`shelter_registration = False`) |

### Ripple-effect graph

![Ripple graph from SIS outward](<!-- drag b3-ripple-graph.png here -->)

*Figure: ripple effect of CR 8 from the SIS (level 0) outward. Solid arrows = call/callback, dashed = data, dotted labels = configuration/co-change. An arrow X → Y means "a change in X can affect Y". Grey nodes are likely false positives.*


---

## B4. Check the estimate

### Hand trace: SIS → level 1 → level 2 (S1 → C4 → C12)

1. **Level 2, C12 – MRCMS case form.** `configure_case_form()` (`modules/templates/MRCMS/customise/pr.py:375`) sets `reg_shelter = "shelter_registration.shelter_id"` and `reg_unit_id = "shelter_registration.shelter_unit_id"` (lines 420-422). It puts them into `crud_form = CustomForm(...)` (lines 451/544, fields at 497-498 and 552-553). So when a case worker edits a client, the shelter registration is saved through a **subtable** of the person form.
2. **Level 1, C4 – `CustomForm.validate()`** (`modules/core/ui/forms.py:1162`). After validating the main table, it loops over `self.subtables` (line 1192). For the `shelter_registration` alias it reads `get_config("cr_shelter_registration", "create_onvalidation" / "onvalidation")` (lines 1208-1216) and calls it with `callback(subonvalidation, subform, ...)` (line 1221). Errors are copied back into the main form as `sub_shelter_registration_<field>` (lines 1227-1229).
3. **Level 0, S1 – `shelter_registration_onvalidation`** is the function registered under that config key by `configure(..., onvalidation=...)` (`cr.py:1826`).

**Conclusion:** the new capacity check will also block saving the **whole client record** in MRCMS when the chosen unit is full, and the error appears on the case form, not on a registration form. The impact propagates two levels away from the SIS, and C12 must be retested.

### Likely false positive

**C19 – `modules/s3db/dvr.py:9708`** (and `core/methods/checkpoint.py:928`). The grep for `cr_shelter_registration` puts it in the CIS, but it only *reads* `registration_status` to show a check-in warning. It never saves a registration, so it never reaches the new validation. **C20** (GIMS, DRKCM, SAFIRE) is also a false positive, because those templates set `settings.cr.shelter_registration = False`.

### Possible missing item (DIS)

- **Template prepopulation data:** `modules/templates/MRCMS/Demo/tasks.cfg:37` (and `MRCMS/DRK|JUH|RLP/Demo/tasks.cfg`) imports `cases.csv` with `Shelter` and `Unit` columns through `shelter_registration.xsl`. That goes through C5 → S1, so if the setting is enabled and the demo units are over capacity, **the demo database setup would fail**. My call and data analysis didn't find this, because the link lives in a `.cfg` configuration file, not in Python code.
- **Raw database writes that skip validation:** `shelter_unit_onaccept` moves registrations with `db(query).update(shelter_unit_id=None)` (cr.py:957), and the bulk checkout uses `update_record` (bulk.py:384). Any similar raw write could put people into a full unit without the rule being enforced.
- **Other translation files** besides de.py (`languages/*.py`), which need the new error message.

---

## B5. Effort, risk and tool reflection

### Size of the change

| | Count | Items |
|---|---|---|
| Components to **modify** | **6** (in 4 files + translations) | S1, S2, S3 (`cr.py`), S4 (`s3cfg.py`), S5 (`default/config.py`), C11 (`languages/*.py`) |
| Components to **retest** | **15** | C1–C10, C12–C16 |
| Likely false positives (smoke test only) | 4 | C17–C20 |

Estimated effort: about **1–2 days**: about half a day to code S1–S5 (including the "already counted" and check-out exceptions) and 1 day to retest the Register Person form, assign method, MRCMS case form, CSV import and the setting combinations.

### Risk: **Medium**

The code change itself is small and opt-in (default off). But the validation runs on **every path that saves a registration**: the standard form, the assign method, the MRCMS case form (where it can block saving a whole client record) and CSV/XML imports (which were never capacity-checked before). On top of that, `available_capacity` is only recalculated *after* saving, so a wrong check could block legitimate edits or check-outs. MRCMS is the template used in production by shelter operators, so a wrong block would stop staff from registering people in an emergency.

### Tool reflection

| Tool | Strength | Limitation |
|------|----------|------------|
| VS Code Pylance Call Hierarchy / Find All References | Exact and fast for direct Python calls, with no false matches. It found the two callers of `cr_warn_if_full` immediately. | Can't follow Eden's indirect callbacks registered with `configure(onvalidation=…)`. It reported *no* callers for S1, even though three framework components call it. |
| `git grep` (data and configuration dependency) | Finds every text use, including indirect callbacks, settings and non-Python files (XSL, CSV, cfg), and it's quick on a large codebase. | Purely textual, so it's noisy: 31 hits for `available_capacity`, most of them display-only. Each hit had to be read by hand to tell reads from writes. |
| git log co-change / `git log -L` | Shows hidden, non-code coupling (translations, settings, docs) and the history behind the warn-only design. | Large project-wide commits add noise (169 commits, many with VERSION bumps), so I had to filter. It only shows what changed *together*, not *why*. |
| AI assistant (Claude Code) | Quickly connected the model to framework code (CRUD, forms, importer) that I wouldn't have searched first. | Made one wrong claim (that subforms skip onvalidation), so every suggestion had to be checked against the code. It can't be used as the only evidence. |

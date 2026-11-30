# CR1: Link each water gauge to the river it measures

**Student:** Azfarul Iman (22001837) · **Branch:** `assignment_AzfarulIman` · **Analysed commit:** `b66b81f52` (fork `kimimhdzr/eden`, `master`)

All file paths and line numbers in this report refer to commit `b66b81f52`. Items marked **(AI)** were first suggested by an AI assistant and then checked against the code (see B2).

---

## A1. Describe and classify the CR

**Change request:** When a user creates or edits a water gauge, they can choose the river the gauge measures. Each river's page shows a **Gauges** tab listing every gauge on that river, and the gauge CSV import accepts a `River` column.

**Source:** self-written, based on the unfinished work in the code. The developers left an `@ToDo` (`modules/s3db/water.py:215`: *"Link together ones on same river with upstream/downstream relationships"*) and a commented-out `river_id` field (`water.py:200-210`). There is no upstream issue.

**Classification: perfective** (ISO/IEC 14764). The Water module works as designed, so this doesn't fix a fault (not corrective). Nothing in its environment has changed (not adaptive), and it doesn't prevent a future failure (not preventive). It adds a new capability users need: seeing which gauges measure a river, which helps responders judge a river's flood risk from all of its gauges together.

## A2. Position impact analysis in the maintenance process

Under **ISO/IEC 14764**, impact analysis happens in the **Problem and Modification Analysis** activity (the **Analysis** phase in IEEE 1219), after the request is identified and classified and before it is designed and implemented.

- **Input:** the classified modification request (CR1, perfective), the current system (source code at `b66b81f52` and the `water_gauge` database schema), and its supporting artefacts (the ERD recovered in Show Progress 2 and the Git history).
- **Decision it supports:** whether CR1 should be **approved and scheduled**, and how. The analysis estimates which components will change, how far the effect spreads and how risky it is. For CR1, that decides whether it fits into one implementation sprint of our group project, which tests must be rerun, and whether it can be done independently of the group's Water clean-up issue (#8), which touches the same files.

## A3. Define the impact sets

| Set | Definition (in my own words) | What it contains for CR1 |
|---|---|---|
| **SIS**, Starting Impact Set | The components I expect to change directly, identified from the CR before any dependency tracing | The `river_id` field, the `water_gauge` table definition, the river-to-gauge component link, the `water_gauge` database table, the `river()` controller, and the gauge CSV import files (S1–S7 in B1) |
| **CIS**, Candidate Impact Set | The SIS plus everything that may be affected through dependencies (calls, data, configuration, co-change), found by analysis | The SIS plus the `gauge()` controller, the Water menu, the DIRECT template that enables the module, Eden's model loader, the gauge map popup and the import pipeline (B3) |
| **AIS**, Actual Impact Set | The components that really change once the CR is implemented | The files in the eventual pull request's diff, expected to be mostly `water.py`, `controllers/water.py` and the two import files, plus the new database column |
| **FPIS**, False Positive Impact Set | Components in the CIS that turn out **not** to need changing: the overestimate | e.g. the model files that `git log` reports as co-changing with `water.py` (`security.py`, `org.py`), which only changed in project-wide refactors |
| **DIS**, Discovered Impact Set | Components that do change but were **not** in the CIS: the underestimate | e.g. translation entries for the new "River" and "Gauges" labels in `languages/*.py`, or a prepopulated CSV in a template |

## A4. Traceability versus dependency analysis

- **Traceability analysis** follows links **between different kinds of artefacts**: from a requirement to its design, then to the code and tests that implement it. It needs those artefacts, and the links between them, to exist.
- **Dependency analysis** follows relationships **within the source code itself**: which functions call each other, which code reads or writes a field, which files import or configure a module.

**I mainly rely on dependency analysis.** Eden has no requirements or design documents for the Water module. The developer handbook (`docs/source/`) has **no page for the Water module at all**, and many of the core model pages it does have just say *"to be written"* (for example `docs/source/reference/models/core/gis.rst`, the GIS model the Water module depends on). With nothing to trace from, the source code, the database schema and the Git history are the only reliable sources.

---

## B1. Identify the SIS

| # | Item | Location | Expected change | How I found it |
|---|---|---|---|---|
| S1 | `river_id` field template in `WaterModel.model()` | `modules/s3db/water.py:200-210` | Restore the commented-out field template (a reference to `water_river`) | **Reading the code:** the `@ToDo` at `water.py:215`, then a keyword search for `river` led to the disabled field just above it |
| S2 | `water_gauge` table definition | `modules/s3db/water.py:223-252` | Add a `river_id()` field | The same `@ToDo` sits directly above this table |
| S3 | River-to-gauge component link **(AI)** | `WaterModel.model()` in `water.py` (new `self.add_components` call after the `water_river` table) | Declare gauges as a component (child) of rivers, so a river's page can list its gauges | **Reading the CR:** "see all gauges on a river" needs a parent-child link. Verified against the same pattern at `modules/s3db/cr.py:849` (`self.add_components(tablename, cr_shelter_inspection = "shelter_unit_id")`). The pattern appears 148 times in `modules/s3db/`, and `water.py` has none yet. |
| S4 | `water_gauge` database table | SQLite `storage.db` | New `river_id` column (foreign key to `water_river.id`), added by web2py's automatic migration | **Data reverse engineering:** the schema has no `river_id` column (Figure B1-2) |
| S5 | `river()` controller | `controllers/water.py:63` | Add a record header with tabs (Details, Gauges) | **Tracing from the user interface:** the menu item "Rivers" (`modules/core/ui/menus.py:1605`, `f="river"`) leads to `river()`. The river page currently has no tabs (Figure B1-3). |
| S6 | Gauge CSV import stylesheet | `static/formats/s3csv/water/gauge.xsl` | Map a new `River` column to `river_id` | **Tracing from the user interface:** the menu item "Gauges → Import" (`menus.py:1603`), then a keyword search for `water_gauge` found this stylesheet |
| S7 | Gauge CSV import template | `static/formats/s3csv/water/gauge.csv` | Add `River` to the header row | Sits next to S6, and is the template users download from the Import page |

**Summary:** 4 source files and 1 database table.

![Figure B1-1: commented-out river_id and the @ToDo](https://github.com/kimimhdzr/eden/blob/assignment_AzfarulIman/docs/impact-analysis/22001837/b1-todo.png?raw=true)

*Figure B1-1: `water.py:198-224`. The `river_id` field was written and then commented out, and the `@ToDo` asks for gauges on the same river to be linked.*

![Figure B1-2: water_gauge schema without river_id](https://github.com/kimimhdzr/eden/blob/assignment_AzfarulIman/docs/impact-analysis/22001837/b1-schema.jpg?raw=true)

*Figure B1-2: the `water_gauge` table recovered from the SQLite database. There is no `river_id` column.*

![Figure B1-3: river page with no Gauges tab](https://github.com/kimimhdzr/eden/blob/assignment_AzfarulIman/docs/impact-analysis/22001837/b1-ui-before.jpg?raw=true)

*Figure B1-3: the river "Sungai Klang" in the running system. The page shows only the river's own fields and has no Gauges tab.*

![Figure B1-4: add_components pattern in cr.py](https://github.com/kimimhdzr/eden/blob/assignment_AzfarulIman/docs/impact-analysis/22001837/b1-add-components.jpg?raw=true)

*Figure B1-4: verifying S3. `cr.py:849` links shelter units to their inspections with `self.add_components(tablename, cr_shelter_inspection = "shelter_unit_id")`, the same pattern CR1 needs for rivers and gauges.*

---

## B2. Dependency analysis with tools

I used three techniques: two static ones and one based on version history.

### Tool 1: VS Code "Find All References" (static, symbol and call dependency)

I ran **Find All References** on `river()` in `controllers/water.py` and on the class `WaterModel` (`modules/s3db/water.py:72`).

![Figure B2-1: Find All References on river()](https://github.com/kimimhdzr/eden/blob/assignment_AzfarulIman/docs/impact-analysis/22001837/b2-tool1-river.jpg?raw=true)

*Figure B2-1: "1 result in 1 file". The only result is the definition of `river()` itself, so no code calls it by name.*

![Figure B2-2: Find All References on WaterModel](https://github.com/kimimhdzr/eden/blob/assignment_AzfarulIman/docs/impact-analysis/22001837/b2-tool1-watermodel.jpg?raw=true)

*Figure B2-2: "2 results in 1 file". `WaterModel` appears only in its own definition and in the module's `__all__` list. No other file refers to it by name.*

**What it shows:** almost nothing depends on the SIS **by name**. `river()` has no callers, and `WaterModel` is referenced only in its own `__all__` list (`water.py:28`). This is not because nothing depends on them. Eden connects these parts **at run time, by naming convention**, which a static symbol search cannot see:

- **Models are loaded dynamically.** `DataModel.table()` (`modules/core/model/datamodel.py:261-302`) splits the table name `water_gauge` at the first underscore, imports the module `s3db.water` and reads its `__all__` to find `WaterModel`.
- **Controllers are reached through URLs.** web2py routes `/eden/water/river` to `river()` in `controllers/water.py`, and `crud_controller()` derives the table `water_river` from the controller and function names.
- The only static import of the module is `import s3db.water` in `models/00_tables.py:49`, which runs in debug mode.

### Tool 2: `git grep` data-dependency search (static, data and configuration dependency)

Because the dependencies go through **names**, I searched for every place the table names and the module name are used, across all file types:

```bash
git grep -n -E "water_(gauge|river)|c=\"water\"|\"water\"" -- ':!languages' ':!static/potlatch2' ':!modules/s3db/water.py'
```

![Figure B2-3: git grep for water table and module names](https://github.com/kimimhdzr/eden/blob/assignment_AzfarulIman/docs/impact-analysis/22001837/b2-tool2-grep.jpg?raw=true)

*Figure B2-3: seven places outside `water.py` that use the Water tables or module name.*

| Hit | Dependency type | Meaning for CR1 |
|---|---|---|
| `modules/core/ui/menus.py:1595` | Configuration (navigation) | The Water menu, linking to Gauges and Rivers. Users reach the changed pages through it. |
| `static/formats/s3csv/water/gauge.xsl:42` | Data (writes `water_gauge`) | Creates gauge records during CSV import. Already in the SIS (S6). |
| `modules/templates/DIRECT/config.py:347` | Configuration | The DIRECT template **enables** the Water module, so deployments using it will see the change |
| `modules/templates/DIRECT/menus.py:49, 399` | Configuration (navigation) | DIRECT's own Water menu, which **links only to Wells** |
| `modules/templates/default/config.py:1399`, `default/Demo/config.py:312` | Configuration | The Water module is **commented out** (disabled) in these templates |

### Tool 3: `git log` co-change analysis (version history)

```bash
git log --format=%H -- modules/s3db/water.py | while read c; do git show --name-only --format= $c; done | grep -v "^modules/s3db/water.py$" | grep . | sort | uniq -c | sort -rn | head -12
```

![Figure B2-4: files that co-change with water.py](https://github.com/kimimhdzr/eden/blob/assignment_AzfarulIman/docs/impact-analysis/22001837/b2-tool3-cochange.jpg?raw=true)

*Figure B2-4: files changed in the same commits as `water.py` (37 commits).*

**What it shows:** the top co-change partners are `VERSION` (34), `security.py` (31), `org.py` (30) and `fire.py` (30). Most of this is **noise**: those commits were project-wide refactors that touched every model file at once, not changes related to the Water module. Looking only at small, focused commits, commit `6b595f3b2` ("Bugfix water/gauge", 2014) changed `controllers/water.py`, which confirms that the gauge model and the Water controller change together.

### AI assistant (supporting tool)

An AI coding assistant (Claude Code) was used alongside the tools above. Prompt:

> "For CR1 (link water gauges to rivers) at commit b66b81f52, find what depends on the SIS files using static search and version history, and explain why static references are sparse."

I checked every result by rerunning the commands and opening each file. The AI suggested S3 (the component link) and pointed to Eden's dynamic model loader (`datamodel.py:261-302`). Both are marked **(AI)** and were verified in the code.

---

## B3. Build the CIS with ripple levels

Ripple level 0 is the SIS itself (B1). Level 1 depends directly on a SIS item, and level 2 depends on a level-1 item.

| ID | Component | Dependency type | Ripple level | How I found it | Action |
|---|---|---|---|---|---|
| S1–S3 | `WaterModel.model()`: `river_id` field, `water_gauge` table, component link (`modules/s3db/water.py`) | (SIS) | 0 | B1 | **Modify** |
| S4 | `water_gauge` database table (new `river_id` column) | (SIS) | 0 | B1 | **Modify** (automatic migration) |
| S5 | `river()` (`controllers/water.py:63`) | (SIS) | 0 | B1 | **Modify** |
| S6–S7 | `static/formats/s3csv/water/gauge.xsl`, `gauge.csv` | (SIS) | 0 | B1 | **Modify** |
| C1 | `gauge()` controller (`controllers/water.py:30-60`): create/edit form and map popup | Data: reads every readable `water_gauge` field, including the new `river_id` | 1 | Reading the controller after Tool 1. Co-change commit `6b595f3b2` (Tool 3). | Retest |
| C2 | `DataModel.table()` model loader (`modules/core/model/datamodel.py:261-302`) | Call (dynamic): loads `WaterModel` by the table-name prefix `water` | 1 | Explaining the Tool 1 result **(AI)**, verified in the code | Retest |
| C3 | `DataModel.add_components()` (`datamodel.py:741`) and `S3Components` (`modules/core/resource/components.py:40`) | Call: registers and resolves the new river-to-gauge component (S3) | 1 | Reading the code for S3 **(AI)**, verified against `cr.py:849` | Retest |
| C4 | Water menu `water()` (`modules/core/ui/menus.py:1595-1622`) | Configuration: navigation to the Gauges and Rivers pages | 1 | Tool 2 | Retest |
| C5 | DIRECT template (`modules/templates/DIRECT/config.py:347`) | Configuration: enables the Water module for that deployment | 1 | Tool 2 | Retest |
| C6 | `SpreadsheetImporter` (`modules/core/methods/ssi.py:54`, path built at `ssi.py:645`) | Data and configuration: finds `gauge.xsl` by naming convention (`s3csv/<controller>/<function>.xsl`) and runs it | 1 | Keyword search for `s3csv` from the "Gauges → Import" menu item | Retest |
| C7 | web2py migration metadata `databases/<hash>_water_gauge.table` | Data: rewritten when the `river_id` column is added (S4) | 1 | Listing the `databases/` folder | **Modify** (automatic) |
| C8 | Debug-mode import `import s3db.water` (`models/00_tables.py:49`) | Call (import) | 1 | Tool 2 | Retest |
| C9 | DIRECT template Water menu (`modules/templates/DIRECT/menus.py:399-404`) | Configuration: navigation, links to Wells only | 1 | Tool 2 | Retest |
| C10 | `modules/s3db/security.py`, `org.py`, `fire.py` | Co-change: changed in the same commits as `water.py` 30–31 times | 1 | Tool 3 | Retest |
| C11 | `BasicCRUD` (`modules/core/methods/crud.py:50`): create and update forms | Call: renders the gauge form through `crud_controller()` (C1); now shows a River dropdown with an "add river" popup link | 2 | Go to Definition from `crud_controller()` in C1 | Retest |
| C12 | `S3Map` (`modules/core/methods/mapview.py:35`): "Gauges → Map" | Data: draws gauge locations; its popups call `gauge()` (C1) in `plain` format | 2 | Following the "Map" menu item (`menus.py:1602`) from C4 | Retest |
| C13 | `XMLImporter` (`modules/core/resource/importer.py:55`) | Data: receives the XML produced by `gauge.xsl` from C6 and resolves the new river reference. Depending on how S6 is written, an unknown river name may create a new `water_river` record. | 2 | Following the import chain from C6 | Retest |
| C14 | `DataExporter` (`modules/core/resource/exporter.py:33`) and `S3XML` (`modules/core/formats/xml.py:48`) | Data: REST exports of `water_gauge` (XML, JSON, CSV, XLS) now include `river_id` | 2 | Following the REST path from C1 and C2 | Retest |

**Totals:** 7 SIS items plus 14 candidates. **5 items to modify** (4 source files, plus the database table and its migration file, both automatic) and **14 to retest**.

### Ripple graph

![Figure B3-1: ripple graph for CR1](https://github.com/kimimhdzr/eden/blob/assignment_AzfarulIman/docs/impact-analysis/22001837/b3-ripple-graph.png?raw=true)

*Figure B3-1: ripple effect of CR1. Red is the SIS (level 0), orange is level 1, blue is level 2. Grey dashed boxes are likely false positives (see B4). Arrow labels give the dependency type.*

**AI-suggested items:** C2 and C3 (together with S3) were first suggested by the AI assistant and were verified against `datamodel.py:261-302`, `datamodel.py:741` and `cr.py:849`. All other items came from the three tools.

## B4. Check your estimate

### Hand trace: S2 (new `river_id` field) → C1 `gauge()` → C11 `BasicCRUD` form

I followed what happens when a user opens **Gauges → Create** (`/eden/water/gauge/create`) after the change, reading the code by hand:

1. **URL to controller.** web2py routes `/water/gauge` to `gauge()` in `controllers/water.py:30`. The function sets up its `prep` and `postp` hooks and then calls `crud_controller()` (`controllers/water.py:60`).
2. **Controller to model (level 1, C1).** `crud_controller()` (`modules/core/controller.py:1234`) receives no table name, so it builds one from the URL: `request.controller` + `request.function` = `water_gauge` (`controller.py:1310-1315`). It then calls `crud_request("water", "gauge")`. To get the table, Eden's model loader `DataModel.table()` (`modules/core/model/datamodel.py:261-302`) imports `s3db.water` and runs `WaterModel.model()`, which now defines `water_gauge` **with the new `river_id` field (S2)**.
3. **Model to form (level 2, C11).** `create` has no special handler in the method map (`controller.py:493-511`), so the request falls back to `BasicCRUD` (`controller.py:562-563`). `BasicCRUD.create()` (`modules/core/methods/crud.py:197`) uses the resource's `crud_form` setting or, since the Water module sets none, `DefaultForm` (`modules/core/ui/forms.py:440`), which renders **every writable field** of the table.

**Result:** the create and edit forms gain a **River** dropdown, filled from `water_river` by `IS_ONE_OF`, with a "Create River" popup link. The path is confirmed: C11 really is a level-2 impact and must be retested. No code in C1 or C11 needs to change, because both work generically on whatever fields the table has.

### Likely false positive: C10 (`security.py`, `org.py`, `fire.py`)

Tool 3 ranked these as the files most often changed together with `water.py` (30–31 commits each). But:

```bash
git grep -c -E "water_(gauge|river)|s3db\.water" -- modules/s3db/security.py modules/s3db/org.py modules/s3db/fire.py
```

returns **nothing**: none of them reads, writes or imports anything from the Water module. They co-changed only because of project-wide refactors that edited every model file at once. For example, `185584627` "FieldTemplate to replace S3ReusableField" changed 45 files, and `21fe3a330` "Move layouts and menus into core.ui" changed 65. `fire.py` contains a `fire_water_source` table, but that is a separate table that only happens to have a similar name. **C10 will neither change nor need retesting**, so it belongs in the FPIS.

C9 (the DIRECT template's Water menu) is a second likely false positive: it links only to Wells (`f="well"`), so the changed Gauge and River pages can't be reached from it.

![Figure B4-1: no Water references in the co-change files](https://github.com/kimimhdzr/eden/blob/assignment_AzfarulIman/docs/impact-analysis/22001837/b4-fp.jpg?raw=true)

*Figure B4-1: the search for Water tables and imports in `security.py`, `org.py` and `fire.py` returns no matches.*

### Possibly missing item (DIS): template customisation hooks

Step 2 of the trace showed something none of the tools found. Before building the request, `crud_controller()` calls `settings.customise_controller("water_gauge")` and then `r.customise_resource()` (`controller.py:1310-1318`). These call template functions whose **names are built from strings at run time** (`customise_water_gauge_controller`, `customise_water_gauge_resource`) through `modules/s3cfg.py:488` and `:512`.

Today no template defines them (`git grep -n "customise_water" -- modules/templates` returns nothing). But any template that later customises the gauge form, for example by setting its own `crud_form` or `list_fields`, would **hide the new River field** unless that template's `config.py` is also updated. Because the link is a string, Find All References and a search for the table name cannot detect it. It is a typical **DIS** candidate: a configuration file or template that may need changing but is not in my CIS.

A second, smaller candidate is the **translation files** (`languages/*.py`). The new tab label "Gauges" has a translation in only 4 of the 47 language files, and "River" in 15 of 47. Implementing CR1 may therefore add new entries there.

![Figure B4-2: the string-based customisation hooks](https://github.com/kimimhdzr/eden/blob/assignment_AzfarulIman/docs/impact-analysis/22001837/b4-dis.jpg?raw=true)

*Figure B4-2: `controller.py:1309-1318` builds the hook name `water_gauge` from the URL at run time. No template currently defines a Water customisation.*

## B5. Effort, risk and tool reflection

### Size of the change

| | Count | Items |
|---|---|---|
| **Components to modify** | **4 source files**, plus 2 automatic database updates | `modules/s3db/water.py` (S1–S3), `controllers/water.py` (S5), `static/formats/s3csv/water/gauge.xsl` (S6), `gauge.csv` (S7); the `water_gauge` table (S4) and its migration file (C7), both updated automatically by web2py |
| **Components to retest** | **12** (14 candidates minus the 2 likely false positives, C9 and C10) | Gauge create/edit form and map popup (C1, C11, C12), model loading and the river page's Gauges tab (C2, C3), menus and the DIRECT template (C4, C5, C8), CSV import (C6, C13), REST exports (C14) |
| **Possible extra work (DIS)** | 0–2 | Translation entries for the new labels; a template customisation hook if one is ever added |

I estimate about **30–50 lines of new or changed code** and **1–2 days** of work, including manual testing. The Water module has **no unit tests** (there is no `water` file in `modules/unit_tests/`), so a small test for the river-to-gauge link should be added as part of the change.

### Risk: **Low**

- **The change only adds things.** `river_id` is a new, optional (`IS_EMPTY_OR`) column, so existing gauges keep working with no river, and no data is lost or rewritten.
- **The module is isolated.** Tool 2 found no other model that reads or writes the Water tables, and the module is disabled in the default template. Only the DIRECT template enables it.
- **The ripple stops at generic framework code.** The level-2 items (C11–C14) handle any table's fields generically, so they only need retesting.

Three things still need care:
- `ondelete = "RESTRICT"` on `river_id` means a river that still has gauges **can no longer be deleted**. Users will notice this behaviour change.
- The CSV import may create **duplicate rivers** if a river name is mistyped (C13).
- Our group issue #8 (Water module clean-up) edits the **same files** (`water.py`, `controllers/water.py`), so the two changes must be merged in a planned order.

### Tool reflection

| Tool | Strength | Limitation |
|---|---|---|
| **VS Code Find All References** (static) | Precise and fast. It understands Python scopes and imports, so it gives no false matches. | It cannot see Eden's **dynamic dependencies** (URL routing, model loading through `__all__`, hook names built from strings). It found **0 callers** of `river()`, even though the river page depends on it. |
| **`git grep`** (static, data) | Searches **every file type** (Python, XSL, CSV, templates), so it found the import stylesheet and the template configuration that symbol search missed | Matches **text only**: it also returned commented-out lines (C9 and the disabled templates), and it cannot find names that are assembled at run time, like the `customise_water_gauge_*` hooks (B4) |
| **`git log` co-change** (version history) | Shows **historical coupling** that static analysis cannot, e.g. the controller and model fixed together in `6b595f3b2` | **Noisy**: large refactoring commits dominate the counts, which produced the C10 false positive. It also depends on how disciplined the commit history is. |
| **AI assistant** (Claude Code), supporting only | Quickly explained framework conventions (the dynamic model loader, the `add_components` pattern) and suggested where to look | **Not always correct**: it suggested a search command that returned nothing and gave a wrong line number (74 instead of 72 for `WaterModel`). Every suggestion had to be checked against the code, which is why AI-suggested items are marked. |

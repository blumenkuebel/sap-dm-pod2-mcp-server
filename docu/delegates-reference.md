# POD 2.0 Data Delegates Reference

Authoritative reference derived from source code in `sap/dm/dme/pod2/context/data/`.

All delegates are **static classes** — call methods on the class, never on an instance.

> For architecture patterns, initialization internals, and a complete delegate template, see [delegate-architecture.md](delegate-architecture.md).

---

## Overview

Delegates are the data layer between POD widgets and the backend. They:
- Fetch data from SAP DM APIs and write results into `PodContext` at specific `ModelPath` paths
- Handle request deduplication, in-flight request management, and minimum refresh intervals
- Subscribe to `PodContext` path changes to auto-refresh when selection changes
- Subscribe to real-time notification events (SFC_START, SFC_COMPLETE, etc.) where relevant
- Load design-time preview data from JSON fixture files in design mode
- Reset themselves on `PodContext.attachInit()` (POD re-initialization)

### Common Pattern for ALL Delegates

```javascript
// 1. Subscribe BEFORE calling refresh — otherwise you miss the first notification
PodContext.subscribe(ModelPath.SomePath, this._onDataChanged, this);

// 2. Call refresh to populate PodContext
await SomeDelegate.refresh();

// 3. Read the data directly from PodContext in your callback
_onDataChanged(aItems) {
    const aList = Array.isArray(aItems) ? aItems : [];
    this._updateUI(aList);
}
```

---

## WorkListDelegate

**Import:** `sap/dm/dme/pod2/context/data/WorkListDelegate`  
**Writes to:** `ModelPath.WorkListItems`, `ModelPath.WorkListCount`, `ModelPath.WorkListLoading`, `ModelPath.SelectedWorkListItems`

### Purpose
Fetches and manages the work list. Handles three work list types: `WorkCenter`, `OperationActivity`, and order-based (`ProcessOrder`/`ProductionOrder`). Auto-refreshes on SFC_START, SFC_SIGNOFF, SFC_COMPLETE notifications.

### Public Methods

```javascript
// Full foreground refresh — clears list, shows busy indicator, uses current filter/sort
await WorkListDelegate.refresh(oOptions);
// oOptions: { filter?, ignoreRefreshInterval?, abortPendingRequest? }

// Background refresh — does NOT clear list, no busy indicator, same filter/sort as last refresh
await WorkListDelegate.refreshInBackground(oOptions);
// oOptions: { ignoreRefreshInterval?, abortPendingRequest? }

// Fetch next page — appends to current list
await WorkListDelegate.fetchNextPage();

// Selective refresh — only refreshes items in the list that match given SFCs
await WorkListDelegate.refreshIfContainsSfc(["SFC001", "SFC002"]);

// Surgical refresh — updates only stale items by SFC (preferred over refreshIfContainsSfc)
await WorkListDelegate.refreshStaleSfcs("SFC001");
await WorkListDelegate.refreshStaleSfcs(["SFC001", "SFC002"]);

// Get the filter object used in the most recent refresh
const oFilter = WorkListDelegate.getLatestFilter();
```

### Key Behaviours
- **1000ms minimum refresh interval** — duplicate calls within 1s are silently skipped (override with `ignoreRefreshInterval: true`)
- **Pending request guard** — if a request is in-flight, new calls are skipped by default (override with `abortPendingRequest: true`)
- **Selection reconciliation** — after every refresh, `SelectedWorkListItems` is reconciled so selections for SFCs no longer in the list are cleared
- **Duplicate deduplication** — duplicate items from pagination are automatically removed
- **`refresh()` requires a filter** — if no filter has been set yet, the refresh is skipped silently
- **Design mode** — loads `workList.json` fixture, auto-selects first item

### WorkList Types

| Type | Required Filter Fields |
|------|----------------------|
| `WorkListType.WorkCenter` | `workCenters[]` required; `sfc`, `resource` optional |
| `WorkListType.OperationActivity` | `resource` + `operationActivity` required |
| `WorkListType.ProcessOrder` / `ProductionOrder` | `workCenters[]` + `plannedStartDateRange` required |

---

## OperationActivityDelegate

**Import:** `sap/dm/dme/pod2/context/data/OperationActivityDelegate`  
**Writes to:** `ModelPath.OperationActivities`, `ModelPath.SelectedOperationActivities`, `ModelPath.OperationActivitiesLoading`

### Purpose
Fetches operation activities (discrete) or phases (order-based) for the selected work list item. **Auto-subscribes** to `SelectedWorkListItems` on init and refreshes automatically when the selection changes. Also responds to SFC and operation notification events.

### Public Methods

```javascript
// Refresh operation activities for the current selected work list item
await OperationActivityDelegate.refresh({ force: false });
// force: true bypasses the 1000ms minimum interval

// Enable/disable auto-selection of the next available operation activity after each refresh
OperationActivityDelegate.setAutoSelect(true);

// Manually select the next eligible operation activity (non-completed, first in routing order)
OperationActivityDelegate.selectNextOperationActivity();
```

### Key Behaviours
- **Auto-subscribes on init** — do NOT also subscribe `SelectedWorkListItems` and call `refresh()` from it; the delegate already does this internally
- **1000ms minimum refresh interval** — bypass with `{ force: true }`
- **Single pending request** — concurrent refreshes await the in-flight one
- **Auto-select** — when `setAutoSelect(true)`, selects the first `NewOrInQueue`, `InWork`, or `CompletePending` operation after each refresh
- **Selection pruning** — after refresh, previously selected operations still present are re-selected; operations no longer in the list are removed
- **Routing-based sort** — sorted by routing step order, not alphabetically
- **Notification events subscribed:** SFC_START, SFC_SIGNOFF, SFC_COMPLETE, OPERATION_START, OPERATION_COMPLETE
- **Design mode** — loads `operationActivities.json` fixture, auto-selects first item

### What Triggers a Refresh
1. Manual call to `refresh()`
2. `SelectedWorkListItems` changes (auto-subscribed internally)
3. Notification event received for a relevant SFC or operation

---

## ActivityConfirmationDelegate

**Import:** `sap/dm/dme/pod2/context/data/ActivityConfirmationDelegate`  
**Writes to:** `ModelPath.ActivityConfirmationSummaryList`

### Purpose
Fetches activity confirmation summaries for the current operation and work list selection. Auto-subscribes to `SelectedOperationActivities`.

### Public Methods

```javascript
await ActivityConfirmationDelegate.refreshActivitySummaries(oOptions);
// oOptions: { force?: boolean, clear?: boolean }
// clear: true clears existing data before fetching (avoids showing stale data during load)
```

### Request Parameters (built automatically from PodContext)
- `shopOrder` ← `getLastSelectedWorkListItem().order`
- `batchId` ← `getLastSelectedWorkListItem().sfc`
- `operationActivity` ← `getLastSelectedOperationActivity().operationActivity`
- `workCenter` ← `getLastSelectedOperationActivity().workCenter` (falls back to WorkListItem.workCenter)
- `stepId` ← `getLastSelectedOperationActivity().stepId`

### Key Behaviours
- **Requires BOTH** operation and work list item — clears list if either is missing
- **Deduplication** — skips if request matches the previous one (unless `force: true`)
- **Single pending request** — concurrent calls are dropped
- **Results sorted** by `sequence` then `activityId` ascending
- **Design mode** — loads `activityConfirmationSummaries.json` fixture

---

## QuantityConfirmationDelegate

**Import:** `sap/dm/dme/pod2/context/data/QuantityConfirmationDelegate`  
**Writes to:** `ModelPath.ReportedQuantityItems`, `ModelPath.ReportedQuantityCount`, `ModelPath.ReportedQuantityLoading`

### Purpose
Fetches reported quantities for the current operation and work list selection. Supports pagination. Auto-subscribes to `SelectedWorkListItems` and `SelectedOperationActivities`.

### Public Methods

```javascript
await QuantityConfirmationDelegate.refresh(oOptions);
// oOptions: { abortPendingRequest?, page?, size?, force? }

// Append next page of results (does not replace existing items)
await QuantityConfirmationDelegate.fetchNextPage();
```

### Key Behaviours
- **Requires BOTH** work list item AND operation activity — skips if either is missing
- **Default page size: 20**
- **`fetchNextPage()`** appends; **`refresh()`** replaces (page 0)
- **Abort support** — `abortPendingRequest: true` cancels in-flight request
- **Design mode** — loads `reportedQuantities.json` fixture

---

## WorkInstructionDelegate

**Import:** `sap/dm/dme/pod2/context/data/WorkInstructionDelegate`  
**Writes to:** `ModelPath.WorkInstructions`, `ModelPath.WorkInstructionsLoading`, `ModelPath.SelectedWorkInstruction`

### Purpose
Fetches work instructions for the current selection. Uses a **two-step loading strategy**: metadata first (fast), elements on-demand (avoids large upfront transfers). Auto-subscribes to selection and filter changes.

### Public Methods

```javascript
// ⚠️ Must be called explicitly before first use (unlike other delegates)
await WorkInstructionDelegate.init();

// Refresh work instructions
await WorkInstructionDelegate.refresh(oOptions);
// oOptions: { request?, force? }

// Load elements for a specific work instruction (call when user selects one)
const aElements = await WorkInstructionDelegate.loadWorkInstructionElements(sWorkInstructionId);
// Returns WorkInstructionElement[] or [] on error
```

### Key Behaviours
- **`init()` must be called explicitly** — `refresh()` does NOT auto-init like other delegates (silently does nothing if not initialized)
- **"Last-write-wins"** — new requests cancel in-flight ones via `AbortController`
- **Request ID tracking** — stale responses after a newer request started are discarded
- **Auto-subscribes** to `[SelectedWorkListItems, SelectedOperationActivities, FilterResources]` (multi-path)
- **Auto-selects** the first non-`HEADER_TEXT` instruction after each refresh; preserves previous selection if still present
- **Design mode** — loads `workInstructions.json`, auto-selects first item

---

## QualityInspectionDelegate

**Import:** `sap/dm/dme/pod2/context/data/QualityInspectionDelegate`  
**Writes to:** `ModelPath.InspectionPoints`, `ModelPath.InspectionCharacteristics`, `ModelPath.IsEnablePoint`, `ModelPath.InspectionFieldCombinations`

### Purpose
Fetches quality inspection points for the current operation activity selection. Auto-subscribes to `SelectedOperationActivities`.

### ⚠️ Important Difference from Other Delegates

`refresh()` requires the caller to **explicitly provide the request object**. If no request is provided, it clears `InspectionPoints` and returns. The delegate does NOT auto-build the request from PodContext.

### Public Methods

```javascript
// ⚠️ request is NOT auto-built — caller must provide it
await QualityInspectionDelegate.refresh(oOptions);
// oOptions: { request?, force? }

const oData = await QualityInspectionDelegate.fetchData(sUrl);
```

### Key Behaviours
- **Requires explicit `request`** — unlike every other delegate
- **Deduplication** — skips if request matches previous (unless `force: true`)
- **Design mode** — loads `inspectionPoints.json` and `fieldCombinations.json`, sets `IsEnablePoint: true`

---

## DataCollectionDelegate

**Import:** `sap/dm/dme/pod2/datacollection/context/data/DataCollectionDelegate`

The public API was not documented at the time this reference was written. Before using, check if methods follow the common delegate pattern (`refresh()`, `init()`, auto-subscribe behaviour). The delegate file exists in the framework; functionality details require source inspection.

---

## Usage Patterns

### Pattern 1: Widget Using a Delegate

```javascript
async onInit() {
    await super.onInit();
    if (PodContext.isRunMode()) {
        // WorkInstructionDelegate needs explicit init; others auto-init on first refresh
        await WorkInstructionDelegate.init();

        // Subscribe BEFORE calling refresh
        PodContext.subscribe(ModelPath.WorkInstructions, this._onWorkInstructionsChanged, this);
        await WorkInstructionDelegate.refresh();
    }
}

_onWorkInstructionsChanged(aInstructions) {
    this._updateUI(Array.isArray(aInstructions) ? aInstructions : []);
}

onExit() {
    PodContext.unsubscribeAll(this);
    super.onExit();
}
```

### Pattern 2: OperationActivityDelegate with Auto-Select

```javascript
async onInit() {
    await super.onInit();
    if (PodContext.isRunMode()) {
        OperationActivityDelegate.setAutoSelect(true);
        // Delegate auto-subscribes to SelectedWorkListItems internally
        await OperationActivityDelegate.refresh();
        PodContext.subscribe(ModelPath.SelectedOperationActivities,
            this._onOperationSelected, this);
    }
}
```

### Pattern 3: Surgical WorkList Refresh After SFC Action

```javascript
async _onSfcStart(sSfc) {
    await ApiClient.sfc.sfcStart({ plant: PodContext.getPlant(), sfcs: [sSfc] });
    // Update only the changed item — don't clear the whole list
    await WorkListDelegate.refreshStaleSfcs(sSfc);
}
```

### Pattern 4: Paginated Reported Quantities

```javascript
async onInit() {
    await super.onInit();
    if (PodContext.isRunMode()) {
        PodContext.subscribe(ModelPath.ReportedQuantityItems, this._onQuantitiesLoaded, this);
        await QuantityConfirmationDelegate.refresh();
    }
}

async _onLoadMore() {
    await QuantityConfirmationDelegate.fetchNextPage();
}
```

---

## Delegate Comparison Table

| Delegate | Writes To | Auto-Subscribes | Needs Explicit init()? | Design Mode Fixture |
|----------|-----------|-----------------|----------------------|---------------------|
| WorkListDelegate | WorkListItems, WorkListCount, SelectedWorkListItems | ❌ (notification-driven) | ❌ | workList.json |
| OperationActivityDelegate | OperationActivities, SelectedOperationActivities | ✅ SelectedWorkListItems | ❌ | operationActivities.json |
| ActivityConfirmationDelegate | ActivityConfirmationSummaryList | ✅ SelectedOperationActivities | ❌ | activityConfirmationSummaries.json |
| QuantityConfirmationDelegate | ReportedQuantityItems, ReportedQuantityCount | ✅ SelectedWorkListItems + SelectedOperationActivities | ❌ | reportedQuantities.json |
| WorkInstructionDelegate | WorkInstructions, SelectedWorkInstruction | ✅ SelectedWorkListItems + SelectedOperationActivities + FilterResources | ✅ YES | workInstructions.json |
| QualityInspectionDelegate | InspectionPoints | ✅ SelectedOperationActivities | ❌ | inspectionPoints.json |

---

## Import Paths

```javascript
import WorkListDelegate             from "sap/dm/dme/pod2/context/data/WorkListDelegate";
import OperationActivityDelegate    from "sap/dm/dme/pod2/context/data/OperationActivityDelegate";
import ActivityConfirmationDelegate from "sap/dm/dme/pod2/context/data/ActivityConfirmationDelegate";
import QuantityConfirmationDelegate from "sap/dm/dme/pod2/context/data/QuantityConfirmationDelegate";
import WorkInstructionDelegate      from "sap/dm/dme/pod2/context/data/WorkInstructionDelegate";
import QualityInspectionDelegate    from "sap/dm/dme/pod2/context/data/QualityInspectionDelegate";
```

---

## Common Mistakes

### ❌ Subscribing AFTER the first refresh

```javascript
// WRONG — you miss the first notification
await WorkListDelegate.refresh();
PodContext.subscribe(ModelPath.WorkListItems, this._handler, this); // too late!

// CORRECT — subscribe first
PodContext.subscribe(ModelPath.WorkListItems, this._handler, this);
await WorkListDelegate.refresh();
```

### ❌ Forgetting WorkInstructionDelegate.init()

```javascript
// WRONG — refresh() silently does nothing without init()
await WorkInstructionDelegate.refresh();

// CORRECT
await WorkInstructionDelegate.init();
await WorkInstructionDelegate.refresh();
```

### ❌ Double-subscribing when using OperationActivityDelegate

```javascript
// WRONG — OperationActivityDelegate already subscribes to SelectedWorkListItems
// and calls refresh() internally. Adding your own causes duplicate fetches.
PodContext.subscribe(ModelPath.SelectedWorkListItems, async () => {
    await OperationActivityDelegate.refresh(); // already happens!
}, this);

// CORRECT — subscribe to the output path, not the trigger
PodContext.subscribe(ModelPath.OperationActivities, this._onOpsLoaded, this);
```

### ❌ Not providing request to QualityInspectionDelegate

```javascript
// WRONG — clears InspectionPoints and returns silently
await QualityInspectionDelegate.refresh();

// CORRECT
await QualityInspectionDelegate.refresh({
    request: { plant: PodContext.getPlant(), sfc: oWL.sfc, ... }
});
```

### ❌ Using refresh() when only one item changed

```javascript
// WRONG — clears entire list, causes UI flicker
await WorkListDelegate.refresh();

// CORRECT — surgical update, preserves rest of list
await WorkListDelegate.refreshStaleSfcs(sSfc);
```

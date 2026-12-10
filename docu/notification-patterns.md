# POD 2.0 Notification & WebSocket Patterns

Real-time event subscription for SAP Digital Manufacturing POD 2.0 plugins.

---

## Overview

The notification system provides WebSocket-based pub/sub for real-time events like SFC status changes, resource status changes, and production events. Two classes support this:

- **`PodNotificationWebSocket`** — one-shot subscribe/unsubscribe
- **`ManagedSubscription`** — lifecycle-aware wrapper that auto-manages the subscription

---

## Imports

```javascript
import PodNotificationWebSocket from "sap/dm/dme/pod2/notification/PodNotificationWebSocket";
import ManagedSubscription from "sap/dm/dme/pod2/notification/ManagedSubscription";
import EventType from "sap/dm/dme/pod2/notification/EventType";
import Filter from "sap/dm/dme/pod2/notification/Filter";
```

---

## EventType Enum

All values from `sap/dm/dme/pod2/notification/EventType`:

```javascript
EventType.BACKFLUSH_FAILURE_MSG   // "sap.dsc.dm.Backflushing.FailureMessage.v1"
EventType.CUSTOM                  // "sap.dsc.dm.GENERIC.MESSAGE.v1"
EventType.DATA_COLLECTION         // "sap.dsc.dm.Sfc.DataCollected.v3"
EventType.GOODS_RECEIPT_COMPLETED // "sap.dsc.dm.GoodsReceipt.Completed.v1"
EventType.GOODS_RECEIPT_REQUESTED // "sap.dsc.dm.GoodsReceipt.Requested.v1"
EventType.NC_LOG                  // "sap.dsc.dm.NonConformanceIncident.Logged.v2"
EventType.OPERATION_COMPLETE      // "sap.dsc.dm.Sfc.OperationActivity.Completed.v2"
EventType.OPERATION_START         // "sap.dsc.dm.Sfc.OperationActivity.Started.v1"
EventType.PP_ACTION               // "sap.dsc.dm.ProcessEngine.ProcessStateChanged.v1"
EventType.PP_END                  // "sap.dsc.dm.ProcessEngine.ProcessEnded.v1"
EventType.PP_START                // "sap.dsc.dm.ProcessEngine.ProcessStarted.v1"
EventType.RESOURCE_STATUS_CHANGE  // "sap.dsc.dm.plant.Resource.Status.Updated.v1"
EventType.SFC_COMPLETE            // "sap.dsc.dm.Sfc.Completed.v1"
EventType.SFC_DISPOSITION         // "sap.dsc.dm.Sfc.Dispositioned.v1"
EventType.SFC_DISPOSITION_V2      // "sap.dsc.dm.Sfc.Dispositioned.v2"
EventType.SFC_SELECT              // "sap.dsc.dm.Sfc.Selected.v1"
EventType.SFC_SIGNOFF             // "sap.dsc.dm.Sfc.SignedOff.v2"
EventType.SFC_START               // "sap.dsc.dm.Sfc.Started.v3"
EventType.SIGNATURE_CREATED       // "sap.dsc.dm.Signature.Created.v1"
EventType.TT_START                // "sap.dsc.dm.TimeRecord.Started.v1"
EventType.TT_STOP                 // "sap.dsc.dm.TimeRecord.Stopped.v1"
EventType.WD_SCALE                // "sap.dsc.dm.WeighDispense.ScaleMessage.v1"
```

Always use the enum constant (e.g., `EventType.SFC_START`), not the raw string.

---

## PodNotificationWebSocket

**Class:** `sap.dm.dme.pod2.notification.PodNotificationWebSocket`  
**All methods static.**

### subscribe()

```javascript
/**
 * Subscribe to a notification topic/event type
 * @param {Object} oOptions
 * @param {string} oOptions.eventType - Event type enum value
 * @param {Function} oOptions.onMessage - Callback: (oPayload) => void
 * @param {AbstractFilter} [oOptions.filter] - Optional filter
 * @param {string} [oOptions.topic] - Optional topic override
 * @param {string} [oOptions.description] - Optional description for debugging
 * @returns {SubscriptionContext} — use to unsubscribe later
 */
static subscribe(oOptions): SubscriptionContext
```

### Example

```javascript
class MyWidget extends Widget {
    #oSubscriptionContext;

    async onInit() {
        await super.onInit();

        if (PodContext.isRunMode()) {
            this.#oSubscriptionContext = PodNotificationWebSocket.subscribe({
                eventType: EventType.SFC_START,
                onMessage: (oPayload) => this._onSfcStatusChanged(oPayload),
                description: "MyWidget SFC status listener"
            });
        }
    }

    _onSfcStatusChanged(oPayload) {
        // oPayload contains the notification data
        WorkListDelegate.refreshInBackground();
    }

    onExit() {
        // REQUIRED: unsubscribe to prevent memory leaks
        if (this.#oSubscriptionContext) {
            this.#oSubscriptionContext.unsubscribe();
            this.#oSubscriptionContext = null;
        }
        super.onExit();
    }
}
```

---

## ManagedSubscription

**Class:** `sap.dm.dme.pod2.notification.ManagedSubscription`

A lifecycle-aware wrapper that automatically manages subscription state based on criteria. Use when your subscription filter depends on POD context (e.g., current resource or work center) that can change.

### Constructor

```javascript
/**
 * @param {Object} mSettings
 * @param {Function} mSettings.getFilter - Returns AbstractFilter|null.
 *   Return null when subscription criteria not met (auto-unsubscribes).
 * @param {Function} mSettings.onMessage - Callback: (oPayload) => void
 * @param {string} [mSettings.eventType] - Event type
 * @param {string} [mSettings.description] - Debug description
 */
new ManagedSubscription(mSettings)
// NOTE: Constructor automatically calls update() on creation.
```

### Methods

```javascript
update(): void    // Re-evaluate filter. Call when context changes.
unsubscribe(): void  // Force-stop regardless of criteria.
destroy(): void   // Unsubscribe + prevent reuse. Call in onExit().
```

### Example

```javascript
class ResourceStatusWidget extends Widget {
    #oManagedSubscription;

    async onInit() {
        await super.onInit();

        if (PodContext.isRunMode()) {
            this.#oManagedSubscription = new ManagedSubscription({
                eventType: EventType.RESOURCE_STATUS_CHANGE,
                description: "ResourceStatusWidget listener",
                getFilter: () => {
                    const aResources = PodContext.getFilterResources();
                    if (!aResources || aResources.length === 0) {
                        return null;  // No resource selected — don't subscribe
                    }
                    return Filter.equals("resource", aResources[0].resource);
                },
                onMessage: (oPayload) => this._onResourceStatusChanged(oPayload)
            });

            PodContext.subscribe(
                ModelPath.FilterResources,
                this._onResourceFilterChanged,
                this
            );
        }
    }

    _onResourceFilterChanged() {
        this.#oManagedSubscription?.update();
        this._refreshDisplay();
    }

    _onResourceStatusChanged(oPayload) {
        this._refreshDisplay();
    }

    onExit() {
        this.#oManagedSubscription?.destroy();
        this.#oManagedSubscription = null;
        PodContext.unsubscribe(ModelPath.FilterResources, this._onResourceFilterChanged, this);
        super.onExit();
    }
}
```

---

## Filter Class

**Source:** `sap/dm/dme/pod2/notification/Filter`

Use `Filter` to scope subscriptions to specific field values. Filters are built with a fluent API.

### Comparison Methods (return `Filter` for chaining)

```javascript
Filter.equals("fieldName", "value")          // field === value
Filter.notEquals("fieldName", "value")       // field !== value
Filter.greaterThan("fieldName", value)       // field > value
Filter.lessThan("fieldName", value)          // field < value
Filter.equalsAny("fieldName", ["a", "b"])    // field is one of these values
Filter.notEqualsAll("fieldName", ["a", "b"]) // field is none of these values
```

### Logical Combinators

```javascript
filter.and(anotherFilter)   // both must match
filter.or(anotherFilter)    // either must match
```

### Example — Resource-scoped subscription

```javascript
getFilter: () => {
    const aResources = PodContext.getFilterResources();
    if (!aResources?.length) return null;
    return Filter.equals("resource", aResources[0].resource);
}
```

### Example — Combined filter

```javascript
const oFilter = Filter.equals("plant", "1010")
    .and(Filter.equalsAny("status", ["ACTIVE", "IN_QUEUE"]));
```

---

## SubscriptionContext

The object returned by `PodNotificationWebSocket.subscribe()`. Store as a private field and call `.unsubscribe()` in `onExit()`.

```javascript
this.#oSubscriptionContext = PodNotificationWebSocket.subscribe({ ... });

// In onExit():
this.#oSubscriptionContext?.unsubscribe();
this.#oSubscriptionContext = null;
```

`ManagedSubscription` manages its own context internally — call `managedSub.destroy()` instead.

---

## Key Differences

| | PodNotificationWebSocket | ManagedSubscription |
|-|--------------------------|---------------------|
| Use when | Simple, static subscription | Filter depends on changing context |
| Lifecycle | Manual subscribe/unsubscribe | Auto-manages via `update()` |
| Cleanup | Call `context.unsubscribe()` | Call `destroy()` |
| Constructor | N/A (static) | Calls `update()` automatically |
| Filter | Pass `Filter` in options | Return `Filter` from `getFilter()` |

---

## When to Use Real-Time Notifications

Use notifications when your widget needs to react to **backend events** without user interaction:

- ✅ Refresh worklist when an SFC status changes elsewhere
- ✅ Update resource status icon when a machine goes down
- ✅ Show alerts when a quality inspection result arrives
- ✅ Auto-advance to next operation when current operation completes

For data that updates on **user selection** (clicking a worklist item), use `PodContext.subscribe(ModelPath.SelectedWorkListItems, ...)` instead.

---

## WorkListDelegate Integration

The most common real-time pattern — refresh the worklist when a background event occurs:

```javascript
import WorkListDelegate from "sap/dm/dme/pod2/context/data/WorkListDelegate";

_onSfcStatusChanged(oPayload) {
    const sSfc = oPayload?.sfc;
    if (sSfc) {
        WorkListDelegate.refreshStaleSfcs(sSfc);  // only refresh changed SFC
    } else {
        WorkListDelegate.refreshInBackground();    // full background refresh
    }
}
```

---

**Related References**:
- [subscribe-patterns.md](subscribe-patterns.md) — PodContext model-path subscriptions (not WebSocket)
- [hotkey-patterns.md](hotkey-patterns.md) — HotKeyManager for keyboard shortcuts

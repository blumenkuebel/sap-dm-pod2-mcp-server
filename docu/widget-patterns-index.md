# Widget Patterns Reference

> **This file is a router** for the two widget-pattern files only. For the broad, cross-file
> entry point (by widget type, use case, complexity), start at
> [`pattern-index.md`](pattern-index.md).
>
> Content is split into two files for efficient loading — load only what you need.

## Core Patterns ([`widget-patterns-core.md`](widget-patterns-core.md))

All widget type templates needed for standard extension development:
- **POD 2.0 Custom Controls** (CustomText, CustomVBox, CustomHBox)
- **Timer and Interval Management** 🚨 CRITICAL
- **setPropertyValue() Override** — live property updates
- **ControlWidget Pattern** — single control wrapper
- **EXCLUDE_PROPERTIES** — hiding properties from POD Designer
- **LayoutWidget Pattern** — container widgets
- **TableWidget Complete Pattern** — data tables with selection sync
- **Error Handling & Loading States** — busy indicators, error messages
- **Composite Binding Syntax** — multi-field bindings in tables
- **ContentHandler Pattern** — business logic handlers
- **Widget Categories** — POD Designer categorisation
- **Common Patterns** — shared utilities, model paths, subscribe
- **i18n (Internationalization)** — resource bundles, locale files

## Advanced Patterns ([`widget-patterns-advanced.md`](widget-patterns-advanced.md))

Specialised patterns for specific use cases:
- **SAP DM API Integration** — RestClient, ApiPaths, error handling
- **Custom Widget Events** — custom event definition and propagation
- **EXCLUDE_PROPERTIES and INCLUDE_EVENTS**
- **Growing/Pagination Pattern** — GrowingJSONModel
- **Custom Toolbar Title**
- **Complex Cell Types with Conditional Visibility**
- **ObjectStatus for Status Display**
- **VBox Cell Pattern** — multi-line cells
- **Framework Widget Extension** — FilterableWorkListWidget
- **ComponentWidget Pattern**
- **IntegrationWidget Pattern**
- **Widget Type Selection Guide**

## Actions Reference ([`action-patterns.md`](action-patterns.md))

For stateless execution components (button-triggered operations):
- **SfcExecutionAction** — base class for all SFC operations
- **Phase Actions** — StartPhaseAction / CompletePhaseAction
- **Complete Action Template** — full StartAction with validate/build/execute
- **Property Editor Catalog** — Boolean, String, Integer, Dropdown
- **Cookbook Patterns** — simple execution, confirmation dialog, partial success
- **extension.json for Actions**
- **Testing Actions** — QUnit + sinon sandbox

## Line Monitor Reference ([`linemonitor-patterns.md`](linemonitor-patterns.md))

For widgets in the SAP DM 2611 Line Monitor POD:
- **LineMonitorModelPath** — LM-specific context paths (WorkCenter, TimeRange, CurrentShifts)
- **IndicatorSubscriptionManager** — real-time WebSocket indicator data
- **IndicatorApiClient** — available indicator metadata at design time
- **IndicatorValueHelpPropertyEditor** — property editor for indicator selection
- **WidgetCategory.LineMonitor** — correct category for LM widgets

---

> Use `get_pattern_doc({ name: "widget-patterns-core" })` or
> `get_pattern_doc({ name: "widget-patterns-advanced" })` for widget templates,
> `get_pattern_doc({ name: "action-patterns" })` for Actions,
> `get_pattern_doc({ name: "linemonitor-patterns" })` for Line Monitor widgets.

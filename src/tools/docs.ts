import { FastMCP, UserError } from "fastmcp";
import * as fs from "node:fs";
import { z } from "zod";
import { DOCU_DIR } from "../config.js";
import {
  getPatternDocFiles,
  readFileContent,
  safePath,
  searchFiles,
  formatSearchResults,
  READONLY_ANNOTATIONS,
} from "../helpers.js";

export function registerDocsTools(server: FastMCP): void {
  server.addTool({
    name: "list_pattern_docs",
    annotations: READONLY_ANNOTATIONS,
    description:
      "Lists all available POD2 pattern documentation files (widget-patterns-core, enterprise-patterns, common-mistakes-*, etc.) with descriptions.",
    parameters: undefined,
    execute: async () => {
      const files = getPatternDocFiles();
      const descriptions: Record<string, string> = {
        "action-patterns.md":
          "POD 2.0 Actions: SfcExecutionAction, execute()-lifecycle, Phase Actions, PropertyEditor catalog, Cookbook patterns, extension.json, QUnit testing, MessageHistory API",
        "notification-patterns.md":
          "POD 2.0 WebSocket notifications: PodNotificationWebSocket, ManagedSubscription, EventType enum (SFC_START/COMPLETE, RESOURCE_STATUS_CHANGE, OPERATION_COMPLETE, 22 events with exact strings), Filter (fluent API) — real-time backend event subscriptions",
        "utilities-reference.md":
          "POD 2.0 static utility classes: DateTimeUtils (timezone-safe now/startOfDay/endOfDay/localeDate/Time/DateTime/parseDateProperties), Utilities (array helpers, sorting, ID, visibility, module loading), Logger, ValidationUtils (quantity input), DialogUtils (showInputDialog), LanguageUtils",
        "podcontext-api-reference.md":
          "Full PodContext API: mode guards (isRunMode/isEdge/isCloud), all getters (plant, session, selection, WorkList, ops, QI), adaptive selection pattern, WorkListItem/OperationActivity/Resource object structures, getWhenAvailable(), multi-path subscribe, ModelPath constants table with actual path strings, common mistakes",
        "linemonitor-patterns.md":
          "Line Monitor (SAP DM 2611): LineMonitorModelPath, IndicatorSubscriptionManager (real-time WebSocket), IndicatorApiClient, WidgetCategory.LineMonitor, IndicatorValueHelpPropertyEditor — complete minimal LM widget example",
        "enterprise-patterns.md":
          "Advanced enterprise patterns: custom toolbars, authorization checks, dynamic columns, error handling with retry, async popovers, optimistic UI, NavContainer navigation, warning dialogs, no-data guidance, table selection/focus, JSDoc extensibility, design-mode mock data, primary/fallback property, library destructuring, utility methods, dynamic table binding",
        "pod2-core-concepts.md": "POD2 Development Fundamentals – Architecture, Best Practices, extension structure",
        "binding-patterns.md": "Data binding patterns (multi-part, expression, formatter classes)",
        "cache-patterns.md": "Caching strategies for API data and computed values",
        "common-mistakes-index.md":
          "Index + preamble only — mistake content is split into category files. Load a category file directly (e.g. common-mistakes-setup, common-mistakes-lifecycle) to reduce tokens.",
        "common-mistakes-setup.md":
          "Setup & file generation mistakes: namespace, extension.json structure, flat layout, zip packaging (#0, #1, #1B, #2, #15, #16)",
        "common-mistakes-lifecycle.md":
          "Lifecycle & memory mistakes: onExit/unsubscribe, dialog destruction, model init order, BusyIndicator, i18nCustomModel, wrong base class, ComponentWidget bootstrap trap, side effects/timers in _createView, timeout/polling vs awaited signals, discovering/mutating/driving another widget's controls, non-private instance state (#3-#5, #19, #33, #35, #39, #50, #75, #76, #79, #80, #81, #84)",
        "common-mistakes-imports.md":
          "Imports & dependencies mistakes: PodContext path, PlacementType, ModelPath constants, third-party libs, deprecated SAPUI5 enum imports, non-existent module paths, monkey-patching global XHR/fetch/firePress (#6-#9, #11, #36-#38, #41, #57, #78)",
        "common-mistakes-ui.md":
          "UI & bindings mistakes: binding syntax in WidgetProperty metadata, styleClass, expression binding, view ID, multi-part binding null checks, custom-control/DOM-UI vs standard controls (#10, #12-#13, #17, #20, #28, #31, #42, #43, #52-#56, #58-#63, #77)",
        "common-mistakes-config.md":
          "Configuration & properties mistakes: PropertyEditor defaults, callback parameter order, property exclusion, widget metadata i18n keys (#14, #18, #22, #25-#26, #32)",
        "common-mistakes-data.md":
          "Data, state & TableWidget mistakes: column/cell index mismatch, GrowingJSONModel paging, selection sync with PodContext, SFC status types, internal-vs-public API, manual fetch/XHR vs API clients, context from model path vs PodContext (#23-#24, #27, #29, #34, #51, #72, #73, #74)",
        "common-mistakes-i18n.md":
          "Internationalization mistakes: German SFC→PSN translation, widget metadata i18n key naming (#30)",
        "deprecated-imports.md":
          "Exhaustive list of deprecated SAPUI5 pseudo-module import paths — single source of truth for M36 detection",
        "rules-registry.md":
          "Generated metadata registry for every mistake/rule (id, severity, downgradability, provenance) — single source src/rules/registry.ts. Shows which rules are SAP-verified vs inferred-from-example vs unverified; links each to its common-mistakes-* entry for the grep + fix.",
        "migration-suspect-list.md":
          "29-category checklist of easy-to-miss UX features plus 11 hidden source-code bug patterns — used by the migrate_widget prompt",
        "dashboard-patterns.md":
          "Blueprint for POD 2.0 monitoring dashboards — plain Widget shell, Prime-directive, Chart→control decision table, KPI tile row, drill-down, auto-refresh, empty/loading/error states",
        "fiori-design-compliance.md":
          "Positive SAP Fiori design canon for HTML5 migrations — Fiori design decision table, canonical Design Guideline URLs, typography/color/spacing rules",
        "chart-migration-map.md":
          "Mapping table: every Chart.js / d3 / plotly / echarts / apexcharts chart type → SAPUI5 target control",
        "html5-migration-guide.md":
          "Mechanical before/after rewrites for HTML5 → POD 2.0 migrations: fetch → ODataV4Client, setInterval → Timer pattern, etc.",
        "delegate-architecture.md": "Delegate architecture patterns, initialization lifecycle, request management, pagination, loading states, complete delegate template — for public method signatures see delegates-reference.md",
        "delegates-reference.md":
          "POD 2.0 delegate public API: WorkListDelegate (refresh/refreshInBackground/refreshStaleSfcs/fetchNextPage), OperationActivityDelegate (setAutoSelect), ActivityConfirmationDelegate, QuantityConfirmationDelegate, WorkInstructionDelegate (loadWorkInstructionElements), QualityInspectionDelegate — comparison table, import paths, common mistakes",
        "dialog-patterns.md": "Dialog creation, lifecycle, and destruction patterns",
        "extension-json-schema.md":
          "extension.json manifest – JSON schema, naming conventions, file structure, common mistakes",
        "error-handling.md": "Error handling, retry patterns, and user feedback",
        "form-patterns.md": "Form validation, input handling, and submit patterns",
        "glossary.md": "POD2 terminology and concept definitions",
        "hotkey-patterns.md":
          "HotKeyManager API: keyboard shortcut registration for Widgets/Actions, keydown normalization, focus guards",
        "pattern-index.md": "Quick-reference index by widget type, use case, and complexity",
        "pod2-enumerations-reference.md":
          "POD2 internal framework enumerations (sap.dm.dme.pod2.enumeration.*) — SFCStatus, sfcStatusCode, WorkListType, ResourceStatus, etc.; not Public API values",
        "pod2-public-api-pattern.md":
          "REST API calling pattern – RestClient, ApiPaths, PodContext usage for custom widgets/actions",
        "podcontext-model-paths.md":
          "PodContext ModelPath constants reference — all standard paths with get/set/subscribe usage patterns",
        "production-errors.md":
          "Real production bugs and fixes: memory leaks from missing onExit, interval cleanup, timer patterns",
        "sap-dm-languages.md": "SAP DM i18n language reference — all 28 supported UI languages with ISO 639-1 codes",
        "sap-dm-rest-services-overview.md":
          "Coarse SAP DM REST API overview by domain (handwritten summary). For accurate specs use get_rest_api instead.",
        "status-icon-control.md":
          "StatusIcon control reference — auto-binds icon/color/tooltip from SFC status codes",
        "tablecell-patterns.md": "Table cell types: text, date, identifier, status (StatusIcon), ObjectStatus, bullet chart, action buttons, composite (VBox), conditional (type-switched), HBox conditional visibility — with Quick Reference matrix",
        "tablewidget-complete.md": "Complete TableWidget guide with pagination and selection sync",
        "tree-patterns.md": "Tree control patterns (hierarchical data display)",
        "mdo-extractor-reference.md": "MDO Extractor OData V4 entity reference",
        "property-editors.md": "PropertyEditor types (StringPropertyEditor, BooleanPropertyEditor, EnumPropertyEditor)",
        "subscribe-patterns.md":
          "PodContext subscribe/unsubscribe lifecycle – ModelPath, isRunMode(), memory leak prevention",
        "widget-patterns-index.md": "Router index only — load widget-patterns-core or widget-patterns-advanced directly.",
        "widget-patterns-core.md":
          "Core widget type templates: ControlWidget, LayoutWidget, TableWidget, ContentHandler, EXCLUDE_PROPERTIES, i18n",
        "widget-patterns-advanced.md":
          "Advanced widget patterns: SAP DM API integration (RestClient/ApiPaths), custom events, GrowingJSONModel, ComponentWidget, IntegrationWidget",
        "worklist-data-structure.md":
          "Worklist item data structure – all 45+ fields returned per SFC with types, descriptions, anonymized example JSON",
        "ui5-guidelines.md":
          "Curated SAPUI5 coding guidelines — dependency loading rules, data-binding-first, i18n locale-sync, TypeScript event-handler types, Fiori Form pattern",
        "validate-project-instructions.md":
          "The validate_project workflow. The tool returns only its Orchestration Index; load each phase on demand with get_pattern_doc({ name: \"validate-project-instructions\", section: \"Phase N\" }).",
      };
      const listing = files.map((f) => {
        const desc = descriptions[f] || "";
        return `  📄 ${f.replace(".md", "")}${desc ? ` — ${desc}` : ""}`;
      });
      return `POD2 Pattern Documentation (${files.length} files):\n\n${listing.join("\n")}\n\n→ Use 'get_pattern_doc' with the name (without .md) to read a specific file.`;
    },
  });

  server.addTool({
    name: "get_pattern_doc",
    annotations: READONLY_ANNOTATIONS,
    description:
      "Returns the full content of a POD2 pattern documentation file. Use `summary: true` to get a table of contents (headings only) before committing to loading a large file. Use `section` to load one specific section. Use names like 'widget-patterns-core', 'common-mistakes-lifecycle', 'enterprise-patterns', etc.",
    parameters: z.object({
      name: z
        .string()
        .describe(
          "Document name without .md extension (e.g. 'widget-patterns-core', 'common-mistakes-setup', 'common-mistakes-lifecycle', 'enterprise-patterns', 'pod2-core-concepts')",
        ),
      section: z
        .string()
        .optional()
        .describe(
          "Optional: Return only the section matching this heading (case-insensitive substring match on any heading level ## or ###). Example: 'Mistake #33' to get just that mistake block.",
        ),
      summary: z
        .boolean()
        .optional()
        .describe(
          "Optional: If true, return only the table of contents (all headings) instead of full content. Use this to orient yourself before loading a large file.",
        ),
    }),
    execute: async ({ name, section, summary }) => {
      const safeName = safePath(DOCU_DIR, name + ".md");
      const safeNameNoExt = safePath(DOCU_DIR, name);

      const candidates: string[] = [];
      if (safeNameNoExt && fs.existsSync(safeNameNoExt)) candidates.push(safeNameNoExt);
      if (safeName && fs.existsSync(safeName)) candidates.push(safeName);

      if (candidates.length === 0) {
        if (!safeName && !safeNameNoExt) {
          throw new UserError(`[Error: Invalid path "${name}" – path traversal not allowed.]`);
        }
        const files = getPatternDocFiles();
        const lowerName = name.toLowerCase();
        const fuzzy = files.filter((f) => f.toLowerCase().includes(lowerName));
        if (fuzzy.length > 0) {
          return `Exact match for "${name}" not found.\n\nDid you mean one of these?\n${fuzzy.map((m) => `  • ${m.replace(".md", "")}`).join("\n")}\n\nUse the exact name to get the document.`;
        }
        const isDegraded = getPatternDocFiles().length === 0;
        const suffix = isDegraded
          ? `\n\n⚠️ **SERVER DEGRADED**: the pattern-docs directory is empty on this deployment.`
          : "";
        throw new UserError(
          `No pattern documentation found for "${name}".\n\nUse 'list_pattern_docs' to see all available files.${suffix}`,
        );
      }

      const filePath = candidates[candidates.length - 1];
      let content = readFileContent(filePath);

      if (summary && content) {
        const headings = extractSectionHeadings(content);
        return `Table of contents for "${name}" (${content.split("\n").length} lines total):\n\n${headings.join("\n")}\n\n→ Use get_pattern_doc({ name: "${name}", section: "<heading>" }) to load a specific section.`;
      }

      if (section && content) {
        const extracted = extractSection(content, section);
        if (extracted) {
          content = extracted;
        } else {
          const sections = extractSectionHeadings(content);
          return `Section "${section}" not found in "${name}".\n\nAvailable sections:\n${sections.map((s) => `  • ${s}`).join("\n")}`;
        }
      }

      return content;
    },
  });

  server.addTool({
    name: "search_docs",
    annotations: READONLY_ANNOTATIONS,
    description:
      "Full-text search across all POD2 pattern documentation files (widget-patterns-core, common-mistakes-*, enterprise-patterns, pod2-core-concepts, etc.).",
    parameters: z.object({
      query: z.string().describe("Search term (case-insensitive)"),
      maxResults: z.number().optional().describe("Maximum number of files to return (default: 20)"),
    }),
    execute: async ({ query, maxResults }) => {
      const max = maxResults ?? 20;
      const docFiles = getPatternDocFiles();
      const matches = searchFiles(DOCU_DIR, docFiles, query, max);
      if (matches.length === 0) {
        return `No matches for "${query}" in pattern documentation.\n\nTip: Try 'search_api_docs' for API reference or 'search_all' for cross-search.`;
      }
      const formatted = formatSearchResults(matches);
      return `Documentation search for "${query}" – ${matches.length} files with matches:\n\n${formatted.join("\n\n")}`;
    },
  });
}

// A Markdown heading only counts when it is NOT inside a fenced code block.
// Report/template docs embed lines like `## Summary` or `# VALIDATION REPORT`
// inside ```markdown fences; those must not be treated as document headings
// (otherwise extractSection stops early and summaries list phantom headings).
// Returns the set of line indices that are real headings, with their level.
function headingLineInfo(lines: string[]): Map<number, { level: number; text: string }> {
  const result = new Map<number, { level: number; text: string }>();
  let fence: string | null = null; // the fence marker that opened the current block
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0].repeat(3); // normalize ``` / ~~~
      if (fence === null) {
        fence = marker;
      } else if (marker === fence) {
        fence = null; // closing fence of the same type
      }
      continue;
    }
    if (fence !== null) continue; // inside a code block — not a heading
    const match = line.match(/^(#{1,6})\s+(.+)/);
    if (match) {
      result.set(i, { level: match[1].length, text: match[2].trim() });
    }
  }
  return result;
}

export function extractSection(content: string, sectionQuery: string): string | null {
  const lines = content.split("\n");
  const headings = headingLineInfo(lines);
  const lowerQuery = sectionQuery.toLowerCase();
  let startIdx = -1;
  let startLevel = 0;

  for (let i = 0; i < lines.length; i++) {
    const h = headings.get(i);
    if (h && h.text.toLowerCase().includes(lowerQuery)) {
      startIdx = i;
      startLevel = h.level;
      break;
    }
  }

  if (startIdx === -1) return null;

  let endIdx = lines.length;
  for (let i = startIdx + 1; i < lines.length; i++) {
    const h = headings.get(i);
    if (h && h.level <= startLevel) {
      endIdx = i;
      break;
    }
  }

  return lines.slice(startIdx, endIdx).join("\n").trim();
}

export function extractSectionHeadings(content: string): string[] {
  const lines = content.split("\n");
  const headings = headingLineInfo(lines);
  const result: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const h = headings.get(i);
    if (h) {
      result.push(`${"  ".repeat(h.level - 1)}${h.text}`);
    }
  }
  return result;
}

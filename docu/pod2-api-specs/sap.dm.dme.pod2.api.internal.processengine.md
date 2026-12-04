# processengine

`sap.dm.dme.pod2.api.internal.processengine`

## Properties

| Name | Type | Optional | Description |
|------|------|----------|-------------|
| `key` | string | No | The key of the production process definition to start. |
| `async` | boolean | No | Indicates if the production process should be started asynchronously. If true, then after the production process is started the call will return immediately with the process information. If false, then the call will wait until the production process is completed and return the result returned by the production process. |
| `triggerFrom` | string | No | Which system triggered the process. For PODs this is always "pod". |
| `passUserId` | boolean | No | Causes Process Engine to pass user ID in the request header to DME services. For PODs this is always set to true. |
| `sourceName` | string | No | The name of the source system that triggered the process. For PODs this is the name of the POD. |
| `parameters` | Object.<string, any> | Yes | Parameters to be passed to the production process. |

## Methods

### (async) start (oRequest) → {Promise.<any>}

Starts the production process identified by `oRequest.key`.

**Parameters:**

| Name | Type | Optional | Description |
|------|------|----------|-------------|
| `oRequest` | sap.dm.dme.pod2.api.internal.processengine | No | The process engine request (see Properties above). |

**Returns:** Promise.<any> - Return value depends on `oRequest.async`:
- **`async: false`** — resolves to the production process output object **directly**. Custom output fields are top-level properties of the returned object; there is no wrapper. Example: `const oResponse = await ApiClient.internal.processengine.start(request); oResponse.ValidationResults; oResponse.DefaultSettings; oResponse.Coverage`.
- **`async: true`** — resolves to a process-information object immediately after the process is started (before it completes).

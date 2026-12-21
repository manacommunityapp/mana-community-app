import fs from "node:fs";
import path from "node:path";
import ts from "typescript";

const root = process.cwd();
const docsDir = path.join(root, "docs/architecture/multi-portal");
const routeFile = path.join(docsDir, "route-inventory.csv");
const servicesRoot = path.join(root, "src/services");
const routeRows = parseCsv(fs.readFileSync(routeFile, "utf8"));

function parseCsv(text) {
  const lines = text.trimEnd().split(/\r?\n/);
  const records = lines.map((line) => {
    const cells = [];
    let value = "";
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const char = line[i];
      if (char === '"' && quoted && line[i + 1] === '"') {
        value += '"';
        i += 1;
      } else if (char === '"') {
        quoted = !quoted;
      } else if (char === "," && !quoted) {
        cells.push(value);
        value = "";
      } else {
        value += char;
      }
    }
    cells.push(value);
    return cells;
  });
  const [headers, ...rows] = records;
  return rows.map((cells) => headers.reduce((row, key, column) => {
    row[key] = cells[column] ?? "";
    return row;
  }, {}));
}

function csvCell(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

function writeCsv(filename, columns, rows) {
  const content = [columns.join(","), ...rows.map((row) => columns.map((column) => csvCell(row[column])).join(","))].join("\n");
  fs.writeFileSync(path.join(docsDir, filename), `${content}\n`, "utf8");
}

function sourceFor(relativePath) {
  const absolutePath = path.join(root, relativePath);
  if (!fs.existsSync(absolutePath)) return undefined;
  const text = fs.readFileSync(absolutePath, "utf8");
  const kind = relativePath.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  return ts.createSourceFile(absolutePath, text, ts.ScriptTarget.Latest, true, kind);
}

function propertyName(node) {
  if (!node) return "";
  return ts.isIdentifier(node.name) || ts.isStringLiteral(node.name) ? node.name.text : "";
}

function endpointText(node, variables, seen = new Set()) {
  if (!node) return "";
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isIdentifier(node) && variables.has(node.text) && !seen.has(node.text)) {
    const nextSeen = new Set(seen).add(node.text);
    return `${endpointText(variables.get(node.text), variables, nextSeen)} [${node.text}]`;
  }
  return node.getText();
}

function inferHttpCall(node, variables) {
  if (!ts.isCallExpression(node)) return undefined;
  const callee = node.expression;
  if (ts.isPropertyAccessExpression(callee)) {
    const methodName = callee.name.text.toLowerCase();
    const receiver = callee.expression.getText();
    if (!/(^|\.)(apiClient|axios|axiosInstance|client|http|httpClient|instance|api)$/i.test(receiver)) return undefined;
    if (["get", "post", "put", "patch", "delete", "head", "options"].includes(methodName)) {
      const endpoint = node.arguments[0];
      if (!endpoint) return undefined;
      return { method: methodName.toUpperCase(), endpoint: endpointText(endpoint, variables), style: "verb-method" };
    }
    if (methodName === "request") {
      const config = node.arguments[0];
      if (!config || !ts.isObjectLiteralExpression(config)) return { method: "REQUEST", endpoint: endpointText(config, variables), style: "request-config-dynamic" };
      const url = config.properties.find((item) => ts.isPropertyAssignment(item) && propertyName(item) === "url");
      const method = config.properties.find((item) => ts.isPropertyAssignment(item) && propertyName(item) === "method");
      const methodValue = method && ts.isPropertyAssignment(method) ? method.initializer.getText().replaceAll(/["']/g, "").toUpperCase() : "REQUEST";
      const endpointValue = url && ts.isPropertyAssignment(url) ? endpointText(url.initializer, variables) : "";
      return endpointValue ? { method: methodValue, endpoint: endpointValue, style: "request-config" } : undefined;
    }
  }

  if (ts.isIdentifier(callee) && ["fetch", "authenticatedFetch"].includes(callee.text)) {
    const endpoint = node.arguments[0];
    if (!endpoint) return undefined;
    const options = node.arguments[1];
    const method = options && ts.isObjectLiteralExpression(options)
      ? options.properties.find((item) => ts.isPropertyAssignment(item) && propertyName(item) === "method")
      : undefined;
    const methodValue = method && ts.isPropertyAssignment(method) ? method.initializer.getText().replaceAll(/["']/g, "").toUpperCase() : "GET";
    return { method: methodValue, endpoint: endpointText(endpoint, variables), style: callee.text };
  }
  return undefined;
}

function scanService(relativePath) {
  const source = sourceFor(relativePath);
  if (!source) return [];
  const variables = new Map();
  function collectVariables(node) {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) variables.set(node.name.text, node.initializer);
    ts.forEachChild(node, collectVariables);
  }
  collectVariables(source);

  const calls = [];
  function visit(node) {
    const call = inferHttpCall(node, variables);
    if (call) {
      const position = source.getLineAndCharacterOfPosition(node.getStart(source));
      calls.push({
        service_file: relativePath,
        http_method: call.method,
        endpoint_expression: call.endpoint,
        source_line: position.line + 1,
        request_style: call.style,
        review_status: "candidate",
      });
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return calls;
}

const infrastructureServices = new Set([
  "src/services/common/apiClient.ts",
  "src/services/axiosInstance.ts",
  "src/services/common/axiosInstance.ts",
]);
const routeServices = routeRows.map((row) => {
  const dependencies = (row.service_dependencies || "").split(" | ").filter((item) => item.startsWith("src/services/") && !infrastructureServices.has(item));
  return { ...row, dependencies: [...new Set(dependencies)].sort() };
});

const serviceFiles = [...new Set(routeServices.flatMap((route) => route.dependencies))].sort();
const endpointRows = serviceFiles.flatMap(scanService).sort((left, right) =>
  left.service_file.localeCompare(right.service_file) || left.source_line - right.source_line || left.http_method.localeCompare(right.http_method));
const endpointsByService = new Map();
for (const endpoint of endpointRows) endpointsByService.set(endpoint.service_file, (endpointsByService.get(endpoint.service_file) ?? 0) + 1);

const coverageRows = routeServices.map((route) => {
  const serviceFilesWithCandidates = route.dependencies.filter((service) => endpointsByService.has(service));
  return {
    route_path: route.route_path,
    route_source_file: route.source_file,
    route_source_line: route.line,
    component: route.component,
    dependency_service_files: route.dependencies.join(" | "),
    service_dependency_files: route.dependencies.length,
    service_files_with_endpoint_candidates: serviceFilesWithCandidates.length,
    endpoint_candidate_calls: serviceFilesWithCandidates.reduce((sum, service) => sum + endpointsByService.get(service), 0),
    api_review: "pending",
  };
}).sort((left, right) => left.route_path.localeCompare(right.route_path) || left.route_source_file.localeCompare(right.route_source_file) || Number(left.route_source_line) - Number(right.route_source_line));

writeCsv("service-endpoint-candidates.csv", ["service_file", "http_method", "endpoint_expression", "source_line", "request_style", "review_status"], endpointRows);
writeCsv("route-api-coverage.csv", ["route_path", "route_source_file", "route_source_line", "component", "dependency_service_files", "service_dependency_files", "service_files_with_endpoint_candidates", "endpoint_candidate_calls", "api_review"], coverageRows);

const methods = new Map();
for (const row of endpointRows) methods.set(row.http_method, (methods.get(row.http_method) ?? 0) + 1);
const noEndpointServices = serviceFiles.filter((service) => !endpointsByService.has(service));
const coverage = [
  "# Route API Candidate Inventory",
  "",
  "Generated by `scripts/generate-route-api-candidate-inventory.mjs` from the route inventory's transitive service-file dependencies.",
  "",
  "This is a static call-site candidate map, not a runtime call graph or backend contract. A route is linked to every endpoint candidate found in its service files, even if a particular service function is only used on another state path. Computed URLs may be opaque expressions, and dynamic imports/runtime-selected calls are not guaranteed to be present.",
  "",
  "Generic transport wrapper files (`common/apiClient.ts` and axios instance wrappers) are excluded so counts focus on domain service call sites.",
  "",
  `- Route records with service dependencies: ${coverageRows.filter((row) => row.service_dependency_files > 0).length}`,
  `- Service files scanned: ${serviceFiles.length}`,
  `- HTTP call sites extracted: ${endpointRows.length}`,
  `- Service files without a recognized HTTP call: ${noEndpointServices.length}`,
  `- Routes with no recognized candidate among their dependency files: ${coverageRows.filter((row) => row.service_dependency_files > 0 && row.service_files_with_endpoint_candidates === 0).length}`,
  "- Candidate review status remains pending; verify method/path, request/response behavior, tenant scope, and authorization against backend contracts.",
  "",
  "## Calls by HTTP method",
  "",
  "| Method | Static call sites |",
  "| --- | ---: |",
  ...[...methods.entries()].sort(([left], [right]) => left.localeCompare(right)).map(([method, count]) => `| ${method} | ${count} |`),
  "",
  "`route-api-coverage.csv` retains route source file/line identity and the exact dependent service files. Join its `dependency_service_files` values to `service-endpoint-candidates.csv` by `service_file`.",
  "",
].join("\n");
fs.writeFileSync(path.join(docsDir, "route-api-candidate-summary.md"), coverage, "utf8");

console.log(`Wrote ${endpointRows.length} HTTP call candidates across ${serviceFiles.length} service files for ${coverageRows.length} route paths.`);
